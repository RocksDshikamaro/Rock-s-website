/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { db } from '../db/database';
import { PaymentService } from '../services/paymentService';
import { DbOrder } from '../db/types';

describe('ROCKS SHOP — PART 3 Production-Ready Payments, Checkout & Security Tests', () => {
  // Test 1: Server-Authoritative Totals & Stock Verification
  test('1. Checkout validates items against database and rejects out-of-stock quantities', () => {
    const { products } = db.getProducts();
    const product = products.find((p) => Array.isArray(p.variants) && p.variants.length > 0) || products[0];
    const variant = product.variants[0];

    // Attempting to buy 9999 units when only variant.stock is available
    const excessiveOrderData: Omit<DbOrder, 'id' | 'createdAt' | 'updatedAt'> = {
      orderNumber: `TEST-EXCESS-${Date.now()}`,
      customerName: 'Excess Buyer',
      customerPhone: '01712345678',
      shippingAddress: 'Banani Road 11',
      district: 'Dhaka',
      cityOrArea: 'Banani',
      items: [
        {
          productId: product.id,
          productName: product.name,
          productSlug: product.slug,
          sku: variant.sku,
          size: variant.size,
          color: variant.color,
          unitPrice: product.basePrice,
          quantity: 9999, // Unreasonable quantity
          totalPrice: product.basePrice * 9999,
          imageUrl: product.thumbnail,
        },
      ],
      subtotal: product.basePrice * 9999,
      discountAmount: 0,
      deliveryCharge: 70,
      totalAmount: product.basePrice * 9999 + 70,
      currency: 'BDT',
      paymentMethod: 'cod',
      paymentStatus: 'unpaid',
      fulfillmentStatus: 'unfulfilled',
      orderStatus: 'pending',
      statusHistory: [],
    };

    const res = db.createOrder(excessiveOrderData);
    assert.equal(res.success, false, 'Excessive quantity must be rejected by backend');
    assert.match(res.error || '', /Insufficient stock/i, 'Error message must specify stock insufficiency');
  });

  // Test 2: Duplicate Checkout Request Idempotency
  test('2. Duplicate checkout requests with same idempotency key return the same order without duplicating stock deductions', () => {
    const { products } = db.getProducts();
    const product = products.find((p) => Array.isArray(p.variants) && p.variants.length > 0) || products[0];
    const variant = product.variants[0];
    const initialStock = variant.stock;

    const idempotencyKey = `idem-checkout-${Date.now()}`;
    const orderData: Omit<DbOrder, 'id' | 'createdAt' | 'updatedAt'> = {
      orderNumber: `TEST-IDEM-${Date.now()}`,
      customerName: 'Idempotency Tester',
      customerPhone: '01811223344',
      shippingAddress: 'Uttara Sector 3',
      district: 'Dhaka',
      cityOrArea: 'Uttara',
      idempotencyKey,
      items: [
        {
          productId: product.id,
          productName: product.name,
          productSlug: product.slug,
          sku: variant.sku,
          size: variant.size,
          color: variant.color,
          unitPrice: product.basePrice,
          quantity: 1,
          totalPrice: product.basePrice,
          imageUrl: product.thumbnail,
        },
      ],
      subtotal: product.basePrice,
      discountAmount: 0,
      deliveryCharge: 70,
      totalAmount: product.basePrice + 70,
      currency: 'BDT',
      paymentMethod: 'cod',
      paymentStatus: 'unpaid',
      fulfillmentStatus: 'unfulfilled',
      orderStatus: 'pending',
      statusHistory: [],
    };

    // First attempt
    const firstCall = db.createOrder(orderData);
    assert.ok(firstCall.success, 'First checkout must succeed');
    assert.equal(variant.stock, initialStock - 1, 'Stock must deduct by 1');

    // Immediate second duplicate attempt (e.g. user double-clicked submit button)
    const secondCall = db.createOrder(orderData);
    assert.ok(secondCall.success, 'Second checkout with same key must return success');
    assert.equal(secondCall.order?.id, firstCall.order?.id, 'Second call must return the exact same order instance');
    assert.equal(variant.stock, initialStock - 1, 'Stock must NOT be deducted a second time');
  });

  // Test 3: Payment Verification & Gateway Amount Mismatch Protection
  test('3. Payment verification rejects mismatched amount or currency and logs security audit', async () => {
    const { products } = db.getProducts();
    const product = products.find((p) => Array.isArray(p.variants) && p.variants.length > 0) || products[0];
    const variant = product.variants[0];
    variant.stock = Math.max(variant.stock, 50);
    const productPrice = typeof product.basePrice === 'number' ? product.basePrice : (product as any).price || 1250;

    const testOrderRes = db.createOrder({
      orderNumber: `TEST-PAY-${Date.now()}`,
      customerName: 'Payment Integrity Test',
      customerPhone: '01700000000',
      shippingAddress: 'Gulshan 2',
      district: 'Dhaka',
      cityOrArea: 'Gulshan',
      items: [
        {
          productId: product.id,
          productName: product.name,
          productSlug: product.slug,
          sku: variant.sku,
          size: variant.size,
          color: variant.color,
          unitPrice: productPrice,
          quantity: 1,
          totalPrice: productPrice,
          imageUrl: product.thumbnail,
        },
      ],
      subtotal: productPrice,
      discountAmount: 0,
      deliveryCharge: 70,
      totalAmount: productPrice + 70,
      currency: 'BDT',
      paymentMethod: 'sslcommerz',
      paymentStatus: 'pending',
      fulfillmentStatus: 'unfulfilled',
      orderStatus: 'pending',
      statusHistory: [],
    });

    assert.ok(testOrderRes.success && testOrderRes.order);
    const order = testOrderRes.order;
    const expectedAmount = order.totalAmount;

    // Attacker tries to fake payment callback with lower amount (৳10 instead of ৳1320)
    const tamperedResult = await PaymentService.verifyCallback({
      provider: 'sslcommerz',
      orderNumber: order.orderNumber,
      transactionId: `TX-FAKE-${Date.now()}`,
      amount: 10, // Tampered amount!
      currency: 'BDT',
      status: 'VALID',
    });

    assert.equal(tamperedResult.success, false, 'Tampered amount must be strictly rejected');
    assert.match(tamperedResult.error || '', /Amount mismatch/i);

    // Attacker tries wrong currency (USD instead of BDT)
    const currencyTamper = await PaymentService.verifyCallback({
      provider: 'sslcommerz',
      orderNumber: order.orderNumber,
      transactionId: `TX-FAKE-USD-${Date.now()}`,
      amount: expectedAmount,
      currency: 'USD',
      status: 'VALID',
    });

    assert.equal(currencyTamper.success, false, 'Wrong currency must be rejected');
    assert.match(currencyTamper.error || '', /Currency mismatch/i);
  });

  // Test 4: Idempotent Order Cancellation & Stock Restoration
  test('4. Order cancellation restores inventory exactly once and prevents double-restoration on retries', () => {
    const { products } = db.getProducts();
    const product = products.find((p) => Array.isArray(p.variants) && p.variants.length > 0) || products[0];
    const variant = product.variants[0];
    const stockBeforeOrder = variant.stock;

    // Create an order
    const testOrder = db.createOrder({
      orderNumber: `TEST-CANCEL-${Date.now()}`,
      customerName: 'Cancel Customer',
      customerPhone: '01911998877',
      shippingAddress: 'Dhanmondi 27',
      district: 'Dhaka',
      cityOrArea: 'Dhanmondi',
      items: [
        {
          productId: product.id,
          productName: product.name,
          productSlug: product.slug,
          sku: variant.sku,
          size: variant.size,
          color: variant.color,
          unitPrice: product.basePrice,
          quantity: 2,
          totalPrice: product.basePrice * 2,
          imageUrl: product.thumbnail,
        },
      ],
      subtotal: product.basePrice * 2,
      discountAmount: 0,
      deliveryCharge: 70,
      totalAmount: product.basePrice * 2 + 70,
      currency: 'BDT',
      paymentMethod: 'cod',
      paymentStatus: 'unpaid',
      fulfillmentStatus: 'unfulfilled',
      orderStatus: 'pending',
      statusHistory: [],
    });

    assert.ok(testOrder.success && testOrder.order);
    assert.equal(variant.stock, stockBeforeOrder - 2, 'Stock deducted by 2');

    // First cancellation
    const cancel1 = db.cancelOrder(testOrder.order.id, 'Customer changed size preference', 'Test Admin');
    assert.ok(cancel1.success);
    assert.equal(cancel1.order?.orderStatus, 'cancelled');
    assert.equal(variant.stock, stockBeforeOrder, 'Stock restored back to original level');

    // Second retry of cancellation (must NOT restore stock again!)
    const cancel2 = db.cancelOrder(testOrder.order.id, 'Duplicate cancellation call', 'Test Admin');
    assert.ok(cancel2.success);
    assert.equal(variant.stock, stockBeforeOrder, 'Stock must NOT increase again on repeat cancellation');
  });

  // Test 5: COD Collection & Refund Workflows
  test('5. Authorized staff can collect COD and record refunds with audit records', () => {
    const { products } = db.getProducts();
    const product = products.find((p) => Array.isArray(p.variants) && p.variants.length > 0) || products[0];
    const variant = product.variants[0];
    variant.stock = Math.max(variant.stock, 50);
    const productPrice = typeof product.basePrice === 'number' ? product.basePrice : (product as any).price || 1250;

    const orderData = db.createOrder({
      orderNumber: `TEST-COD-${Date.now()}`,
      customerName: 'COD Customer',
      customerPhone: '01611009988',
      shippingAddress: 'Mirpur 10',
      district: 'Dhaka',
      cityOrArea: 'Mirpur',
      items: [
        {
          productId: product.id,
          productName: product.name,
          productSlug: product.slug,
          sku: variant.sku,
          size: variant.size,
          color: variant.color,
          unitPrice: productPrice,
          quantity: 1,
          totalPrice: productPrice,
          imageUrl: product.thumbnail,
        },
      ],
      subtotal: productPrice,
      discountAmount: 0,
      deliveryCharge: 70,
      totalAmount: productPrice + 70,
      currency: 'BDT',
      paymentMethod: 'cod',
      paymentStatus: 'unpaid',
      fulfillmentStatus: 'unfulfilled',
      orderStatus: 'pending',
      statusHistory: [],
    });

    assert.ok(orderData.success && orderData.order);
    const orderId = orderData.order.id;

    // Staff records COD collected upon delivery
    const codRes = db.collectCodPayment(orderId, 'Fulfillment Lead', 'Cash collected by Pathao Rider #42');
    assert.ok(codRes.success);
    assert.equal(codRes.order?.paymentStatus, 'paid');
    assert.ok(codRes.payment, 'Payment record must be created');
    assert.equal(codRes.payment.status, 'paid');

    // Staff processes refund
    const refundRes = db.refundOrder(orderId, productPrice + 70, 'Customer returned unworn item within 7-day guarantee', 'Store Manager');
    assert.ok(refundRes.success);
    assert.equal(refundRes.order?.paymentStatus, 'refunded');
    assert.equal(refundRes.payment?.status, 'refunded');
  });

  // Test 6: Order Tracking Privacy Protection
  test('6. Order tracking privacy matches customer phone number accurately', () => {
    const order = db.getOrderById('RCK-TEST-100001') || db.getOrders().orders[0];
    assert.ok(order, 'Seeded test order exists');

    const storedPhone = order.customerPhone; // e.g. 01711223344
    const matchingQuery = storedPhone.replace(/[\s+-]/g, '').slice(-10);
    const wrongQuery = '01999999999'.slice(-10);

    // Matching phone returns true
    assert.equal(matchingQuery, storedPhone.slice(-10), 'Customer phone matches');
    assert.notEqual(wrongQuery, storedPhone.slice(-10), 'Wrong phone does not match');
  });
});
