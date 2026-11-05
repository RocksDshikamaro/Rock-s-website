/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router, Request, Response } from 'express';
import { db } from '../db/database';
import { requireAdminAuth, requireRole, AuthenticatedRequest } from '../middleware/auth';
import { HtmlExportService } from '../services/htmlExportService';

export const settingsRouter = Router();

/**
 * GET /api/settings (Public storefront)
 */
settingsRouter.get('/', (req: Request, res: Response) => {
  const settings = db.getSettings();
  return res.json({
    success: true,
    settings: {
      storeName: settings.storeName,
      storeTagline: settings.storeTagline,
      hotline: settings.hotline,
      supportEmail: settings.supportEmail,
      studioAddress: settings.studioAddress,
      currency: settings.currency,
      defaultLocale: settings.defaultLocale,
      timezone: settings.timezone,
      deliveryChargeInsideDhaka: settings.deliveryChargeInsideDhaka,
      deliveryChargeOutsideDhaka: settings.deliveryChargeOutsideDhaka,
      freeDeliveryThreshold: settings.freeDeliveryThreshold,
      announcementTickerBn: settings.announcementTickerBn,
      announcementTickerEn: settings.announcementTickerEn,
      codEnabled: settings.codEnabled,
      bkashEnabled: settings.bkashEnabled,
      nagadEnabled: settings.nagadEnabled,
      sslcommerzEnabled: settings.sslcommerzEnabled,
      homepage: db.getResolvedHomepageData(),
    },
  });
});

/**
 * GET /api/settings/homepage (Public storefront)
 * Also accessible via /api/homepage
 */
settingsRouter.get('/homepage', (req: Request, res: Response) => {
  return res.json({
    success: true,
    homepage: db.getResolvedHomepageData(),
  });
});

/**
 * GET /api/admin/settings
 */
settingsRouter.get(
  '/admin/all',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'viewer']),
  (req: AuthenticatedRequest, res: Response) => {
    const settings = db.getSettings();
    return res.json({ success: true, settings });
  }
);

/**
 * GET /api/settings/admin/homepage
 * Fetches raw editable homepage settings for the Admin panel
 */
settingsRouter.get(
  '/admin/homepage',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'product_manager', 'order_manager', 'viewer']),
  (req: AuthenticatedRequest, res: Response) => {
    try {
      return res.json({
        success: true,
        homepage: db.getHomepageSettings(),
        resolved: db.getResolvedHomepageData(),
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message || 'Failed to load homepage settings' });
    }
  }
);

/**
 * PUT /api/settings/admin/homepage
 * Updates homepage settings (Hero featured card, hero stats, announcement, hero content)
 */
settingsRouter.put(
  '/admin/homepage',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'product_manager']),
  (req: AuthenticatedRequest, res: Response) => {
    try {
      const updates = req.body || {};

      // Validate custom image URL: never allow base64, require https://
      if (updates.featuredCardSource === 'custom' && updates.featuredCustomImageUrl) {
        const url = String(updates.featuredCustomImageUrl).trim();
        if (url.startsWith('data:image') || url.includes('base64,')) {
          return res.status(400).json({
            success: false,
            error: 'Base64 images are not allowed. Please provide a direct HTTPS image URL.',
          });
        }
        if (!url.startsWith('https://')) {
          return res.status(400).json({
            success: false,
            error: 'Image URL must be a valid secure URL starting with https://.',
          });
        }
      }

      const updated = db.updateHomepageSettings(updates, req.admin!.name);

      db.addAuditLog({
        id: `audit-${Date.now()}`,
        actorId: req.admin!.id,
        actorName: req.admin!.name,
        actorRole: req.admin!.role,
        action: 'homepage_settings_update',
        targetType: 'settings',
        targetId: 'homepage',
        details: { updatedFields: Object.keys(updates) },
        timestamp: new Date().toISOString(),
      });

      return res.json({
        success: true,
        homepage: updated,
        resolved: db.getResolvedHomepageData(),
      });
    } catch (err: any) {
      const isValErr =
        err.message?.includes('Base64') ||
        err.message?.includes('https://') ||
        err.message?.includes('URL');
      return res.status(isValErr ? 400 : 500).json({
        success: false,
        error: err.message || 'Failed to update homepage settings',
      });
    }
  }
);

/**
 * PUT /api/admin/settings
 */
settingsRouter.put(
  '/admin/update',
  requireAdminAuth,
  requireRole(['super_admin', 'admin']),
  (req: AuthenticatedRequest, res: Response) => {
    try {
      const updates = req.body;
      const updated = db.updateSettings(updates, req.admin!.name);

      db.addAuditLog({
        id: `audit-${Date.now()}`,
        actorId: req.admin!.id,
        actorName: req.admin!.name,
        actorRole: req.admin!.role,
        action: 'settings_update',
        targetType: 'settings',
        targetId: 'store_settings',
        details: { updatedFields: Object.keys(updates) },
        timestamp: new Date().toISOString(),
      });

      return res.json({ success: true, settings: updated });
    } catch (err: any) {
      const isValErr =
        err.message?.includes('Base64') ||
        err.message?.includes('https://') ||
        err.message?.includes('URL');
      return res.status(isValErr ? 400 : 500).json({
        success: false,
        error: err.message || 'Failed to update store settings',
      });
    }
  }
);

// ==================== HTML EXPORT & OFFLINE SNAPSHOT ====================

/**
 * GET /api/settings/admin/export/html
 * Downloads complete standalone storefront HTML file
 */
settingsRouter.get(
  '/admin/export/html',
  requireAdminAuth,
  (req: AuthenticatedRequest, res: Response) => {
    try {
      const html = HtmlExportService.generateStorefrontHtml();
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="rocks_shop_full_storefront.html"'
      );
      return res.send(html);
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message || 'Export error' });
    }
  }
);

/**
 * GET /api/settings/admin/export/products-html
 * Downloads products catalog printable HTML
 */
settingsRouter.get(
  '/admin/export/products-html',
  requireAdminAuth,
  (req: AuthenticatedRequest, res: Response) => {
    try {
      const html = HtmlExportService.generateProductsCatalogHtml();
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="rocks_shop_products_catalog.html"'
      );
      return res.send(html);
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message || 'Export error' });
    }
  }
);

/**
 * GET /api/settings/admin/export/orders-html
 * Downloads orders ledger HTML
 */
settingsRouter.get(
  '/admin/export/orders-html',
  requireAdminAuth,
  (req: AuthenticatedRequest, res: Response) => {
    try {
      const html = HtmlExportService.generateOrdersReportHtml();
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="rocks_shop_orders_report.html"'
      );
      return res.send(html);
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message || 'Export error' });
    }
  }
);

