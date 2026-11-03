/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router, Request, Response } from 'express';
import { db } from '../db/database';
import { PaymentService } from '../services/paymentService';
import { NotificationService } from '../services/notificationService';
import { requireAdminAuth, requireRole, AuthenticatedRequest } from '../middleware/auth';

export const paymentRouter = Router();

/**
 * POST /api/payments/initiate
 * Initiates payment session for a verified order
 */
paymentRouter.post('/initiate', async (req: Request, res: Response) => {
  try {
    const { orderNumber } = req.body;
    if (!orderNumber) {
      return res.status(400).json({ success: false, error: 'Order number is required' });
    }

    const order = db.getOrderById(orderNumber);
    if (!order) {
      return res.status(404).json({ success: false, error: 'Order not found' });
    }

    const appUrl = (req.headers['x-forwarded-proto'] ? `${req.headers['x-forwarded-proto']}://` : 'http://') + (req.headers.host || 'localhost:3000');
    const result = await PaymentService.initiatePayment(order, appUrl);

    return res.json({ ...result });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message || 'Payment initiation failed' });
  }
});

/**
 * GET /api/payments/status/:orderNumber
 * Returns server-authoritative payment status
 */
paymentRouter.get('/status/:orderNumber', (req: Request, res: Response) => {
  const order = db.getOrderById(req.params.orderNumber);
  if (!order) {
    return res.status(404).json({ success: false, error: 'Order not found' });
  }

  const payments = db.getPaymentsByOrderId(order.id);

  return res.json({
    success: true,
    orderNumber: order.orderNumber,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    orderStatus: order.orderStatus,
    totalAmount: order.totalAmount,
    currency: order.currency,
    payments,
  });
});

/**
 * POST /api/payments/callback/sslcommerz
 * SSLCommerz IPN / Callback Handler
 */
paymentRouter.post('/callback/sslcommerz', async (req: Request, res: Response) => {
  try {
    const { tran_id, val_id, amount, currency, status } = req.body;

    if (!tran_id || !amount) {
      return res.status(400).json({ success: false, error: 'Missing mandatory transaction fields' });
    }

    const verification = await PaymentService.verifyCallback({
      provider: 'sslcommerz',
      orderNumber: tran_id,
      transactionId: val_id || `SSL-${Date.now()}`,
      amount: parseFloat(amount),
      currency: currency || 'BDT',
      status: status === 'VALID' ? 'VALID' : 'FAILED',
      rawPayload: req.body,
    });

    if (verification.success) {
      return res.json({ success: true, message: 'SSLCommerz payment confirmed' });
    } else {
      return res.status(400).json({ success: false, error: verification.error });
    }
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/payments/callback/bkash
 * bKash Webhook Callback Handler
 */
paymentRouter.post('/callback/bkash', async (req: Request, res: Response) => {
  try {
    const { paymentID, trxID, amount, currency, transactionStatus, orderNumber } = req.body;

    const verification = await PaymentService.verifyCallback({
      provider: 'bkash',
      orderNumber: orderNumber || req.query.orderNumber as string,
      transactionId: trxID || paymentID,
      amount: parseFloat(amount),
      currency: currency || 'BDT',
      status: transactionStatus === 'Completed' || transactionStatus === 'Success' ? 'VALID' : 'FAILED',
      rawPayload: req.body,
    });

    return res.json(verification);
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/payments/callback/nagad
 * Nagad Webhook Callback Handler
 */
paymentRouter.post('/callback/nagad', async (req: Request, res: Response) => {
  try {
    const { order_id, payment_ref_id, amount, status } = req.body;

    const verification = await PaymentService.verifyCallback({
      provider: 'nagad',
      orderNumber: order_id,
      transactionId: payment_ref_id,
      amount: parseFloat(amount),
      currency: 'BDT',
      status: status === 'Success' ? 'VALID' : 'FAILED',
      rawPayload: req.body,
    });

    return res.json(verification);
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// ==================== ADMIN PROTECTED FINANCIAL ENDPOINTS ====================

/**
 * POST /api/admin/orders/:id/collect-cod
 * Authorized staff records COD payment upon courier cash handover
 */
paymentRouter.post(
  '/admin/:id/collect-cod',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'order_manager']),
  (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const { notes } = req.body;

    const result = db.collectCodPayment(id, req.admin!.name, notes);
    if (!result.success) {
      return res.status(400).json({ success: false, error: result.error });
    }

    if (result.order) {
      NotificationService.sendTelegramPaymentStatusChanged(
        result.order,
        result.order.paymentStatus,
        req.admin!.name,
        notes || 'Cash on Delivery collected'
      ).catch((err) => {
        console.error('[Telegram COD Notification Error]:', err);
      });
    }

    return res.json({
      success: true,
      message: 'Cash on Delivery payment recorded successfully.',
      order: result.order,
      payment: result.payment,
    });
  }
);

/**
 * POST /api/admin/orders/:id/refund
 * Authorized staff records order refund with mandatory reason
 */
paymentRouter.post(
  '/admin/:id/refund',
  requireAdminAuth,
  requireRole(['super_admin', 'admin']),
  (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const { amount, reason } = req.body;

    if (typeof amount !== 'number' || amount <= 0) {
      return res.status(400).json({ success: false, error: 'Valid positive refund amount is required.' });
    }
    if (!reason || !reason.trim()) {
      return res.status(400).json({ success: false, error: 'Refund reason is mandatory for financial audit.' });
    }

    const result = db.refundOrder(id, amount, reason.trim(), req.admin!.name);
    if (!result.success) {
      return res.status(400).json({ success: false, error: result.error });
    }

    if (result.order) {
      NotificationService.sendTelegramPaymentStatusChanged(
        result.order,
        result.order.paymentStatus,
        req.admin!.name,
        `Refunded ৳${amount}: ${reason.trim()}`
      ).catch((err) => {
        console.error('[Telegram Refund Notification Error]:', err);
      });
    }

    return res.json({
      success: true,
      message: `Refund of ৳${amount} issued successfully.`,
      order: result.order,
      payment: result.payment,
    });
  }
);

/**
 * POST /api/admin/orders/:id/cancel
 * Staff cancels order and safely restores inventory exactly once
 */
paymentRouter.post(
  '/admin/:id/cancel',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'order_manager']),
  (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const { reason } = req.body;

    if (!reason || !reason.trim()) {
      return res.status(400).json({ success: false, error: 'Cancellation reason is required.' });
    }

    const result = db.cancelOrder(id, reason.trim(), req.admin!.name);
    if (!result.success) {
      return res.status(400).json({ success: false, error: result.error });
    }

    if (result.order) {
      NotificationService.sendTelegramOrderCancelled(
        result.order,
        reason.trim(),
        req.admin!.name
      ).catch((err) => {
        console.error('[Telegram Cancel Notification Error]:', err);
      });
    }

    return res.json({
      success: true,
      message: 'Order cancelled and stock restored to catalog inventory.',
      order: result.order,
    });
  }
);
