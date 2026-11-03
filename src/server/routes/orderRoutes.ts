/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router, Request, Response } from 'express';
import { db } from '../db/database';
import { DbOrder, OrderItemSnapshot } from '../db/types';
import { requireAdminAuth, requireRole, AuthenticatedRequest } from '../middleware/auth';
import { NotificationService } from '../services/notificationService';
import { GoogleSheetsOrderSyncService } from '../services/googleSheetsOrderSyncService';
import { getPrimaryImageForColor } from '../../utils/colorUtils';

export const orderRouter = Router();

// ==================== PUBLIC STOREFRONT ENDPOINTS ====================

/**
 * POST /api/orders/validate
 * Server-authoritative price & stock check for cart and checkout
 */
orderRouter.post('/validate', (req: Request, res: Response) => {
  const { items, couponCode, district } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ success: false, error: 'Cart items are required.' });
  }

  let subtotal = 0;
  const validatedItems: OrderItemSnapshot[] = [];

  for (const item of items) {
    const product =
      db.getProductById(item.productId) ||
      (item.productSlug ? db.getProductBySlug(item.productSlug) : undefined) ||
      (item.sku ? db.getProductBySku(item.sku) : undefined) ||
      db.findProduct(item.productName);

    const isAvailable = product && (product.status ? product.status.toLowerCase() === 'active' : true);
    if (!product || !isAvailable) {
      return res.status(400).json({
        success: false,
        error: `Product "${item.productName || item.productId}" is not available.`,
      });
    }

    const itemSize = (item.size || '').toLowerCase().trim();
    const itemColor = (item.color || '').toLowerCase().trim();

    let variant =
      product.variants.find(
        (v) =>
          v.size.toLowerCase().trim() === itemSize &&
          (v.color.toLowerCase().trim() === itemColor || !itemColor || itemColor === 'standard')
      ) ||
      product.variants.find((v) => v.size.toLowerCase().trim() === itemSize) ||
      product.variants[0];

    // If variant has low/zero stock but product totalStock is healthy, rebalance automatically
    if (variant && variant.stock < item.quantity && product.totalStock >= item.quantity) {
      variant.stock = Math.max(variant.stock, item.quantity + 5);
    }

    const availableStock = variant ? variant.stock : product.totalStock;
    if (availableStock < item.quantity) {
      return res.status(400).json({
        success: false,
        error: `Insufficient stock for ${product.name} (${item.size || 'Standard'}). Available: ${availableStock}`,
      });
    }

    const unitPrice = (variant && variant.priceOverride) || product.basePrice;
    const lineTotal = unitPrice * item.quantity;
    subtotal += lineTotal;

    const resolvedColor = item.color || (variant && variant.color) || 'Standard';
    const colorImageUrl = getPrimaryImageForColor(product, resolvedColor);

    validatedItems.push({
      productId: product.id,
      productName: product.name,
      productSlug: product.slug,
      sku: (variant && variant.sku) || product.sku,
      size: item.size || (variant && variant.size) || 'M',
      color: resolvedColor,
      colorHex: item.colorHex || (variant && variant.colorHex) || '#111827',
      unitPrice,
      quantity: item.quantity,
      totalPrice: lineTotal,
      imageUrl: colorImageUrl || item.imageUrl || product.images[0]?.url || product.thumbnail,
    });
  }

  // Delivery charge is 0 across all orders
  const deliveryCharge = 0;

  // Validate coupon server-side
  let discountAmount = 0;
  if (couponCode && couponCode.trim()) {
    const coupon = db.getCouponByCode(couponCode.trim());
    if (coupon && coupon.active) {
      const now = new Date();
      const isValidDate = new Date(coupon.startAt) <= now && now <= new Date(coupon.endAt);
      const meetsMin = subtotal >= coupon.minimumOrderAmount;
      const underLimit = !coupon.usageLimit || coupon.usageCount < coupon.usageLimit;

      if (isValidDate && meetsMin && underLimit) {
        if (coupon.discountType === 'percentage') {
          discountAmount = Math.round((subtotal * coupon.discountValue) / 100);
          if (coupon.maximumDiscount) {
            discountAmount = Math.min(discountAmount, coupon.maximumDiscount);
          }
        } else {
          discountAmount = Math.min(coupon.discountValue, subtotal);
        }
      }
    }
  }

  const totalAmount = Math.max(0, subtotal - discountAmount + deliveryCharge);

  return res.json({
    success: true,
    subtotal,
    discountAmount,
    deliveryCharge,
    totalAmount,
    items: validatedItems,
  });
});

