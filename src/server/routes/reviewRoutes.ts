/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router, Request, Response } from 'express';
import { db } from '../db/database';
import { requireAdminAuth, requireRole, AuthenticatedRequest } from '../middleware/auth';
import { NotificationService } from '../services/notificationService';
import { ReviewStatus } from '../db/types';

export const reviewRouter = Router();

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const RATE_LIMIT_MAX_REQUESTS = 3; // Max 3 reviews per 15 minutes per IP

const reviewRateLimitStore = new Map<string, number[]>();

export function resetReviewRateLimiter(): void {
  reviewRateLimitStore.clear();
}

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded.length > 0) {
    return String(forwarded[0]).trim();
  }
  return req.ip || req.socket?.remoteAddress || '127.0.0.1';
}

function checkReviewRateLimit(ip: string): { allowed: boolean; retryAfterSeconds?: number } {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;
  const existing = (reviewRateLimitStore.get(ip) || []).filter((ts) => ts > windowStart);

  if (existing.length >= RATE_LIMIT_MAX_REQUESTS) {
    const oldest = existing[0] || now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000));
    reviewRateLimitStore.set(ip, existing);
    return { allowed: false, retryAfterSeconds };
  }

  existing.push(now);
  reviewRateLimitStore.set(ip, existing);
  return { allowed: true };
}

/**
 * Strips HTML tags, script blocks, event handlers, and control characters so
 * no HTML or script can ever execute (XSS safe).
 */
export function sanitizeUserReviewText(raw: unknown): string {
  if (raw === null || raw === undefined) return '';
  return String(raw)
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/javascript:/gi, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim();
}

function containsBase64Payload(text: string): boolean {
  return /data:\s*[a-z0-9/+.-]+\s*;\s*base64\s*,/i.test(text);
}

/**
 * PUBLIC: GET /api/reviews/product/:productId
 * Returns ONLY published reviews (newest first) and server-computed averageRating & reviewCount.
 * Never returns pending/hidden reviews or phone/order numbers.
 */
export function handleGetPublishedReviews(req: Request, res: Response) {
  try {
    const productId = String(req.params.productId || req.query.productId || '').trim();
    if (!productId) {
      return res.status(400).json({
        success: false,
        error: 'Product ID is required',
      });
    }

    const result = db.getPublishedReviewsForProduct(productId);
    return res.json({
      success: true,
      productId: result.productId,
      averageRating: result.averageRating,
      reviewCount: result.reviewCount,
      reviews: result.reviews,
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: err?.message || 'Failed to load product reviews',
    });
  }
}

/**
 * PUBLIC: POST /api/reviews
 * Validates input server-side, rate-limits per IP, rejects duplicates & base64,
 * saves review as 'pending' (default) or 'published' based on store setting,
 * and sends async Telegram notification.
 */
