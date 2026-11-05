/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router, Request, Response } from 'express';
import { db, normalizeProduct } from '../db/database';
import { DbProduct, DbProductVariant } from '../db/types';
import { requireAdminAuth, requireRole, AuthenticatedRequest } from '../middleware/auth';
import { AiProductService } from '../services/aiProductService';
import { productHasBase64Images } from '../../utils/colorUtils';
import { handleGetPublishedReviews, handleCreateReview } from './reviewRoutes';

export const productRouter = Router();

// ==================== PUBLIC STOREFRONT ENDPOINTS ====================

/**
 * GET /api/products/:productId/reviews
 * POST /api/products/:productId/reviews
 */
productRouter.get('/:productId/reviews', handleGetPublishedReviews);
productRouter.post('/:productId/reviews', handleCreateReview);

/**
 * GET /api/products
 * Public storefront: only active products, strips internal costPrice
 */
productRouter.get('/', (req: Request, res: Response) => {
  try {
    const { category, search, sort, featured, bestseller, newArrival, limit, offset } = req.query;

    const result = db.getProducts({
      category: category as string,
      search: search as string,
      sort: sort as string,
      featured: featured === 'true',
      bestseller: bestseller === 'true',
      newArrival: newArrival === 'true',
      limit: limit ? parseInt(limit as string, 10) : undefined,
      offset: offset ? parseInt(offset as string, 10) : undefined,
      isPublicStore: true,
    });

    // Strip costPrice from public results
    const sanitized = result.products.map(({ costPrice, ...rest }) => rest);

    return res.json({
      success: true,
      products: sanitized,
      total: result.total,
    });
  } catch (err: any) {
    console.error('[ROCKS SHOP] Public GET /api/products error:', err);
    return res.status(500).json({
      success: false,
      error: err?.message || 'Failed to load products.',
    });
  }
});

// ==================== ADMIN PROTECTED ENDPOINTS ====================

/**
 * GET /api/products/admin/all
 * Full administrative list with all statuses and cost margins
 */
productRouter.get(
  '/admin/all',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'product_manager', 'order_manager', 'viewer']),
  (req: AuthenticatedRequest, res: Response) => {
    try {
      const { category, search, status, sort, limit, offset } = req.query;

      const result = db.getProducts({
        category: category as string,
        search: search as string,
        status: status as string,
        sort: sort as string,
        limit: limit ? parseInt(limit as string, 10) : undefined,
        offset: offset ? parseInt(offset as string, 10) : undefined,
        isPublicStore: false,
      });

      return res.json({
        success: true,
        products: result.products,
        total: result.total,
      });
    } catch (err: any) {
      console.error('[ROCKS SHOP] Admin GET /api/products/admin/all error:', err);
      return res.status(500).json({
        success: false,
        error: err?.message || 'Failed to load admin product catalog.',
      });
    }
  }
);

/**
 * GET /api/products/admin/:id
 * Loads a single product by ID (with all admin fields including costPrice and draft/archived status)
 */
productRouter.get(
  '/admin/:id',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'product_manager', 'order_manager', 'viewer']),
  (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      if (!id) {
        return res.status(400).json({ success: false, error: 'Product ID is required.' });
      }

      const product = db.getProductById(id) || db.findProduct(id);
      if (!product) {
        return res.status(404).json({
          success: false,
          error: `Product with ID "${id}" was not found.`,
        });
      }

      return res.json({
        success: true,
        product: normalizeProduct(product),
      });
    } catch (err: any) {
      console.error('[ROCKS SHOP] Admin GET /api/products/admin/:id error:', err);
      return res.status(500).json({
        success: false,
        error: err?.message || 'Failed to load product details.',
      });
    }
  }
);

/**
 * POST /api/products/admin/create
 * Creates a new product with full server-side validation
 */
