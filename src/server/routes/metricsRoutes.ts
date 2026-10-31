/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router, Response } from 'express';
import { db } from '../db/database';
import { requireAdminAuth, requireRole, AuthenticatedRequest } from '../middleware/auth';

export const metricsRouter = Router();
export const auditRouter = Router();

/**
 * GET /api/admin/metrics
 * Returns real database-derived dashboard metrics
 */
metricsRouter.get(
  '/',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'product_manager', 'order_manager', 'viewer']),
  (req: AuthenticatedRequest, res: Response) => {
    const metrics = db.getMetrics();
    return res.json({ success: true, metrics });
  }
);

/**
 * GET /api/admin/audit-logs
 */
auditRouter.get(
  '/',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'viewer']),
  (req: AuthenticatedRequest, res: Response) => {
    const { limit } = req.query;
    const logs = db.getAuditLogs(limit ? parseInt(limit as string, 10) : 100);
    return res.json({ success: true, logs });
  }
);
