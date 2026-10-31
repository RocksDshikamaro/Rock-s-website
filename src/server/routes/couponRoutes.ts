/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router, Request, Response } from 'express';
import { db } from '../db/database';
import { DbCoupon } from '../db/types';
import { requireAdminAuth, requireRole, AuthenticatedRequest } from '../middleware/auth';

export const couponRouter = Router();

/**
 * POST /api/coupons/validate (Public)
 */
couponRouter.post('/validate', (req: Request, res: Response) => {
  const { code, subtotal } = req.body;

  if (!code || typeof subtotal !== 'number') {
    return res.status(400).json({ success: false, error: 'Code and subtotal are required.' });
  }

  const coupon = db.getCouponByCode(code);
  if (!coupon || !coupon.active) {
    return res.status(400).json({ success: false, error: 'Invalid or inactive coupon code.' });
  }

  const now = new Date();
  if (new Date(coupon.startAt) > now || now > new Date(coupon.endAt)) {
    return res.status(400).json({ success: false, error: 'This coupon has expired.' });
  }

  if (subtotal < coupon.minimumOrderAmount) {
    return res.status(400).json({
      success: false,
      error: `Minimum order amount of ৳${coupon.minimumOrderAmount} required for this coupon.`,
    });
  }

  if (coupon.usageLimit && coupon.usageCount >= coupon.usageLimit) {
    return res.status(400).json({ success: false, error: 'Coupon usage limit has been reached.' });
  }

  let discount = 0;
  if (coupon.discountType === 'percentage') {
    discount = Math.round((subtotal * coupon.discountValue) / 100);
    if (coupon.maximumDiscount) discount = Math.min(discount, coupon.maximumDiscount);
  } else {
    discount = Math.min(coupon.discountValue, subtotal);
  }

  return res.json({
    success: true,
    code: coupon.code,
    discountAmount: discount,
    discountType: coupon.discountType,
    discountValue: coupon.discountValue,
    description: coupon.description,
  });
});

/**
 * GET /api/admin/coupons
 */
couponRouter.get(
  '/admin/all',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'viewer']),
  (req: AuthenticatedRequest, res: Response) => {
    const coupons = db.getCoupons();
    return res.json({ success: true, coupons });
  }
);

/**
 * POST /api/admin/coupons
 */
couponRouter.post(
  '/admin/create',
  requireAdminAuth,
  requireRole(['super_admin', 'admin']),
  (req: AuthenticatedRequest, res: Response) => {
    const data = req.body;

    if (!data.code || !data.discountValue) {
      return res.status(400).json({ success: false, error: 'Coupon code and discount value required.' });
    }

    const cleanCode = data.code.trim().toUpperCase();
    if (db.getCouponByCode(cleanCode)) {
      return res.status(400).json({ success: false, error: 'Coupon code already exists.' });
    }

    const now = new Date().toISOString();
    const newCoupon: DbCoupon = {
      id: `cp-${Date.now()}`,
      code: cleanCode,
      description: data.description || '',
      discountType: data.discountType || 'percentage',
      discountValue: Number(data.discountValue),
      minimumOrderAmount: Number(data.minimumOrderAmount || 0),
      maximumDiscount: data.maximumDiscount ? Number(data.maximumDiscount) : undefined,
      startAt: data.startAt || now,
      endAt: data.endAt || new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString(),
      usageLimit: data.usageLimit ? Number(data.usageLimit) : undefined,
      usageCount: 0,
      active: data.active !== false,
      createdAt: now,
      updatedAt: now,
    };

    const saved = db.createCoupon(newCoupon);
    return res.status(201).json({ success: true, coupon: saved });
  }
);

/**
 * PUT /api/admin/coupons/:id
 */
couponRouter.put(
  '/admin/:id',
  requireAdminAuth,
  requireRole(['super_admin', 'admin']),
  (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const updated = db.updateCoupon(id, req.body);
    if (!updated) return res.status(404).json({ success: false, error: 'Coupon not found.' });
    return res.json({ success: true, coupon: updated });
  }
);

/**
 * DELETE /api/admin/coupons/:id
 */
couponRouter.delete(
  '/admin/:id',
  requireAdminAuth,
  requireRole(['super_admin', 'admin']),
  (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const success = db.deleteCoupon(id);
    if (!success) return res.status(404).json({ success: false, error: 'Coupon not found.' });
    return res.json({ success: true, message: 'Coupon deleted.' });
  }
);
