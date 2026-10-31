/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router, Response } from 'express';
import https from 'https';
import http from 'http';
import { db } from '../db/database';
import { DbMediaItem } from '../db/types';
import { requireAdminAuth, requireRole, AuthenticatedRequest } from '../middleware/auth';
import { upload, generateStorageFilename } from '../middleware/upload';
import { FirestoreSyncService } from '../services/firestoreSyncService';

export const mediaRouter = Router();

/**
 * GET /api/media
 */
mediaRouter.get(
  '/',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'product_manager', 'viewer']),
  (req: AuthenticatedRequest, res: Response) => {
    const media = db.getMedia();
    return res.json({ success: true, media });
  }
);

/**
 * POST /api/media/upload
 * Uploads a single product image directly to Firebase Storage
 */
mediaRouter.post(
  '/upload',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'product_manager']),
  upload.single('file'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.file || !req.file.buffer) {
        return res.status(400).json({ success: false, error: 'No file uploaded or file type rejected.' });
      }

      const filename = generateStorageFilename(req.file.originalname);
      const { url } = await FirestoreSyncService.uploadImageToStorage(
        req.file.buffer,
        filename,
        req.file.mimetype
      );

      const mediaItem: DbMediaItem = {
        id: `media-${Date.now()}`,
        filename,
        originalName: req.file.originalname,
        url,
        mimeType: req.file.mimetype,
        sizeBytes: req.file.size,
        source: 'upload',
        createdAt: new Date().toISOString(),
        usedInProductsCount: 0,
      };

      const saved = db.addMedia(mediaItem);

      db.addAuditLog({
        id: `audit-${Date.now()}`,
        actorId: req.admin!.id,
        actorName: req.admin!.name,
        actorRole: req.admin!.role,
        action: 'media_upload',
        targetType: 'media',
        targetId: saved.id,
        details: { filename: saved.filename, sizeBytes: saved.sizeBytes, storage: 'firebase_storage' },
        timestamp: new Date().toISOString(),
      });

      return res.status(201).json({ success: true, media: saved });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        error: err?.message || 'Failed to upload image to Firebase Storage.',
      });
    }
  }
);

/**
 * POST /api/media/upload-multiple
 * Uploads multiple product images directly to Firebase Storage
 */
mediaRouter.post(
  '/upload-multiple',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'product_manager']),
  upload.array('files', 10),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const files = req.files as Express.Multer.File[];
      if (!files || files.length === 0) {
        return res.status(400).json({ success: false, error: 'No files uploaded or file types rejected.' });
      }

      const savedItems: DbMediaItem[] = [];
      for (const f of files) {
        const filename = generateStorageFilename(f.originalname);
        const { url } = await FirestoreSyncService.uploadImageToStorage(f.buffer, filename, f.mimetype);

        const mediaItem: DbMediaItem = {
          id: `media-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
          filename,
          originalName: f.originalname,
          url,
          mimeType: f.mimetype,
          sizeBytes: f.size,
          source: 'upload',
          createdAt: new Date().toISOString(),
          usedInProductsCount: 0,
        };
        const saved = db.addMedia(mediaItem);
        savedItems.push(saved);
      }

      db.addAuditLog({
        id: `audit-${Date.now()}`,
        actorId: req.admin!.id,
        actorName: req.admin!.name,
        actorRole: req.admin!.role,
        action: 'media_upload_bulk',
        targetType: 'media',
        targetId: `bulk-${files.length}`,
        details: { count: files.length, storage: 'firebase_storage' },
        timestamp: new Date().toISOString(),
      });

      return res.status(201).json({ success: true, media: savedItems });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        error: err?.message || 'Failed to upload images to Firebase Storage.',
      });
    }
  }
);

/**
 * POST /api/media/drive-import
 * Downloads image buffer from Google Drive and uploads it to Firebase Storage
 */
mediaRouter.post(
  '/drive-import',
  requireAdminAuth,
  requireRole(['super_admin', 'admin', 'product_manager']),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { driveUrl, fileName } = req.body;

      if (!driveUrl || !driveUrl.trim()) {
        return res.status(400).json({ success: false, error: 'Google Drive URL or File ID is required.' });
      }

      let fileId = driveUrl.trim();
      const match = driveUrl.match(/\/d\/([a-zA-Z0-9_-]+)/);
      if (match) {
        fileId = match[1];
      }

      const downloadUrl = `https://drive.google.com/uc?id=${fileId}&export=download`;
      const cleanFileName = `drive_${fileId.slice(0, 10)}_${Date.now()}.jpg`;

      const buffer = await new Promise<Buffer>((resolve, reject) => {
        const client = downloadUrl.startsWith('https') ? https : http;
        const request = (url: string) => {
          client
            .get(url, (response) => {
              if (
                response.statusCode &&
                response.statusCode >= 300 &&
                response.statusCode < 400 &&
                response.headers.location
              ) {
                request(response.headers.location);
                return;
              }

              if (response.statusCode !== 200) {
                reject(new Error(`Google Drive returned status ${response.statusCode}`));
                return;
              }

              const chunks: Buffer[] = [];
              response.on('data', (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
              response.on('end', () => resolve(Buffer.concat(chunks)));
            })
            .on('error', reject);
        };

        request(downloadUrl);
      });

      const { url } = await FirestoreSyncService.uploadImageToStorage(buffer, cleanFileName, 'image/jpeg');

      const mediaItem: DbMediaItem = {
        id: `media-drive-${Date.now()}`,
        filename: cleanFileName,
        originalName: fileName || `Google Drive Import (${fileId.slice(0, 8)})`,
        url,
        mimeType: 'image/jpeg',
        sizeBytes: buffer.length,
        source: 'google_drive',
        driveFileId: fileId,
        createdAt: new Date().toISOString(),
        usedInProductsCount: 0,
      };

      const saved = db.addMedia(mediaItem);

      db.addAuditLog({
        id: `audit-${Date.now()}`,
        actorId: req.admin!.id,
        actorName: req.admin!.name,
        actorRole: req.admin!.role,
        action: 'media_drive_import',
        targetType: 'media',
        targetId: saved.id,
        details: { fileId, filename: saved.filename, size: buffer.length, storage: 'firebase_storage' },
        timestamp: new Date().toISOString(),
      });

      return res.status(201).json({
        success: true,
        media: saved,
        message: 'Successfully imported from Google Drive into Firebase Cloud Storage.',
      });
    } catch (err: any) {
      return res.status(400).json({
        success: false,
        error: `Google Drive import failed: ${err.message || 'File not found or permission denied'}. Ensure file sharing is set to 'Anyone with the link'.`,
      });
    }
  }
);

/**
 * DELETE /api/media/:id
 * Deletes media record and removes the object from Firebase Storage
 */
mediaRouter.delete(
  '/:id',
  requireAdminAuth,
  requireRole(['super_admin', 'admin']),
  (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const result = db.deleteMedia(id);
    if (!result.success) {
      return res.status(400).json({ success: false, error: result.error });
    }
    return res.json({ success: true, message: 'Media removed.' });
  }
);
