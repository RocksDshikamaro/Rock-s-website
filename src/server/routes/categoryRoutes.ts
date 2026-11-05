/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router, Request, Response } from 'express';
import { db, validateCategoryImageUrl } from '../db/database';
import { DbCategory } from '../db/types';
import { requireAdminAuth, requireRole, AuthenticatedRequest } from '../middleware/auth';

export const categoryRouter = Router();

/**
 * GET /api/categories (Public)
 * Query params:
 *   - ?home=true or ?homeOnly=true -> returns only categories visible on the home page
 *     (active && showOnHomePage && (activeProductCount > 0 || showWhenEmpty))
 */
categoryRouter.get('/', (req: Request, res: Response) => {
  const homeOnly = req.query.home === 'true' || req.query.homeOnly === 'true';
  const allActive = db.getCategories().filter((c) => c.active);
  const homeCategories = db.getHomeCategories();
  const categories = homeOnly ? homeCategories : allActive;
  return res.json({
    success: true,
    categories,
    homeCategories,
  });
});

/**
 * GET /api/categories/home (Public)
 * Returns only categories visible on the home page, sorted by displayOrder.
 */
categoryRouter.get('/home', (req: Request, res: Response) => {
  const categories = db.getHomeCategories();
  return res.json({
    success: true,
    categories,
  });
});

/**
 * GET /api/categories/admin/all (Admin)
 */
categoryRouter.get(
  '/admin/all',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'product_manager', 'viewer']),
  (req: AuthenticatedRequest, res: Response) => {
    const categories = db.getCategories();
    return res.json({ success: true, categories });
  }
);

/**
 * POST /api/categories/admin/create (Admin)
 */
categoryRouter.post(
  '/admin/create',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'product_manager']),
  (req: AuthenticatedRequest, res: Response) => {
    const {
      name,
      nameBn,
      slug,
      description,
      descriptionBn,
      image,
      imageUrl,
      displayOrder,
      active,
      showOnHomePage,
      showWhenEmpty,
      customBadgeText,
      customBadgeTextBn,
    } = req.body || {};

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Category name is required.' });
    }

    const rawImg = image !== undefined ? image : imageUrl;
    const imgValidation = validateCategoryImageUrl(rawImg);
    if (!imgValidation.valid) {
      return res.status(400).json({ success: false, error: imgValidation.error });
    }

    const cleanSlug = String(slug || name)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const now = new Date().toISOString();
    const newCat: DbCategory = {
      id: `cat-${cleanSlug}-${Date.now().toString().slice(-4)}`,
      name: name.trim(),
      nameBn: typeof nameBn === 'string' ? nameBn.trim() : '',
      slug: cleanSlug || `category-${Date.now().toString().slice(-4)}`,
      description: typeof description === 'string' ? description.trim() : '',
      descriptionBn: typeof descriptionBn === 'string' ? descriptionBn.trim() : '',
      image: imgValidation.url,
      displayOrder:
        typeof displayOrder === 'number' && !isNaN(displayOrder)
          ? displayOrder
          : db.getCategories().length + 1,
      active: active !== false,
      showOnHomePage: showOnHomePage !== false,
      showWhenEmpty: showWhenEmpty === true,
      customBadgeText: typeof customBadgeText === 'string' ? customBadgeText.trim() : '',
      customBadgeTextBn: typeof customBadgeTextBn === 'string' ? customBadgeTextBn.trim() : '',
      createdAt: now,
      updatedAt: now,
    };

    try {
      const saved = db.createCategory(newCat);
      db.addAuditLog({
        id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
        actorId: req.admin?.id || 'admin',
        actorName: req.admin?.name || 'Admin',
        actorRole: req.admin?.role || 'admin',
        action: 'category_create',
        targetType: 'category',
        targetId: saved.id,
        details: { name: saved.name, slug: saved.slug, showOnHomePage: saved.showOnHomePage },
        timestamp: now,
      });
      return res.status(201).json({ success: true, category: saved });
    } catch (err: any) {
      return res.status(400).json({ success: false, error: err.message || 'Failed to create category.' });
    }
  }
);

/**
 * PUT /api/categories/admin/reorder (Admin)
 */
