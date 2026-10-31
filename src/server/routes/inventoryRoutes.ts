/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router, Response } from 'express';
import { db } from '../db/database';
import { requireAdminAuth, requireRole, AuthenticatedRequest } from '../middleware/auth';

export const inventoryRouter = Router();

/**
 * GET /api/admin/inventory
 * Returns inventory breakdown per product and variant
 */
inventoryRouter.get(
  '/',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'product_manager', 'order_manager', 'viewer']),
  (req: AuthenticatedRequest, res: Response) => {
    const { search, lowStockOnly } = req.query;

    const { products } = db.getProducts({ search: search as string });

    const inventoryItems = products.flatMap((p) =>
      p.variants.map((v) => ({
        productId: p.id,
        productName: p.name,
        productSku: p.sku,
        categoryName: p.categoryName,
        thumbnail: p.thumbnail,
        variantId: v.variantId,
        size: v.size,
        color: v.color,
        colorHex: v.colorHex,
        variantSku: v.sku,
        stock: v.stock,
        lowStockThreshold: p.lowStockThreshold,
        isLowStock: v.stock <= p.lowStockThreshold && v.stock > 0,
        isOutOfStock: v.stock === 0,
      }))
    );

    let filtered = inventoryItems;
    if (lowStockOnly === 'true') {
      filtered = filtered.filter((item) => item.isLowStock || item.isOutOfStock);
    }

    return res.json({
      success: true,
      items: filtered,
      total: filtered.length,
    });
  }
);

/**
 * POST /api/admin/inventory/adjust
 * Adjusts variant inventory with mandatory reason and records audit log
 */
inventoryRouter.post(
  '/adjust',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'product_manager']),
  (req: AuthenticatedRequest, res: Response) => {
    const { productId, variantId, quantityDelta, reason } = req.body;

    if (!productId || !variantId) {
      return res.status(400).json({ success: false, error: 'Product ID and Variant ID are required.' });
    }
    if (typeof quantityDelta !== 'number' || isNaN(quantityDelta) || quantityDelta === 0) {
      return res.status(400).json({ success: false, error: 'Valid non-zero quantity change is required.' });
    }
    if (!reason || !reason.trim()) {
      return res.status(400).json({ success: false, error: 'Adjustment reason is required for audit.' });
    }

    const result = db.adjustStock(
      productId,
      variantId,
      quantityDelta,
      reason.trim(),
      req.admin!.name
    );

    if (!result.success) {
      return res.status(400).json({ success: false, error: result.error });
    }

    return res.json({
      success: true,
      message: 'Stock updated successfully.',
      newStock: result.newStock,
    });
  }
);