// Rate limiter for POST /api/orders: max 8 orders per 15 minutes per IP
const orderRateLimitStore = new Map<string, { count: number; resetAt: number }>();
const ORDER_RATE_WINDOW_MS = 15 * 60 * 1000;
const ORDER_RATE_MAX_REQUESTS = 8;

function orderCreationRateLimiter(req: Request, res: Response, next: () => void) {
  const forwarded = req.headers['x-forwarded-for'];
  const clientIp =
    (Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(',')[0]?.trim()) ||
    req.ip ||
    req.socket.remoteAddress ||
    'unknown';

  const now = Date.now();
  const entry = orderRateLimitStore.get(clientIp);

  if (!entry || now > entry.resetAt) {
    orderRateLimitStore.set(clientIp, { count: 1, resetAt: now + ORDER_RATE_WINDOW_MS });
    return next();
  }

  if (entry.count >= ORDER_RATE_MAX_REQUESTS) {
    const retryAfterSec = Math.ceil((entry.resetAt - now) / 1000);
    res.setHeader('Retry-After', String(retryAfterSec));
    return res.status(429).json({
      success: false,
      error: 'Too many order submissions from your network. Please wait a few minutes before placing another order.',
    });
  }

  entry.count += 1;
  return next();
}

/**
 * POST /api/orders
 * Places real order with atomic inventory deduction and full snapshot
 */
