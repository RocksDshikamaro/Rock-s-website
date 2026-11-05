/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

// Server routes
import { authRouter } from './src/server/routes/authRoutes';
import { productRouter } from './src/server/routes/productRoutes';
import { categoryRouter } from './src/server/routes/categoryRoutes';
import { inventoryRouter } from './src/server/routes/inventoryRoutes';
import { orderRouter } from './src/server/routes/orderRoutes';
import { customerRouter } from './src/server/routes/customerRoutes';
import { couponRouter } from './src/server/routes/couponRoutes';
import { mediaRouter } from './src/server/routes/mediaRoutes';
import { settingsRouter } from './src/server/routes/settingsRoutes';
import { metricsRouter, auditRouter } from './src/server/routes/metricsRoutes';
import { paymentRouter } from './src/server/routes/paymentRoutes';
import { sheetImportRouter } from './src/server/routes/sheetImportRoutes';
import { reviewRouter } from './src/server/routes/reviewRoutes';
import { db } from './src/server/db/database';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  // Load products, categories, coupons, orders, admins, and settings from Firestore FIRST before serving requests
  try {
    await db.hydrateFromFirestore();
  } catch (err) {
    console.error('[ROCKS SHOP] Non-fatal error during Firestore startup hydration:', err);
  }

  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  const HOST = '0.0.0.0';

  // Body parsers
  app.use(express.json({ limit: '15mb' }));
  app.use(express.urlencoded({ extended: true, limit: '15mb' }));

  // Ensure uploads directory exists
  const uploadsDir = path.resolve(process.cwd(), 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  // Serve uploaded files statically
  app.use('/uploads', express.static(uploadsDir));

  // Mount API Endpoints
  app.use('/api/admin', authRouter);
  app.use('/api/products', productRouter);
  app.use('/api/categories', categoryRouter);
  app.use('/api/inventory', inventoryRouter);
  app.use('/api/orders', orderRouter);
  app.use('/api/customers', customerRouter);
  app.use('/api/coupons', couponRouter);
  app.use('/api/media', mediaRouter);
  app.use('/api/settings', settingsRouter);
  app.get('/api/homepage', (req, res) => res.json({ success: true, homepage: db.getResolvedHomepageData() }));
  app.use('/api/metrics', metricsRouter);
  app.use('/api/audit-logs', auditRouter);
  app.use('/api/payments', paymentRouter);
  app.use('/api/admin/sheets', sheetImportRouter);
  app.use('/api/reviews', reviewRouter);

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      brand: 'ROCKS SHOP',
      environment: process.env.NODE_ENV || 'development',
      time: new Date().toISOString(),
    });
  });

  // Mount Vite development middlewares or production static assets
  const distDir = path.resolve(__dirname, 'dist');
  if (process.env.NODE_ENV === 'production' && fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, HOST, () => {
    console.log(`[ROCKS SHOP] Server running on http://${HOST}:${PORT} (${process.env.NODE_ENV || 'development'})`);
  });
}

startServer().catch((err) => {
  console.error('[ROCKS SHOP] Failed to start server:', err);
  process.exit(1);
});