export function handleCreateReview(req: Request, res: Response) {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const rawProductId = String(req.params.productId || body.productId || '').trim();

    if (!rawProductId) {
      return res.status(400).json({
        success: false,
        error: 'Product ID is required.',
      });
    }

    const product = db.findProduct(rawProductId);
    if (!product) {
      return res.status(404).json({
        success: false,
        error: 'Product not found.',
      });
    }

    // Validate integer star rating 1-5
    const rawRating = body.rating;
    const ratingNum = typeof rawRating === 'number' ? rawRating : Number(rawRating);
    if (
      rawRating === undefined ||
      rawRating === null ||
      rawRating === '' ||
      !Number.isInteger(ratingNum) ||
      ratingNum < 1 ||
      ratingNum > 5
    ) {
      return res.status(400).json({
        success: false,
        error: 'Please select a valid star rating between 1 and 5. / অনুগ্রহ করে ১ থেকে ৫ স্টারের মধ্যে রেটিং দিন।',
      });
    }

    // Validate and sanitize name (2-80 chars)
    const rawName = String(body.name ?? '');
    if (containsBase64Payload(rawName)) {
      return res.status(400).json({
        success: false,
        error: 'Base64 data is not allowed in review fields.',
      });
    }
    const cleanName = sanitizeUserReviewText(rawName);
    if (cleanName.length < 2 || cleanName.length > 80) {
      return res.status(400).json({
        success: false,
        error: 'Name is required (2 to 80 characters). / আপনার নাম লিখুন (২ থেকে ৮০ অক্ষরের মধ্যে)।',
      });
    }

    // Validate and sanitize comment (10-1000 chars)
    const rawComment = String(body.comment ?? '');
    if (containsBase64Payload(rawComment)) {
      return res.status(400).json({
        success: false,
        error: 'Base64 data or embedded images are not allowed in reviews.',
      });
    }
    const cleanComment = sanitizeUserReviewText(rawComment);
    if (cleanComment.length < 10 || cleanComment.length > 1000) {
      return res.status(400).json({
        success: false,
        error: 'Review comment must be between 10 and 1000 characters. / রিভিউ কমেন্ট ১০ থেকে ১০০০ অক্ষরের মধ্যে হতে হবে।',
      });
    }

    // Optional private phone or order number (never exposed publicly)
    const rawPhoneOrOrder = String(
      body.phoneOrOrderNumber ?? body.phone ?? body.orderNumber ?? ''
    );
    if (containsBase64Payload(rawPhoneOrOrder)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid phone or order number.',
      });
    }
    const cleanPhoneOrOrder = sanitizeUserReviewText(rawPhoneOrOrder).slice(0, 80);

    // Reject exact duplicate (same productId + name + comment)
    if (db.hasDuplicateReview(product.id, cleanName, cleanComment)) {
      return res.status(409).json({
        success: false,
        error: 'You have already submitted this review for this product. / আপনি ইতিমধ্যে এই পণ্যের জন্য একই রিভিউ জমা দিয়েছেন।',
      });
    }

    // Rate limit per IP (3 per 15 minutes)
    const clientIp = getClientIp(req);
    const rateCheck = checkReviewRateLimit(clientIp);
    if (!rateCheck.allowed) {
      return res.status(429).json({
        success: false,
        error:
          'Too many reviews submitted recently. Please wait 15 minutes before submitting another review. / আপনি অল্প সময়ে অনেকগুলো রিভিউ দিয়েছেন। অনুগ্রহ করে ১৫ মিনিট পর আবার চেষ্টা করুন।',
        retryAfterSeconds: rateCheck.retryAfterSeconds,
      });
    }

    const result = db.createReview({
      productId: product.id,
      rating: ratingNum,
      name: cleanName,
      comment: cleanComment,
      phoneOrOrderNumber: cleanPhoneOrOrder || undefined,
    });

    if (!result.success || !result.review) {
      return res.status(400).json({
        success: false,
        error: result.error || 'Could not save review.',
      });
    }

    const savedReview = result.review;

    // Send Telegram notification asynchronously (never blocks or fails the review submission)
    NotificationService.sendTelegramReviewSubmitted(savedReview, product.name).catch(() => {});

    const isPending = savedReview.status === 'pending';

    return res.status(201).json({
      success: true,
      status: savedReview.status,
      pendingApproval: isPending,
      message: isPending
        ? 'Thank you! Your review will appear after we approve it.'
        : 'Thank you! Your review has been published.',
      messageBn: isPending
        ? 'ধন্যবাদ! আমাদের অনুমোদনের পর আপনার রিভিউটি প্রদর্শিত হবে।'
        : 'ধন্যবাদ! আপনার রিভিউটি প্রকাশিত হয়েছে।',
      review: {
        id: savedReview.id,
        productId: savedReview.productId,
        rating: savedReview.rating,
        name: savedReview.name,
        comment: savedReview.comment,
        status: savedReview.status,
        createdAt: savedReview.createdAt,
      },
      averageRating: result.averageRating ?? 0,
      reviewCount: result.reviewCount ?? 0,
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: err?.message || 'Failed to submit review.',
    });
  }
}

