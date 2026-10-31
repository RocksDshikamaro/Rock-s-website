/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router, Request, Response } from 'express';
import { db } from '../db/database';
import { DbCategory } from '../db/types';
import { requireAdminAuth, requireRole, AuthenticatedRequest } from '../middleware/auth';

export const categoryRouter = Router();

/**
 * GET /api/categories (Public)
 */
categoryRouter.get('/', (req: Request, res: Response) => {
  const categories = db.getCategories().filter((c) => c.active);
  return res.json({ success: true, categories });
});

/**
 * GET /api/admin/categories (Admin)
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
 * POST /api/admin/categories (Admin)
 */
categoryRouter.post(
  '/admin/create',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'product_manager']),
  (req: AuthenticatedRequest, res: Response) => {
    const { name, nameBn, slug, description, descriptionBn, image, displayOrder, active } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Category name is required.' });
    }

    const cleanSlug = (slug || name)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const now = new Date().toISOString();
    const newCat: DbCategory = {
      id: `cat-${cleanSlug}-${Date.now().toString().slice(-4)}`,
      name: name.trim(),
      nameBn: nameBn?.trim(),
      slug: cleanSlug,
      description: description || '',
      descriptionBn,
      image: image || 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=800&auto=format&fit=crop&q=80',
      displayOrder: displayOrder || 99,
      active: active !== false,
      createdAt: now,
      updatedAt: now,
    };

    const saved = db.createCategory(newCat);
    return res.status(201).json({ success: true, category: saved });
  }
);

/**
 * PUT /api/admin/categories/:id
 */
categoryRouter.put(
  '/admin/:id',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'product_manager']),
  (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const updated = db.updateCategory(id, req.body);
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Category not found.' });
    }
    return res.json({ success: true, category: updated });
  }
);

/**
 * DELETE /api/admin/categories/:id
 * Safeguarded against deleting categories still referenced by active products!
 */
categoryRouter.delete(
  '/admin/:id',
  requireAdminAuth,
  requireRole(['super_admin', 'admin']),
  (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const result = db.deleteCategory(id);
    if (!result.success) {
      return res.status(400).json({ success: false, error: result.error });
    }
    return res.json({ success: true, message: 'Category removed successfully.' });
  }
);