productRouter.post(
  '/admin/create',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'product_manager']),
  (req: AuthenticatedRequest, res: Response) => {
    try {
      const data = req.body || {};

      // Validation
      if (!data.name || !String(data.name).trim()) {
        return res.status(400).json({ success: false, error: 'Product name is required.' });
      }
      if (typeof data.basePrice !== 'number' || isNaN(data.basePrice) || data.basePrice < 0) {
        return res.status(400).json({ success: false, error: 'Valid non-negative base price is required.' });
      }
      if (!data.categoryId) {
        return res.status(400).json({ success: false, error: 'Category is required.' });
      }
      if (productHasBase64Images(data)) {
        return res.status(400).json({
          success: false,
          error:
            'Base64 (data:) images are not allowed in new saves. Please paste a short direct image URL instead.',
        });
      }

      const now = new Date().toISOString();
      const id = `prod-${Date.now()}`;

      // Auto slug with resilient non-empty fallback for Bangla or Unicode names
      let slug = String(data.slug || data.name || '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .replace(/(^-|-$)/g, '');

      if (!slug) {
        slug = `product-${id.replace('prod-', '')}`;
      }

      // If slug already exists, append unique suffix instead of failing
      if (db.getProductBySlug(slug)) {
        slug = `${slug}-${Math.floor(100 + Math.random() * 900)}`;
      }

      const category = db.getCategoryById(data.categoryId);
      const categoryName = data.categoryName || category?.name || 'Streetwear';

      // Process variants
      const variants: DbProductVariant[] = Array.isArray(data.variants)
        ? data.variants.map((v: any, idx: number) => ({
            variantId: v?.variantId || `v-${id}-${idx}`,
            productId: id,
            size: v?.size || 'M',
            color: v?.color || 'Standard',
            colorHex: v?.colorHex || '#111827',
            sku: v?.sku || `${data.sku || 'RCK'}-${v?.size || 'M'}-${idx}`,
            priceOverride: v?.priceOverride,
            stock: Math.max(0, parseInt(v?.stock, 10) || 0),
            reservedQuantity: 0,
            active: v?.active !== false,
          }))
        : [];

      const totalStock =
        variants.length > 0
          ? variants.reduce((acc, v) => acc + v.stock, 0)
          : Math.max(0, parseInt(data.totalStock, 10) || 0);

      const newProduct: DbProduct = normalizeProduct({
        id,
        name: String(data.name).trim(),
        nameBn: data.nameBn?.trim(),
        slug,
        shortDescription: data.shortDescription,
        description: data.description || '',
        descriptionBn: data.descriptionBn,
        categoryId: data.categoryId,
        categoryName,
        brand: data.brand || "ROCK'S",
        sku: data.sku || `RCK-${Math.floor(1000 + Math.random() * 9000)}`,
        basePrice: data.basePrice,
        compareAtPrice: data.compareAtPrice,
        costPrice: data.costPrice,
        currency: 'BDT',
        images: Array.isArray(data.images) ? data.images : [],
        colorImages: data.colorImages && typeof data.colorImages === 'object' ? data.colorImages : {},
        thumbnail: data.thumbnail || (Array.isArray(data.images) ? data.images[0]?.url || '' : ''),
        availableSizes: Array.isArray(data.availableSizes)
          ? data.availableSizes
          : Array.isArray(data.sizes)
          ? data.sizes
          : [],
        availableColors: Array.isArray(data.availableColors)
          ? data.availableColors
          : Array.isArray(data.colors)
          ? data.colors
          : [],
        variants,
        totalStock,
        lowStockThreshold: data.lowStockThreshold || 5,
        tags: Array.isArray(data.tags) ? data.tags : [],
        featured: !!data.featured,
        bestseller: !!data.bestseller,
        newArrival: data.newArrival !== false,
        status: data.status || 'active',
        advanceAmount:
          typeof data.advanceAmount === 'number'
            ? Math.max(0, data.advanceAmount)
            : data.advanceAmount !== undefined
            ? Math.max(0, Number(data.advanceAmount) || 0)
            : 0,
        fabric: data.fabric,
        gsm: data.gsm ? parseInt(data.gsm, 10) : undefined,
        fitType: data.fitType || 'Drop Shoulder',
        seoTitle: data.seoTitle,
        seoDescription: data.seoDescription,
        createdAt: now,
        updatedAt: now,
        createdBy: req.admin?.name,
      });

      const saved = db.createProduct(newProduct);

      // Audit log
      db.addAuditLog({
        id: `audit-${Date.now()}`,
        actorId: req.admin!.id,
        actorName: req.admin!.name,
        actorRole: req.admin!.role,
        action: 'product_create',
        targetType: 'product',
        targetId: saved.id,
        details: { name: saved.name, sku: saved.sku, price: saved.basePrice },
        timestamp: now,
      });

      return res.status(201).json({ success: true, product: saved });
    } catch (err: any) {
      console.error('[ROCKS SHOP] Admin POST /api/products/admin/create error:', err);
      return res.status(500).json({
        success: false,
        error: err?.message || 'Failed to create product.',
      });
    }
  }
);

/**
 * PUT /api/products/admin/:id
 * Updates an existing product
 */
