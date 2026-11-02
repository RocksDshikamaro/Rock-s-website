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
    try {
      const { search, lowStockOnly } = req.query;

      const { products } = db.getProducts({ search: search as string });

      const inventoryItems = products.flatMap((p) => {
        const variants = Array.isArray(p.variants) ? p.variants : [];
        return variants.map((v) => ({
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
          stock: v.stock ?? 0,
          lowStockThreshold: p.lowStockThreshold ?? 5,
          isLowStock: (v.stock ?? 0) <= (p.lowStockThreshold ?? 5) && (v.stock ?? 0) > 0,
          isOutOfStock: (v.stock ?? 0) === 0,
        }));
      });

      let filtered = inventoryItems;
      if (lowStockOnly === 'true') {
        filtered = filtered.filter((item) => item.isLowStock || item.isOutOfStock);
      }

      return res.json({
        success: true,
        items: filtered,
        total: filtered.length,
      });
    } catch (err: any) {
      console.error('[ROCKS SHOP] GET /api/inventory error:', err);
      return res.status(500).json({
        success: false,
        error: err?.message || 'Failed to load inventory.',
      });
    }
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
    try {
      const { productId, variantId, quantityDelta, reason } = req.body || {};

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
    } catch (err: any) {
      console.error('[ROCKS SHOP] POST /api/inventory/adjust error:', err);
      return res.status(500).json({
        success: false,
        error: err?.message || 'Failed to adjust inventory.',
      });
    }
  }
);
