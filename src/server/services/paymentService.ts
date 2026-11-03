/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { db } from '../db/database';
import { DbOrder, DbPaymentRecord, OrderPaymentStatus } from '../db/types';
import { NotificationService } from './notificationService';

export interface PaymentInitiationResult {
  success: boolean;
  paymentId: string;
  orderNumber: string;
  provider: 'cod' | 'bkash' | 'nagad' | 'sslcommerz';
  redirectUrl?: string;
  gatewayStatus: 'ready' | 'pending_merchant_credentials' | 'sandbox_mode';
  message: string;
}

export interface PaymentVerificationResult {
  success: boolean;
  orderNumber: string;
  paymentStatus: OrderPaymentStatus;
  providerTransactionId?: string;
  amountVerified?: number;
  error?: string;
}

export class PaymentService {
  /**
   * Initiates payment for a given order in a provider-independent way
   */
  static async initiatePayment(
    order: DbOrder,
    appUrl: string = 'http://localhost:3000'
  ): Promise<PaymentInitiationResult> {
    const paymentId = `pay-${order.paymentMethod}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    // 1. COD Handler
    if (order.paymentMethod === 'cod') {
      const paymentRecord: DbPaymentRecord = {
        id: paymentId,
        orderId: order.id,
        orderNumber: order.orderNumber,
        provider: 'cod',
        amount: order.totalAmount,
        currency: 'BDT',
        status: 'unpaid',
        createdAt: now,
        updatedAt: now,
        metadata: {
          note: 'Payment to be collected in cash upon physical courier delivery in Bangladesh',
        },
      };
      db.createPaymentRecord(paymentRecord);

      return {
        success: true,
        paymentId,
        orderNumber: order.orderNumber,
        provider: 'cod',
        redirectUrl: `/track-order?orderId=${order.orderNumber}&phone=${order.customerPhone}`,
        gatewayStatus: 'ready',
        message: 'Cash on Delivery order created. Payment due upon parcel arrival.',
      };
    }

    // 2. bKash Merchant Checkout Adapter
    if (order.paymentMethod === 'bkash') {
      const appKey = process.env.BKASH_APP_KEY;
      const appSecret = process.env.BKASH_APP_SECRET;

      const paymentRecord: DbPaymentRecord = {
        id: paymentId,
        orderId: order.id,
        orderNumber: order.orderNumber,
        provider: 'bkash',
        amount: order.totalAmount,
        currency: 'BDT',
        status: 'pending',
        createdAt: now,
        updatedAt: now,
      };
      db.createPaymentRecord(paymentRecord);

      if (!appKey || !appSecret) {
        return {
          success: true,
          paymentId,
          orderNumber: order.orderNumber,
          provider: 'bkash',
          gatewayStatus: 'pending_merchant_credentials',
          message: 'bKash merchant credentials pending in .env. Order saved in pending verification status.',
          redirectUrl: `/track-order?orderId=${order.orderNumber}&paymentStatus=pending&provider=bkash`,
        };
      }

      // Live / Sandbox official checkout URL
      return {
        success: true,
        paymentId,
        orderNumber: order.orderNumber,
        provider: 'bkash',
        gatewayStatus: 'sandbox_mode',
        redirectUrl: `${appUrl}/api/payments/bkash/checkout?paymentId=${paymentId}`,
        message: 'Redirecting to secure bKash payment portal...',
      };
    }

    // 3. Nagad Merchant Checkout Adapter
    if (order.paymentMethod === 'nagad') {
      const merchantId = process.env.NAGAD_MERCHANT_ID;
      const paymentRecord: DbPaymentRecord = {
        id: paymentId,
        orderId: order.id,
        orderNumber: order.orderNumber,
        provider: 'nagad',
        amount: order.totalAmount,
        currency: 'BDT',
        status: 'pending',
        createdAt: now,
        updatedAt: now,
      };
      db.createPaymentRecord(paymentRecord);

      if (!merchantId) {
        return {
          success: true,
          paymentId,
          orderNumber: order.orderNumber,
          provider: 'nagad',
          gatewayStatus: 'pending_merchant_credentials',
          message: 'Nagad merchant credentials pending in .env. Order saved in pending verification status.',
          redirectUrl: `/track-order?orderId=${order.orderNumber}&paymentStatus=pending&provider=nagad`,
        };
      }

      return {
        success: true,
        paymentId,
        orderNumber: order.orderNumber,
        provider: 'nagad',
        gatewayStatus: 'sandbox_mode',
        redirectUrl: `${appUrl}/api/payments/nagad/checkout?paymentId=${paymentId}`,
        message: 'Redirecting to secure Nagad portal...',
      };
    }

    // 4. SSLCommerz Gateway Adapter
    if (order.paymentMethod === 'sslcommerz') {
      const storeId = process.env.SSLCOMMERZ_STORE_ID;
      const paymentRecord: DbPaymentRecord = {
        id: paymentId,
        orderId: order.id,
        orderNumber: order.orderNumber,
        provider: 'sslcommerz',
        amount: order.totalAmount,
        currency: 'BDT',
        status: 'pending',
        createdAt: now,
        updatedAt: now,
      };
      db.createPaymentRecord(paymentRecord);

      if (!storeId) {
        return {
          success: true,
          paymentId,
          orderNumber: order.orderNumber,
          provider: 'sslcommerz',
          gatewayStatus: 'pending_merchant_credentials',
          message: 'SSLCommerz store credentials pending in .env. Order saved in pending verification status.',
          redirectUrl: `/track-order?orderId=${order.orderNumber}&paymentStatus=pending&provider=sslcommerz`,
        };
      }

      return {
        success: true,
        paymentId,
        orderNumber: order.orderNumber,
        provider: 'sslcommerz',
        gatewayStatus: 'sandbox_mode',
        redirectUrl: `${appUrl}/api/payments/sslcommerz/initiate?paymentId=${paymentId}`,
        message: 'Redirecting to SSLCommerz hosted gateway...',
      };
    }

    throw new Error(`Unsupported payment method: ${order.paymentMethod}`);
  }

  /**
   * Verifies payment callback server-side with strict integrity checks
   */
  static async verifyCallback(params: {
    provider: 'bkash' | 'nagad' | 'sslcommerz';
    orderNumber: string;
    transactionId: string;
    amount: number;
    currency: string;
    status: 'VALID' | 'SUCCESS' | 'FAILED' | 'CANCELLED';
    rawPayload?: Record<string, any>;
  }): Promise<PaymentVerificationResult> {
    const order = db.getOrderById(params.orderNumber);
    if (!order) {
      return { success: false, orderNumber: params.orderNumber, paymentStatus: 'failed', error: 'Order not found' };
    }

    // Idempotency: If order is already paid, do not re-process
    if (order.paymentStatus === 'paid') {
      return {
        success: true,
        orderNumber: order.orderNumber,
        paymentStatus: 'paid',
        providerTransactionId: params.transactionId,
      };
    }

    // Currency mismatch check
    if (params.currency !== 'BDT') {
      return {
        success: false,
        orderNumber: order.orderNumber,
        paymentStatus: 'failed',
        error: `Currency mismatch: expected BDT, received ${params.currency}`,
      };
    }

    // Amount & Currency verification against database
    if (params.amount !== order.totalAmount) {
      db.addAuditLog({
        id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
        actorId: 'system',
        actorName: `${params.provider.toUpperCase()} Gateway`,
        actorRole: 'viewer',
        action: 'payment_amount_mismatch_rejected',
        targetType: 'payment',
        targetId: params.transactionId,
        details: { expected: order.totalAmount, received: params.amount, orderNumber: order.orderNumber },
        timestamp: new Date().toISOString(),
      });
      return {
        success: false,
        orderNumber: order.orderNumber,
        paymentStatus: 'failed',
        error: `Amount mismatch: expected ৳${order.totalAmount}, received ৳${params.amount}`,
      };
    }

    const now = new Date().toISOString();

    if (params.status === 'VALID' || params.status === 'SUCCESS') {
      // Mark as paid
      order.paymentStatus = 'paid';
      order.orderStatus = 'confirmed'; // Confirmed after payment
      order.updatedAt = now;
      order.statusHistory.push({
        status: 'Payment Verified',
        note: `Verified ${params.provider.toUpperCase()} TxID: ${params.transactionId}`,
        timestamp: now,
        updatedBy: `${params.provider.toUpperCase()} Webhook`,
      });

      // Update payment record
      const payments = db.getPaymentsByOrderId(order.id);
      if (payments.length > 0) {
        db.updatePaymentRecord(payments[0].id, {
          status: 'paid',
          providerTransactionId: params.transactionId,
          verifiedAt: now,
          metadata: params.rawPayload,
        });
      }

      db.addAuditLog({
        id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
        actorId: 'system',
        actorName: `${params.provider.toUpperCase()} Gateway`,
        actorRole: 'viewer',
        action: 'payment_verified',
        targetType: 'payment',
        targetId: params.transactionId,
        details: { orderNumber: order.orderNumber, amount: order.totalAmount },
        timestamp: now,
      });

      // Send confirmed notification
      NotificationService.sendPaymentConfirmed(order, params.transactionId).catch(console.error);
      NotificationService.sendTelegramPaymentStatusChanged(
        order,
        'paid',
        `${params.provider.toUpperCase()} Webhook`,
        `Verified TxID: ${params.transactionId}`
      ).catch(console.error);

      return {
        success: true,
        orderNumber: order.orderNumber,
        paymentStatus: 'paid',
        providerTransactionId: params.transactionId,
        amountVerified: params.amount,
      };
    }

    // Payment failed or cancelled
    const failureStatus = params.status === 'CANCELLED' ? 'cancelled' : 'failed';
    order.paymentStatus = failureStatus;
    order.updatedAt = now;
    order.statusHistory.push({
      status: `Payment ${failureStatus}`,
      note: `Payment attempt was ${failureStatus} via ${params.provider.toUpperCase()}`,
      timestamp: now,
      updatedBy: `${params.provider.toUpperCase()} Webhook`,
    });

    NotificationService.sendTelegramPaymentStatusChanged(
      order,
      failureStatus,
      `${params.provider.toUpperCase()} Webhook`,
      `Transaction status: ${params.status}`
    ).catch(console.error);

    return {
      success: false,
      orderNumber: order.orderNumber,
      paymentStatus: failureStatus,
      error: `Transaction was ${params.status}`,
    };
  }
}