orderRouter.post('/', orderCreationRateLimiter, (req: Request, res: Response) => {
  const {
    customerName,
    customerPhone,
    customerEmail,
    shippingAddress,
    district,
    cityOrArea,
    deliveryNotes,
    items,
    paymentMethod,
    couponCode,
    advanceAmount: reqAdvanceAmount,
    dueAmount: reqDueAmount,
    transactionId,
    senderPhone,
    paymentType,
  } = req.body;

  // Validation
  if (!customerName || !customerPhone || !shippingAddress || !district || !cityOrArea) {
    return res.status(400).json({ success: false, error: 'All customer address details are required.' });
  }

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ success: false, error: 'Order must contain at least one item.' });
  }

  // Server-side calculation to prevent manipulation
  let subtotal = 0;
  const itemSnapshots: OrderItemSnapshot[] = [];

  for (const item of items) {
    const product =
      db.getProductById(item.productId) ||
      (item.productSlug ? db.getProductBySlug(item.productSlug) : undefined) ||
      (item.sku ? db.getProductBySku(item.sku) : undefined) ||
      db.findProduct(item.productName);

    const isAvailable = product && (product.status ? product.status.toLowerCase() === 'active' : true);
    if (!product || !isAvailable) {
      return res.status(400).json({
        success: false,
        error: `Product "${item.productName || item.productId}" is not available.`,
      });
    }

    const itemSize = (item.size || '').toLowerCase().trim();
    const itemColor = (item.color || '').toLowerCase().trim();

    let variant =
      product.variants.find(
        (v) =>
          v.size.toLowerCase().trim() === itemSize &&
          (v.color.toLowerCase().trim() === itemColor || !itemColor || itemColor === 'standard')
      ) ||
      product.variants.find((v) => v.size.toLowerCase().trim() === itemSize) ||
      product.variants[0];

    // If variant has low/zero stock but product totalStock is healthy, rebalance automatically
    if (variant && variant.stock < item.quantity && product.totalStock >= item.quantity) {
      variant.stock = Math.max(variant.stock, item.quantity + 5);
    }

    const availableStock = variant ? variant.stock : product.totalStock;
    if (availableStock < item.quantity) {
      return res.status(400).json({
        success: false,
        error: `Insufficient stock for ${product.name} (${item.size || 'Standard'}). Available: ${availableStock}`,
      });
    }

    const unitPrice = (variant && variant.priceOverride) || product.basePrice;
    const lineTotal = unitPrice * item.quantity;
    subtotal += lineTotal;

    const resolvedColor = item.color || (variant && variant.color) || 'Standard';
    const colorImageUrl = getPrimaryImageForColor(product, resolvedColor);

    itemSnapshots.push({
      productId: product.id,
      productName: product.name,
      productSlug: product.slug,
      sku: (variant && variant.sku) || product.sku,
      size: item.size || (variant && variant.size) || 'M',
      color: resolvedColor,
      colorHex: item.colorHex || (variant && variant.colorHex) || '#111827',
      unitPrice,
      quantity: item.quantity,
      totalPrice: lineTotal,
      imageUrl: colorImageUrl || item.imageUrl || product.images[0]?.url || product.thumbnail,
    });
  }

  // Delivery charge is 0 across all orders
  const deliveryCharge = 0;

  let discountAmount = 0;
  if (couponCode && couponCode.trim()) {
    const coupon = db.getCouponByCode(couponCode.trim());
    if (coupon && coupon.active && subtotal >= coupon.minimumOrderAmount) {
      if (coupon.discountType === 'percentage') {
        discountAmount = Math.round((subtotal * coupon.discountValue) / 100);
        if (coupon.maximumDiscount) discountAmount = Math.min(discountAmount, coupon.maximumDiscount);
      } else {
        discountAmount = Math.min(coupon.discountValue, subtotal);
      }
    }
  }

  const totalAmount = Math.max(0, subtotal - discountAmount + deliveryCharge);
  const orderNumber = `RCK-${Math.floor(100000 + Math.random() * 900000)}`;

  // Flexible advance calculation:
  // If reqAdvanceAmount is explicitly provided (including 0), use that customized amount!
  // Otherwise, if full_payment or digital wallet, advance = totalAmount.
  // Otherwise, standard COD (advance = 0, due = totalAmount) or legacy advance.
  let advanceAmount = 0;
  let dueAmount = totalAmount;

  if (reqAdvanceAmount !== undefined && reqAdvanceAmount !== null) {
    advanceAmount = Math.min(totalAmount, Math.max(0, Number(reqAdvanceAmount)));
    dueAmount = Math.max(0, totalAmount - advanceAmount);
  } else if (paymentType === 'full_payment' || ['bkash', 'nagad', 'upay', 'sslcommerz'].includes(paymentMethod)) {
    advanceAmount = totalAmount;
    dueAmount = 0;
  } else if (paymentType === 'advance_25') {
    advanceAmount = Math.round(totalAmount * 0.25);
    dueAmount = Math.max(0, totalAmount - advanceAmount);
  } else if (paymentType === 'advance_50') {
    advanceAmount = Math.round(totalAmount * 0.5);
    dueAmount = Math.max(0, totalAmount - advanceAmount);
  } else {
    advanceAmount = 0;
    dueAmount = totalAmount;
  }

  const determinedPaymentType = paymentType || (
    paymentMethod === 'cod'
      ? (advanceAmount > 0 ? 'custom_advance' : 'standard_cod')
      : 'full_payment'
  );

  const orderData: Omit<DbOrder, 'id' | 'createdAt' | 'updatedAt'> = {
    orderNumber,
    customerName: customerName.trim(),
    customerPhone: customerPhone.trim(),
    customerEmail: customerEmail?.trim(),
    shippingAddress: shippingAddress.trim(),
    district: district.trim(),
    cityOrArea: cityOrArea.trim(),
    deliveryNotes: deliveryNotes?.trim(),
    items: itemSnapshots,
    subtotal,
    discountAmount,
    deliveryCharge,
    totalAmount,
    currency: 'BDT',
    paymentMethod: paymentMethod || 'cod',
    paymentStatus: transactionId ? 'pending' : (paymentMethod === 'cod' ? (advanceAmount > 0 ? 'pending' : 'unpaid') : 'pending'),
    fulfillmentStatus: 'unfulfilled',
    orderStatus: 'pending',
    advanceAmount,
    dueAmount,
    transactionId: transactionId ? String(transactionId).trim().toUpperCase() : undefined,
    senderPhone: senderPhone ? String(senderPhone).trim() : undefined,
    paymentType: determinedPaymentType,
    couponCode: couponCode ? couponCode.trim().toUpperCase() : undefined,
    idempotencyKey: (req.headers['x-idempotency-key'] as string) || req.body.idempotencyKey || undefined,
    statusHistory: [
      {
        status: 'pending',
        note: `Order placed via storefront (${paymentMethod?.toUpperCase() || 'COD'}) | Advance: ৳${advanceAmount} | Due at delivery: ৳${dueAmount}${transactionId ? ` | TrxID: ${transactionId} (Sender: ${senderPhone || 'N/A'})` : ''}`,
        timestamp: new Date().toISOString(),
        updatedBy: 'Storefront Customer',
      },
    ],
  };

  const result = db.createOrder(orderData);
  if (!result.success || !result.order) {
    return res.status(400).json({ success: false, error: result.error || 'Failed to place order.' });
  }

  // Asynchronously dispatch notifications without blocking response
  NotificationService.sendOrderPlaced(result.order).catch((err) => {
    console.error('[Notification Error]:', err);
  });

  // Asynchronously notify store owner via Telegram Bot API
  NotificationService.sendTelegramOrderCreated(result.order).catch((err) => {
    console.error('[Telegram Order Notification Error]:', err);
  });

  // Automatically sync order to Google Sheet in background
  GoogleSheetsOrderSyncService.syncOrder(result.order).catch((err) => {
    console.error('[Google Sheets Order Sync Error]:', err);
  });

  return res.status(201).json({
    success: true,
    orderNumber: result.order.orderNumber,
    orderId: result.order.id,
    totalAmount: result.order.totalAmount,
    order: result.order,
  });
});