categoryRouter.put(
  '/admin/reorder',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'product_manager']),
  (req: AuthenticatedRequest, res: Response) => {
    const { orderedIds } = req.body || {};
    if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
      return res.status(400).json({ success: false, error: 'orderedIds array is required.' });
    }

    const categories = db.reorderCategories(orderedIds);
    db.addAuditLog({
      id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
      actorId: req.admin?.id || 'admin',
      actorName: req.admin?.name || 'Admin',
      actorRole: req.admin?.role || 'admin',
      action: 'category_reorder',
      targetType: 'category',
      targetId: 'all',
      details: { orderedIds },
      timestamp: new Date().toISOString(),
    });

    return res.json({ success: true, categories });
  }
);

/**
 * PUT /api/categories/admin/:id
 */
categoryRouter.put(
  '/admin/:id',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'product_manager']),
  (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const body = req.body || {};

    if (body.name !== undefined && (!body.name || typeof body.name !== 'string' || !body.name.trim())) {
      return res.status(400).json({ success: false, error: 'Category name cannot be empty.' });
    }

    const rawImg = body.image !== undefined ? body.image : body.imageUrl;
    if (rawImg !== undefined) {
      const imgValidation = validateCategoryImageUrl(rawImg);
      if (!imgValidation.valid) {
        return res.status(400).json({ success: false, error: imgValidation.error });
      }
      body.image = imgValidation.url;
    }

    const updates: Partial<DbCategory> = {};
    if (typeof body.name === 'string') updates.name = body.name.trim();
    if (typeof body.nameBn === 'string') updates.nameBn = body.nameBn.trim();
    if (typeof body.slug === 'string' && body.slug.trim()) {
      updates.slug = body.slug
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    }
    if (typeof body.description === 'string') updates.description = body.description.trim();
    if (typeof body.descriptionBn === 'string') updates.descriptionBn = body.descriptionBn.trim();
    if (body.image !== undefined) updates.image = body.image;
    if (typeof body.displayOrder === 'number' && !isNaN(body.displayOrder)) {
      updates.displayOrder = body.displayOrder;
    }
    if (typeof body.active === 'boolean') updates.active = body.active;
    if (typeof body.showOnHomePage === 'boolean') updates.showOnHomePage = body.showOnHomePage;
    if (typeof body.showWhenEmpty === 'boolean') updates.showWhenEmpty = body.showWhenEmpty;
    if (typeof body.customBadgeText === 'string') updates.customBadgeText = body.customBadgeText.trim();
    if (typeof body.customBadgeTextBn === 'string') updates.customBadgeTextBn = body.customBadgeTextBn.trim();

    try {
      const updated = db.updateCategory(id, updates);
      if (!updated) {
        return res.status(404).json({ success: false, error: 'Category not found.' });
      }
      db.addAuditLog({
        id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
        actorId: req.admin?.id || 'admin',
        actorName: req.admin?.name || 'Admin',
        actorRole: req.admin?.role || 'admin',
        action: 'category_update',
        targetType: 'category',
        targetId: updated.id,
        details: {
          name: updated.name,
          showOnHomePage: updated.showOnHomePage,
          showWhenEmpty: updated.showWhenEmpty,
          displayOrder: updated.displayOrder,
        },
        timestamp: new Date().toISOString(),
      });
      return res.json({ success: true, category: updated });
    } catch (err: any) {
      return res.status(400).json({ success: false, error: err.message || 'Failed to update category.' });
    }
  }
);

/**
 * DELETE /api/categories/admin/:id
 */
categoryRouter.delete(
  '/admin/:id',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'product_manager']),
  (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const existing = db.getCategoryById(id);
    const result = db.deleteCategory(id);
    if (!result.success) {
      return res.status(400).json({ success: false, error: result.error });
    }
    db.addAuditLog({
      id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
      actorId: req.admin?.id || 'admin',
      actorName: req.admin?.name || 'Admin',
      actorRole: req.admin?.role || 'admin',
      action: 'category_delete',
      targetType: 'category',
      targetId: id,
      details: { name: existing?.name || id },
      timestamp: new Date().toISOString(),
    });
    return res.json({ success: true, message: 'Category removed successfully.' });
  }
);