reviewRouter.get('/product/:productId', handleGetPublishedReviews);
reviewRouter.get('/', handleGetPublishedReviews);
reviewRouter.post('/', handleCreateReview);
reviewRouter.post('/product/:productId', handleCreateReview);

// ==================== ADMIN ROUTES (AUTH REQUIRED) ====================

/**
 * GET /api/reviews/admin/pending-count
 * Fast endpoint for the Admin sidebar badge
 */
reviewRouter.get(
  '/admin/pending-count',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'product_manager', 'order_manager', 'viewer']),
  (req: Request, res: Response) => {
    try {
      return res.json({
        success: true,
        pendingCount: db.getPendingReviewsCount(),
        reviewApprovalRequired: db.getReviewApprovalRequired(),
      });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        error: err?.message || 'Failed to fetch pending review count',
      });
    }
  }
);

/**
 * GET /api/reviews/admin/all
 * Lists all reviews (pending, published, hidden) including private phone/orderNumber for Admin
 */
reviewRouter.get(
  '/admin/all',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'product_manager', 'order_manager', 'viewer']),
  (req: Request, res: Response) => {
    try {
      const { status, productId, search } = req.query;
      const data = db.getAdminReviews({
        status: status ? String(status) : undefined,
        productId: productId ? String(productId) : undefined,
        search: search ? String(search) : undefined,
      });

      return res.json({
        success: true,
        ...data,
      });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        error: err?.message || 'Failed to load admin reviews',
      });
    }
  }
);

/**
 * POST /api/reviews/admin/create
 * Allows an administrator to create a review directly from the Admin Panel,
 * choosing product, rating, reviewer name, comment, optional date, optional phone/order,
 * and status ('published' or 'pending').
 */
reviewRouter.post(
  '/admin/create',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'product_manager']),
  (req: AuthenticatedRequest, res: Response) => {
    try {
      const body = req.body || {};
      const rawProductId = String(body.productId || '').trim();
      if (!rawProductId) {
        return res.status(400).json({ success: false, error: 'Product is required.' });
      }

      const product = db.findProduct(rawProductId);
      if (!product) {
        return res.status(404).json({ success: false, error: 'Selected product not found.' });
      }

      const rawRating = Number(body.rating);
      if (!Number.isInteger(rawRating) || rawRating < 1 || rawRating > 5) {
        return res.status(400).json({ success: false, error: 'Rating must be an integer between 1 and 5.' });
      }

      const name = sanitizeUserReviewText(body.name || '');
      if (name.length < 2 || name.length > 80) {
        return res.status(400).json({ success: false, error: 'Reviewer name must be between 2 and 80 characters.' });
      }

      const comment = sanitizeUserReviewText(body.comment || '');
      if (comment.length < 5 || comment.length > 1000) {
        return res.status(400).json({ success: false, error: 'Review comment must be between 5 and 1000 characters.' });
      }

      const phoneOrOrderNumber = body.phoneOrOrderNumber
        ? sanitizeUserReviewText(body.phoneOrOrderNumber).slice(0, 80)
        : undefined;

      const rawStatus = String(body.status || 'published').toLowerCase().trim();
      const status: ReviewStatus = rawStatus === 'pending' || rawStatus === 'hidden' ? rawStatus : 'published';

      const actorName = req.admin?.name || req.admin?.email || 'Admin';

      const result = db.createReview({
        productId: product.id,
        rating: rawRating,
        name,
        comment,
        phoneOrOrderNumber,
        status,
        createdAt: body.createdAt,
        createdByAdmin: true,
        adminActorName: actorName,
      });

      if (!result.success || !result.review) {
        return res.status(400).json({ success: false, error: result.error || 'Failed to create review.' });
      }

      return res.status(201).json({
        success: true,
        review: result.review,
        averageRating: result.averageRating ?? 0,
        reviewCount: result.reviewCount ?? 0,
        productStats: {
          averageRating: result.averageRating ?? 0,
          reviewCount: result.reviewCount ?? 0,
        },
      });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        error: err?.message || 'Failed to create review as admin.',
      });
    }
  }
);

