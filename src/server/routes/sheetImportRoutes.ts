/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router, Response } from 'express';
import { db } from '../db/database';
import { requireAdminAuth, requireRole, AuthenticatedRequest } from '../middleware/auth';
import { SheetImportService } from '../services/sheetImportService';

export const sheetImportRouter = Router();

// Protect all sheet import routes for admins
sheetImportRouter.use(requireAdminAuth);
sheetImportRouter.use(requireRole(['super_admin', 'admin', 'product_manager']));

/**
 * POST /api/admin/sheets/fetch
 * Fetches Google Sheet by URL or parses raw CSV, auto-organizes products, and runs validation.
 */
sheetImportRouter.post('/fetch', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { spreadsheetUrl, gid, csvText } = req.body;

    if (!spreadsheetUrl && !csvText) {
      return res.status(400).json({
        success: false,
        message: 'Please provide either a Google Sheet URL or raw CSV data.',
      });
    }

    const result = await SheetImportService.fetchAndAnalyzeSheet({
      spreadsheetUrl,
      gid,
      csvText,
    });

    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: result.error || 'Failed to fetch and parse Google Sheet.',
      });
    }

    return res.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: error.message || 'Internal server error while fetching Google Sheet.',
    });
  }
});

/**
 * POST /api/admin/sheets/import
 * Imports analyzed rows into product database according to policy.
 */
sheetImportRouter.post('/import', (req: AuthenticatedRequest, res: Response) => {
  try {
    const { rows, importPolicy = 'update_existing', defaultStatus = 'active', spreadsheetUrl } = req.body;

    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No rows provided to import.',
      });
    }

    const adminName = req.admin ? `${req.admin.name} (${req.admin.role})` : 'Admin User';

    const importResult = SheetImportService.executeImport({
      rows,
      importPolicy,
      defaultStatus,
      adminName,
      spreadsheetUrl,
    });

    return res.json({
      success: true,
      message: `Import complete. ${importResult.importedCount} new created, ${importResult.updatedCount} updated, ${importResult.skippedCount} skipped.`,
      result: importResult,
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to execute import.',
    });
  }
});

/**
 * GET /api/admin/sheets/history
 * Retrieves import history logs
 */
sheetImportRouter.get('/history', (req: AuthenticatedRequest, res: Response) => {
  try {
    const history = db.getSheetImports();
    return res.json({
      success: true,
      history,
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to get import history.',
    });
  }
});

/**
 * GET /api/admin/sheets/template
 * Downloads sample CSV template
 */
sheetImportRouter.get('/template', (req: AuthenticatedRequest, res: Response) => {
  try {
    const template = SheetImportService.getSampleCsvTemplate();
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="rocks_shop_product_import_template.csv"');
    return res.send(template);
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: 'Failed to generate CSV template.',
    });
  }
});

/**
 * GET /api/admin/sheets/settings
 * Retrieves Google Sheets sync settings
 */
sheetImportRouter.get('/settings', (req: AuthenticatedRequest, res: Response) => {
  try {
    const settings = db.getSettings();
    return res.json({
      success: true,
      settings: (settings as any).googleSheetsSync || {
        enabled: false,
        spreadsheetUrl: '',
        frequencyHours: 24,
        importPolicy: 'update_existing',
        defaultStatus: 'active',
        lastSyncAt: null,
      },
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch settings.',
    });
  }
});

/**
 * POST /api/admin/sheets/settings
 * Saves Google Sheets sync settings
 */
sheetImportRouter.post('/settings', (req: AuthenticatedRequest, res: Response) => {
  try {
    const { enabled, spreadsheetUrl, frequencyHours, importPolicy, defaultStatus } = req.body;
    const settings = db.getSettings();

    const updatedSync = {
      enabled: Boolean(enabled),
      spreadsheetUrl: String(spreadsheetUrl || ''),
      frequencyHours: Number(frequencyHours) || 24,
      importPolicy: importPolicy || 'update_existing',
      defaultStatus: defaultStatus || 'active',
      lastSyncAt: (settings as any).googleSheetsSync?.lastSyncAt || null,
    };

    db.updateSettings(
      {
        ...settings,
        googleSheetsSync: updatedSync,
      } as any,
      req.admin ? req.admin.name : 'Admin'
    );

    return res.json({
      success: true,
      message: 'Google Sheets sync settings updated successfully.',
      settings: updatedSync,
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: 'Failed to update sync settings.',
    });
  }
});