productRouter.put(
  '/admin/:id',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'product_manager']),
  (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      const existing = db.getProductById(id);
      if (!existing) {
        return res.status(404).json({ success: false, error: 'Product not found.' });
      }

      const updates = req.body || {};
      if (updates.basePrice !== undefined && updates.basePrice < 0) {
        return res.status(400).json({ success: false, error: 'Price cannot be negative.' });
      }
      if (productHasBase64Images(updates)) {
        return res.status(400).json({
          success: false,
          error:
            'Base64 (data:) images are not allowed in new saves. Please replace any legacy base64 image with a short image URL before saving.',
        });
      }

      const sanitizedUpdates = { ...updates };
      if (sanitizedUpdates.advanceAmount !== undefined) {
        sanitizedUpdates.advanceAmount = Math.max(0, Number(sanitizedUpdates.advanceAmount) || 0);
      }

      const updated = db.updateProduct(id, {
        ...sanitizedUpdates,
        updatedBy: req.admin?.name,
      });

      db.addAuditLog({
        id: `audit-${Date.now()}`,
        actorId: req.admin!.id,
        actorName: req.admin!.name,
        actorRole: req.admin!.role,
        action: 'product_update',
        targetType: 'product',
        targetId: id,
        details: { name: updated?.name, updates: Object.keys(updates) },
        timestamp: new Date().toISOString(),
      });

      return res.json({ success: true, product: updated });
    } catch (err: any) {
      console.error('[ROCKS SHOP] Admin PUT /api/products/admin/:id error:', err);
      return res.status(500).json({
        success: false,
        error: err?.message || 'Failed to update product.',
      });
    }
  }
);

/**
 * DELETE /api/products/admin/:id
 * Deletes or archives a product
 */
productRouter.delete(
  '/admin/:id',
  requireAdminAuth,
  requireRole(['super_admin', 'admin']),
  (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      const existing = db.getProductById(id);
      if (!existing) {
        return res.status(404).json({ success: false, error: 'Product not found.' });
      }

      db.deleteProduct(id);

      db.addAuditLog({
        id: `audit-${Date.now()}`,
        actorId: req.admin!.id,
        actorName: req.admin!.name,
        actorRole: req.admin!.role,
        action: 'product_delete',
        targetType: 'product',
        targetId: id,
        details: { name: existing.name, sku: existing.sku },
        timestamp: new Date().toISOString(),
      });

      return res.json({ success: true, message: 'Product deleted successfully.' });
    } catch (err: any) {
      console.error('[ROCKS SHOP] Admin DELETE /api/products/admin/:id error:', err);
      return res.status(500).json({
        success: false,
        error: err?.message || 'Failed to delete product.',
      });
    }
  }
);

/**
 * POST /api/products/admin/ai-analyze
 * Analyzes product image or Google Drive link using Gemini AI
 */
productRouter.post(
  '/admin/ai-analyze',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'product_manager']),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { imageUrl, imageBase64, mimeType, notes } = req.body || {};
      if (!imageUrl && !imageBase64) {
        return res.status(400).json({
          success: false,
          error: 'Please provide either an image URL / Google Drive link or upload an image file.',
        });
      }

      const analysis = await AiProductService.analyzeProductImage({
        imageUrl,
        imageBase64,
        mimeType,
        notes,
      });

      return res.json({
        success: true,
        analysis,
      });
    } catch (err: any) {
      console.error('AI Product analysis error:', err);
      return res.status(500).json({
        success: false,
        error: err.message || 'Failed to analyze product with AI.',
      });
    }
  }
);

/**
 * GET /api/products/:slugOrId
 * Public single product view: strips internal costPrice
 * Resilient lookup supporting slug, ID, or SKU with URL decode handling
 */
productRouter.get('/:slugOrId', (req: Request, res: Response) => {
  try {
    const { slugOrId } = req.params;
    if (!slugOrId || slugOrId === 'admin') {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }

    const product = db.findProduct(slugOrId);

    if (!product) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }

    const status = (product.status || 'active').toLowerCase();
    if (status === 'archived' || status === 'deleted') {
      return res.status(404).json({ success: false, error: 'Product is currently inactive or archived.' });
    }

    const { costPrice, ...sanitized } = product;
    return res.json({ success: true, product: sanitized });
  } catch (err: any) {
    console.error('[ROCKS SHOP] Public GET /api/products/:slugOrId error:', err);
    return res.status(500).json({
      success: false,
      error: err?.message || 'Failed to load product.',
    });
  }
});