/**
 * PATCH /api/reviews/admin/approval-setting
 * Updates the "Review approval" setting (ON by default = new reviews pending; OFF = published immediately)
 */
reviewRouter.patch(
  '/admin/approval-setting',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'product_manager']),
  (req: AuthenticatedRequest, res: Response) => {
    try {
      const { reviewApprovalRequired } = req.body || {};
      if (typeof reviewApprovalRequired !== 'boolean') {
        return res.status(400).json({
          success: false,
          error: 'reviewApprovalRequired must be a boolean (true or false).',
        });
      }

      const actorName = req.admin?.name || req.admin?.email || 'Admin';
      const updatedSettings = db.setReviewApprovalRequired(reviewApprovalRequired, actorName);

      db.addAuditLog({
        id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
        actorId: req.admin!.id,
        actorName,
        actorRole: req.admin!.role,
        action: 'update_review_approval_setting',
        targetType: 'settings',
        targetId: 'store_settings',
        details: { reviewApprovalRequired: updatedSettings.reviewApprovalRequired },
        timestamp: new Date().toISOString(),
      });

      return res.json({
        success: true,
        reviewApprovalRequired: Boolean(updatedSettings.reviewApprovalRequired),
        settings: updatedSettings,
      });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        error: err?.message || 'Failed to update review approval setting',
      });
    }
  }
);

/**
 * PATCH /api/reviews/admin/:id/status
 * Approve ('published'), Hide ('hidden'), or mark Pending ('pending').
 * Immediately recalculates product average rating & reviewCount and syncs to Firestore.
 */
reviewRouter.patch(
  '/admin/:id/status',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'product_manager']),
  (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = String(req.params.id || '').trim();
      const rawStatus = String(req.body?.status || '').toLowerCase().trim();

      if (rawStatus !== 'pending' && rawStatus !== 'published' && rawStatus !== 'hidden') {
        return res.status(400).json({
          success: false,
          error: 'Invalid status. Must be "pending", "published", or "hidden".',
        });
      }

      const actorName = req.admin?.name || req.admin?.email || 'Admin';
      const updated = db.updateReviewStatus(id, rawStatus as ReviewStatus, actorName);
      if (!updated) {
        return res.status(404).json({
          success: false,
          error: 'Review not found.',
        });
      }

      return res.json({
        success: true,
        review: updated.review,
        averageRating: updated.averageRating,
        reviewCount: updated.reviewCount,
        productStats: {
          averageRating: updated.averageRating,
          reviewCount: updated.reviewCount,
        },
      });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        error: err?.message || 'Failed to update review status',
      });
    }
  }
);

/**
 * DELETE /api/reviews/admin/:id
 * Deletes a review and immediately recalculates product average rating & reviewCount.
 */
reviewRouter.delete(
  '/admin/:id',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'product_manager']),
  (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = String(req.params.id || '').trim();
      const actorName = req.admin?.name || req.admin?.email || 'Admin';
      const result = db.deleteReview(id, actorName);

      if (!result.deleted) {
        return res.status(404).json({
          success: false,
          error: 'Review not found.',
        });
      }

      const averageRating = result.averageRating ?? 0;
      const reviewCount = result.reviewCount ?? 0;

      return res.json({
        success: true,
        deleted: true,
        productId: result.productId,
        averageRating,
        reviewCount,
        productStats: {
          averageRating,
          reviewCount,
        },
      });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        error: err?.message || 'Failed to delete review',
      });
    }
  }
);