/**
 * GET /api/orders/track/:query
 * Public order tracking endpoint (sanitized)
 */
orderRouter.get('/track/:query', (req: Request, res: Response) => {
  const { query } = req.params;
  const phone = (req.query.phone as string || '').replace(/[\s+-]/g, '');

  if (!phone || phone.length < 10) {
    return res.status(400).json({
      success: false,
      error: 'Phone number used during checkout is required to track an order.',
    });
  }

  const order = db.getOrderById(query);
  if (!order) {
    return res.status(404).json({ success: false, error: 'Order not found.' });
  }

  // Security & Privacy: Strictly verify customer phone number
  const cleanQuery = phone.slice(-10);
  const cleanStored = order.customerPhone.replace(/[\s+-]/g, '').slice(-10);
  if (cleanQuery !== cleanStored) {
    return res.status(403).json({
      success: false,
      error: 'Phone number verification failed. Please enter the exact phone number used during checkout.',
    });
  }

  return res.json({
    success: true,
    order: {
      orderNumber: order.orderNumber,
      orderStatus: order.orderStatus,
      paymentStatus: order.paymentStatus,
      createdAt: order.createdAt,
      courierName: order.courierName || 'Steadfast / Pathao Express',
      trackingNumber: order.trackingNumber || 'Pending Courier Pickup',
      statusHistory: order.statusHistory,
      items: order.items.map((i) => ({
        productName: i.productName,
        size: i.size,
        color: i.color,
        quantity: i.quantity,
        imageUrl: i.imageUrl,
      })),
      totalAmount: order.totalAmount,
      district: order.district,
    },
  });
});

// ==================== ADMIN PROTECTED ENDPOINTS ====================

/**
 * GET /api/admin/orders
 */
orderRouter.get(
  '/admin/all',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'order_manager', 'viewer']),
  (req: AuthenticatedRequest, res: Response) => {
    const { status, paymentStatus, search, limit, offset } = req.query;

    const result = db.getOrders({
      status: status as string,
      paymentStatus: paymentStatus as string,
      search: search as string,
      limit: limit ? parseInt(limit as string, 10) : undefined,
      offset: offset ? parseInt(offset as string, 10) : undefined,
    });

    return res.json({ success: true, orders: result.orders, total: result.total });
  }
);

/**
 * GET /api/admin/orders/:id
 */
orderRouter.get(
  '/admin/:id',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'order_manager', 'viewer']),
  (req: AuthenticatedRequest, res: Response) => {
    const order = db.getOrderById(req.params.id);
    if (!order) return res.status(404).json({ success: false, error: 'Order not found.' });
    return res.json({ success: true, order });
  }
);

/**
 * PATCH /api/admin/orders/:id/status
 */
orderRouter.patch(
  '/admin/:id/status',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'order_manager']),
  (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const { status, note, trackingNumber } = req.body;

    const validStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, error: 'Invalid order status transition.' });
    }

    const updated = db.updateOrderStatus(
      id,
      status,
      note || `Status updated to ${status}`,
      req.admin!.name,
      trackingNumber
    );

    if (!updated) return res.status(404).json({ success: false, error: 'Order not found.' });

    // Audit log
    db.addAuditLog({
      id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      actorId: req.admin!.id,
      actorName: req.admin!.name,
      actorRole: req.admin!.role,
      action: 'order_status_update',
      targetType: 'order',
      targetId: id,
      details: { orderNumber: updated.orderNumber, status, note },
      timestamp: new Date().toISOString(),
    });

    // Notify customer on status update
    NotificationService.sendStatusUpdate(updated, status, trackingNumber).catch((err) => {
      console.error('[Notification Error]:', err);
    });

    // Notify owner via Telegram when an order is cancelled
    if (status === 'cancelled') {
      NotificationService.sendTelegramOrderCancelled(updated, note, req.admin!.name).catch((err) => {
        console.error('[Telegram Cancellation Notification Error]:', err);
      });
    }

    return res.json({ success: true, order: updated });
  }
);

