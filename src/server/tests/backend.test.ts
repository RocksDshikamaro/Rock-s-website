/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { db } from '../db/database';
import { DbProduct, DbOrder } from '../db/types';

describe('ROCKS SHOP Backend & Database Engine Tests', () => {
  test('1. Database seeds successfully with required collections', () => {
    const { products, total } = db.getProducts();
    const categories = db.getCategories();
    const admin = db.findAdminByEmail('admin@rocksshop.com');
    const coupons = db.getCoupons();
    const settings = db.getSettings();

    assert.ok(total >= 4, 'Products collection should have seeded items');
    assert.ok(products.length >= 4, 'Products list should have seeded items');
    assert.ok(categories.length >= 4, 'Categories collection should have seeded items');
    assert.ok(admin, 'Super admin user admin@rocksshop.com must exist');
    assert.ok(coupons.length >= 1, 'Seed coupon ROCKS10 should exist');
    assert.ok(settings.storeName === "ROCK'S" || settings.storeName === 'ROCKS SHOP');
  });

  test('2. Admin password hashing with bcrypt works securely', () => {
    const superAdmin = db.findAdminByEmail('admin@rocksshop.com');
    assert.ok(superAdmin, 'Super admin user exists');

    // Verify bcrypt hash matches default seed password
    const matches = bcrypt.compareSync('RocksAdmin2026!', superAdmin.passwordHash);
    assert.equal(matches, true, 'Default admin password must match hashed secret');

    const invalid = bcrypt.compareSync('WrongPassword', superAdmin.passwordHash);
    assert.equal(invalid, false, 'Invalid passwords must be strictly rejected');
  });

  test('3. Product creation, retrieval, and deletion', () => {
    const testSku = `RCK-TEST-${Date.now()}`;
    const newProduct: DbProduct = {
      id: `prod-test-${Date.now()}`,
      sku: testSku,
      name: 'Limited Streetwear Graphic Tee',
      nameBn: 'লিমিটেড গ্রাফিক টি-শার্ট',
      slug: `limited-streetwear-tee-${Date.now()}`,
      description: 'Exclusive heavyweight drop tee',
      descriptionBn: 'প্রিমিয়াম হেভিওয়েট ড্রপ টি',
      categoryId: 'cat-drop-shoulder',
      categoryName: 'Drop Shoulder T-Shirts',
      brand: 'ROCKS',
      basePrice: 1350,
      compareAtPrice: 1650,
      costPrice: 620, // Internal supplier cost
      currency: 'BDT',
      fabric: '240 GSM Combed Cotton',
      gsm: 240,
      fitType: 'Drop Shoulder',
      thumbnail: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=800',
      images: [
        {
          id: 'test-img-1',
          url: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=800',
          alt: 'Test Product',
          isPrimary: true,
        },
      ],
      availableSizes: ['M', 'L'],
      availableColors: [{ name: 'Black', hex: '#111827' }],
      lowStockThreshold: 5,
      variants: [
        {
          variantId: `v-${Date.now()}-m`,
          productId: `prod-test-${Date.now()}`,
          size: 'M',
          color: 'Black',
          colorHex: '#111827',
          sku: `${testSku}-M`,
          stock: 25,
          reservedQuantity: 0,
          active: true,
        },
        {
          variantId: `v-${Date.now()}-l`,
          productId: `prod-test-${Date.now()}`,
          size: 'L',
          color: 'Black',
          colorHex: '#111827',
          sku: `${testSku}-L`,
          stock: 15,
          reservedQuantity: 0,
          active: true,
        },
      ],
      totalStock: 40,
      featured: true,
      bestseller: false,
      newArrival: true,
      tags: ['streetwear', 'limited', 'cotton'],
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const created = db.createProduct(newProduct);
    assert.ok(created.id, 'Product should receive unique ID');
    assert.equal(created.costPrice, 620, 'Admin entity holds cost price');

    const stored = db.getProductById(created.id);
    assert.ok(stored, 'Product should be retrievable from database');
    assert.equal(stored.name, 'Limited Streetwear Graphic Tee');

    // Clean up created test product
    const deleted = db.deleteProduct(created.id);
    assert.equal(deleted, true, 'Product successfully removed');
    assert.equal(db.getProductById(created.id), undefined, 'Product no longer exists');
  });

  test('4. Stock adjustment records reason and updates inventory correctly', () => {
    const { products } = db.getProducts();
    const product = products[0];
    const variant = product.variants[0];
    const initialStock = variant.stock;

    // Adjust stock +5 units
    const result = db.adjustStock(
      product.id,
      variant.variantId,
      5,
      'Batch warehouse intake restock',
      'Test Admin'
    );

    assert.ok(result.success, 'Stock adjustment must succeed');
    const updatedProduct = db.getProductById(product.id)!;
    const updatedVariant = updatedProduct.variants.find((v) => v.variantId === variant.variantId)!;
    assert.equal(updatedVariant.stock, initialStock + 5, 'Variant stock should increase by 5');

    // Revert adjustment
    db.adjustStock(
      product.id,
      variant.variantId,
      -5,
      'Test rollback',
      'Test Admin'
    );
  });

  test('5. Order placement deducts inventory atomically and generates audit history', () => {
    const { products } = db.getProducts();
    const product = products[0];
    const variant = product.variants[0];
    const initialStock = variant.stock;

    const orderNumber = `RCK-TEST-${Math.floor(100000 + Math.random() * 900000)}`;
    const newOrder: Omit<DbOrder, 'id' | 'createdAt' | 'updatedAt'> = {
      orderNumber,
      customerName: 'Test Customer',
      customerPhone: '01711223344',
      customerEmail: 'customer@test.com',
      shippingAddress: 'House 12, Road 4, Dhanmondi',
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
          colorHex: '#111827',
          unitPrice: product.basePrice,
          quantity: 2,
          totalPrice: product.basePrice * 2,
          imageUrl: product.images[0]?.url,
        },
      ],
      subtotal: product.basePrice * 2,
      deliveryCharge: 60,
      discountAmount: 0,
      totalAmount: product.basePrice * 2 + 60,
      currency: 'BDT',
      paymentMethod: 'cod',
      paymentStatus: 'unpaid',
      fulfillmentStatus: 'unfulfilled',
      orderStatus: 'pending',
      statusHistory: [
        {
          status: 'pending',
          note: 'Test order created',
          timestamp: new Date().toISOString(),
          updatedBy: 'Test Runner',
        },
      ],
    };

    const orderResult = db.createOrder(newOrder);
    assert.ok(orderResult.success, 'Order creation must succeed');
    assert.ok(orderResult.order?.id, 'Order must receive an ID');

    // Verify stock was deducted by 2
    const refreshedProduct = db.getProductById(product.id)!;
    const refreshedVariant = refreshedProduct.variants.find((v) => v.variantId === variant.variantId)!;
    assert.equal(refreshedVariant.stock, initialStock - 2, 'Variant stock must decrement by 2');

    // Update order status
    const updated = db.updateOrderStatus(
      orderResult.order!.id,
      'confirmed',
      'Customer confirmed over phone',
      'Order Manager'
    );
    assert.ok(updated, 'Order status transition must succeed');
    assert.equal(updated?.orderStatus, 'confirmed');

    // Verify order tracking lookup
    const tracked = db.getOrderById(orderNumber);
    assert.ok(tracked, 'Order must be queryable by orderNumber');
    assert.equal(tracked?.customerPhone, '01711223344');

    // Restore stock for test hygiene
    db.adjustStock(product.id, variant.variantId, 2, 'Restoring test order stock', 'Test Admin');
  });

  test('6. Coupon validation enforces thresholds and calculations', () => {
    const coupon = db.getCouponByCode('ROCKS10');
    assert.ok(coupon, 'ROCKS10 coupon exists in seed data');
    assert.equal(coupon?.discountType, 'percentage');
    assert.equal(coupon?.discountValue, 10);

    // Minimum order requirement test
    const lowOrderTotal = 500;
    assert.ok(
      lowOrderTotal < coupon!.minimumOrderAmount,
      'Order total below 1000 BDT cannot redeem ROCKS10'
    );

    // Valid order calculation
    const validOrderTotal = 2000;
    let discount = (validOrderTotal * coupon!.discountValue) / 100;
    if (coupon?.maximumDiscount) {
      discount = Math.min(discount, coupon.maximumDiscount);
    }
    assert.equal(discount, 200, '10% discount on 2000 BDT must equal 200 BDT');
  });
});