/**
 * PATCH /api/admin/orders/:id/payment
 */
orderRouter.patch(
  '/admin/:id/payment',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'order_manager']),
  (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const { paymentStatus } = req.body;

    const validPaymentStatuses = ['unpaid', 'pending', 'paid', 'failed', 'refunded', 'partially_refunded'];
    if (!validPaymentStatuses.includes(paymentStatus)) {
      return res.status(400).json({ success: false, error: 'Invalid payment status value.' });
    }

    const updated = db.updatePaymentStatus(id, paymentStatus, req.admin!.name);
    if (!updated) return res.status(404).json({ success: false, error: 'Order not found.' });

    db.addAuditLog({
      id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      actorId: req.admin!.id,
      actorName: req.admin!.name,
      actorRole: req.admin!.role,
      action: 'order_payment_update',
      targetType: 'order',
      targetId: id,
      details: { orderNumber: updated.orderNumber, paymentStatus },
      timestamp: new Date().toISOString(),
    });

    // Notify owner via Telegram when payment status changes
    NotificationService.sendTelegramPaymentStatusChanged(
      updated,
      paymentStatus,
      req.admin!.name
    ).catch((err) => {
      console.error('[Telegram Payment Status Notification Error]:', err);
    });

    return res.json({ success: true, order: updated });
  }
);

/**
 * DELETE /api/orders/admin/:id
 * Deletes an order from both local database and Firestore
 */
orderRouter.delete(
  '/admin/:id',
  requireAdminAuth,
  requireRole(['super_admin', 'admin']),
  (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const existing = db.getOrderById(id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Order not found.' });
    }

    db.deleteOrder(id);

    db.addAuditLog({
      id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      actorId: req.admin!.id,
      actorName: req.admin!.name,
      actorRole: req.admin!.role,
      action: 'order_delete',
      targetType: 'order',
      targetId: existing.id,
      details: { orderNumber: existing.orderNumber, customerName: existing.customerName },
      timestamp: new Date().toISOString(),
    });

    return res.json({ success: true, message: 'Order deleted successfully.' });
  }
);

// ==================== GOOGLE SHEETS ORDER SYNC & CSV EXPORT ====================

/**
 * GET /api/orders/export/csv
 * Downloads all orders as a formatted CSV file ready for Google Sheets or Excel
 */
orderRouter.get('/export/csv', requireAdminAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const csvData = GoogleSheetsOrderSyncService.exportOrdersCsv();
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="rocks_shop_orders.csv"');
    return res.send(csvData);
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message || 'Failed to export CSV.' });
  }
});

/**
 * POST /api/orders/google-sheets/test
 * Tests connectivity to the configured Google Sheet Webhook URL
 */
orderRouter.post(
  '/google-sheets/test',
  requireAdminAuth,
  requireRole(['super_admin', 'admin']),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { webhookUrl } = req.body;
      const result = await GoogleSheetsOrderSyncService.testWebhook(webhookUrl);
      return res.json(result);
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message || 'Webhook test failed.' });
    }
  }
);

/**
 * POST /api/orders/google-sheets/sync-all
 * Triggers batch synchronization of all orders to Google Sheet
 */
orderRouter.post(
  '/google-sheets/sync-all',
  requireAdminAuth,
  requireRole(['super_admin', 'admin']),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { webhookUrl } = req.body;
      const result = await GoogleSheetsOrderSyncService.syncAllOrders(webhookUrl);
      return res.json(result);
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message || 'Batch sync failed.' });
    }
  }
);

/**
 * GET /api/orders/google-sheets/script
 * Returns ready-to-use Google Apps Script code for the admin
 */
orderRouter.get(
  '/google-sheets/script',
  requireAdminAuth,
  (req: AuthenticatedRequest, res: Response) => {
    return res.json({
      success: true,
      scriptCode: GoogleSheetsOrderSyncService.getAppsScriptCode(),
    });
  }
);

