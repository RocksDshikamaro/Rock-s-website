/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import crypto from 'crypto';
import { initializeApp, getApps, getApp, cert, App } from 'firebase-admin/app';
import { getFirestore, Firestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import firebaseConfig from '../../../firebase-applet-config.json';
import {
  AdminUser,
  DbAuditLog,
  DbCategory,
  DbCoupon,
  DbCustomer,
  DbMediaItem,
  DbOrder,
  DbProduct,
  DbReview,
  DbStoreSettings,
} from '../db/types';
import {
  normalizeColorImagesMap,
  normalizeExistingImageUrl,
  productHasBase64Images,
  resolveMostCommonHexForColor,
} from '../../utils/colorUtils';

let adminDb: Firestore | null = null;
let syncAvailable = true;

/**
 * Returns true whenever code is running inside the Node test runner or with NODE_ENV=test / ROCKS_TEST_MODE=true.
 * When true, all cloud Firestore and Firebase Storage operations are strictly disabled so tests
 * use only in-memory data and NEVER read from or write to any real cloud database.
 */
export function isTestEnvironment(): boolean {
  return (
    process.env.NODE_ENV === 'test' ||
    process.env.ROCKS_TEST_MODE === 'true' ||
    Boolean(process.env.NODE_TEST_CONTEXT) ||
    process.execArgv.some((arg) => arg === '--test' || arg.startsWith('--test-')) ||
    process.argv.some(
      (arg) => arg === '--test' || arg.endsWith('.test.ts') || arg.endsWith('.test.js')
    )
  );
}

function parseServiceAccountFromEnv(raw: string): Record<string, any> {
  const trimmed = raw.trim();
  let jsonStr = trimmed;

  // Support both raw JSON string and base64-encoded JSON string
  if (!trimmed.startsWith('{')) {
    jsonStr = Buffer.from(trimmed, 'base64').toString('utf-8');
  }

  const parsed = JSON.parse(jsonStr);
  if (typeof parsed.private_key === 'string') {
    parsed.private_key = parsed.private_key.replace(/\\n/g, '\n');
  }
  return parsed;
}

function getAdminApp(): App | null {
  if (isTestEnvironment()) {
    return null;
  }
  try {
    const projectId = process.env.FIREBASE_PROJECT_ID || firebaseConfig.projectId;
    const storageBucket = process.env.FIREBASE_STORAGE_BUCKET || firebaseConfig.storageBucket;

    if (getApps().length === 0) {
      if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
        const serviceAccount = parseServiceAccountFromEnv(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
        return initializeApp({
          credential: cert(serviceAccount),
          projectId: serviceAccount.project_id || projectId,
          storageBucket,
        });
      } else {
        return initializeApp({
          projectId,
          storageBucket,
        });
      }
    }
    return getApp();
  } catch {
    return null;
  }
}

function getAdminFirestore(): Firestore | null {
  if (isTestEnvironment()) return null;
  if (!syncAvailable) return null;
  if (adminDb) return adminDb;

  try {
    const app = getAdminApp();
    if (!app) {
      syncAvailable = false;
      return null;
    }

    const databaseId = process.env.FIRESTORE_DATABASE_ID || firebaseConfig.firestoreDatabaseId;
    adminDb = getFirestore(app, databaseId);
    adminDb.settings({ ignoreUndefinedProperties: true });
    return adminDb;
  } catch (err) {
    syncAvailable = false;
    return null;
  }
}

/**
 * Recursively strips `undefined` values from an object or array
 * so Firestore serialization never fails.
 */
function sanitizeForFirestore<T>(obj: T): T {
  if (obj === null || obj === undefined) {
    return null as unknown as T;
  }
  if (Array.isArray(obj)) {
    return obj.map((item) => sanitizeForFirestore(item)) as unknown as T;
  }
  if (typeof obj === 'object') {
    const cleaned: Record<string, any> = {};
    for (const [key, value] of Object.entries(obj as Record<string, any>)) {
      if (value !== undefined) {
        cleaned[key] = sanitizeForFirestore(value);
      }
    }
    return cleaned as T;
  }
  return obj;
}

function buildProductPayload(product: DbProduct) {
  const variants = Array.isArray(product.variants) ? product.variants : [];
  const activeVariants = variants.filter((v) => v && typeof v === 'object' && v.active !== false);
  const sourceVariants = activeVariants.length > 0 ? activeVariants : variants.filter((v) => v && typeof v === 'object');

  const existingSizes = Array.isArray(product.availableSizes)
    ? product.availableSizes
    : Array.isArray((product as any).sizes)
    ? (product as any).sizes
    : [];

  const existingColors = Array.isArray(product.availableColors)
    ? product.availableColors
    : Array.isArray((product as any).colors)
    ? (product as any).colors
    : [];

  const availableSizes =
    sourceVariants.length > 0
      ? Array.from(new Set(sourceVariants.map((v) => (typeof v.size === 'string' ? v.size.trim() : '')).filter(Boolean)))
      : existingSizes;

  const seenColors = new Set<string>();
  const derivedColors: { name: string; nameBn?: string; hex: string }[] = [];
  if (sourceVariants.length > 0) {
    for (const v of sourceVariants) {
      const colName = typeof v.color === 'string' && v.color.trim() ? v.color.trim() : 'Standard';
      const key = colName.toLowerCase();
      if (!seenColors.has(key)) {
        seenColors.add(key);
        const existingMatch = existingColors.find(
          (ec: any) => typeof ec?.name === 'string' && ec.name.toLowerCase() === key
        );
        const colorHexes = sourceVariants
          .filter((sv) => (sv.color || 'Standard').trim().toLowerCase() === key)
          .map((sv) => sv.colorHex);
        const resolved = resolveMostCommonHexForColor(colName, colorHexes, existingMatch?.hex);
        derivedColors.push({
          name: colName,
          ...(existingMatch?.nameBn ? { nameBn: existingMatch.nameBn } : {}),
          hex: resolved.hex,
        });
      }
    }
  }
  const availableColors = sourceVariants.length > 0 ? derivedColors : existingColors;

  const cleanImages = (Array.isArray(product.images) ? product.images : [])
    .map((img: any) => {
      const rawUrl = typeof img === 'string' ? img : img?.url;
      const cleanUrl = normalizeExistingImageUrl(rawUrl);
      if (!cleanUrl) return null;
      return typeof img === 'string'
        ? { id: `img-${product.id}`, url: cleanUrl, alt: product.name || 'Product' }
        : { ...img, url: cleanUrl };
    })
    .filter(Boolean);

  const colorImages = normalizeColorImagesMap(
    product.colorImages,
    cleanImages,
    availableColors.map((c: any) => c.name),
    true
  );

  const cleanThumbnail =
    normalizeExistingImageUrl(product.thumbnail) || (cleanImages[0] as any)?.url || '';

  const hasBase64 = productHasBase64Images({
    images: cleanImages,
    thumbnail: cleanThumbnail,
    colorImages,
  });

  return sanitizeForFirestore({
    id: product.id,
    sku: product.sku || `RCK-${Date.now()}`,
    name: String(product.name || 'Untitled Product'),
    nameBn: product.nameBn || product.name || '',
    slug: String(product.slug || `prod-${product.id}`),
    basePrice: typeof product.basePrice === 'number' ? product.basePrice : Number(product.basePrice) || 0,
    compareAtPrice: typeof product.compareAtPrice === 'number' ? product.compareAtPrice : null,
    costPrice: typeof product.costPrice === 'number' ? product.costPrice : null,
    advanceAmount: typeof product.advanceAmount === 'number' ? product.advanceAmount : Number(product.advanceAmount) || 0,
    categoryId: product.categoryId || 'cat-drop-shoulder',
    categoryName: product.categoryName || 'Streetwear',
    brand: product.brand || "ROCK'S",
    currency: product.currency || 'BDT',
    shortDescription: product.shortDescription || '',
    description: product.description || '',
    descriptionBn: product.descriptionBn || '',
    images: cleanImages,
    colorImages,
    thumbnail: cleanThumbnail,
    needsImageMigration: hasBase64,
    needsManualHexColors:
      Array.isArray(product.needsManualHexColors) && product.needsManualHexColors.length > 0
        ? product.needsManualHexColors
        : [],
    availableSizes,
    sizes: availableSizes,
    availableColors,
    colors: availableColors,
    variants,
    totalStock:
      sourceVariants.length > 0
        ? sourceVariants.reduce((acc, v) => acc + (Number(v.stock) || 0), 0)
        : typeof product.totalStock === 'number'
        ? product.totalStock
        : Number(product.totalStock) || 0,
    lowStockThreshold: product.lowStockThreshold ?? 5,
    tags: Array.isArray(product.tags) ? product.tags : [],
    status: product.status || 'active',
    featured: Boolean(product.featured),
    bestseller: Boolean(product.bestseller),
    newArrival: Boolean(product.newArrival),
    rating: typeof product.rating === 'number' && !isNaN(product.rating) ? Number(product.rating.toFixed(1)) : 0,
    reviewCount: typeof product.reviewCount === 'number' && !isNaN(product.reviewCount) ? Math.max(0, Math.floor(product.reviewCount)) : 0,
    fabric: product.fabric || '100% Combed Cotton',
    gsm: product.gsm || 240,
    fitType: product.fitType || 'Drop Shoulder',
    seoTitle: product.seoTitle || '',
    seoDescription: product.seoDescription || '',
    createdAt: product.createdAt || new Date().toISOString(),
    updatedAt: product.updatedAt || new Date().toISOString(),
  });
}

function buildCategoryPayload(category: DbCategory) {
  return sanitizeForFirestore({
    id: category.id,
    name: String(category.name || ''),
    nameBn: category.nameBn ?? '',
    slug: String(category.slug || ''),
    description: category.description || '',
    descriptionBn: category.descriptionBn ?? '',
    image: category.image || '',
    displayOrder: typeof category.displayOrder === 'number' ? category.displayOrder : 99,
    active: category.active !== false,
    showOnHomePage: category.showOnHomePage !== false,
    showWhenEmpty: category.showWhenEmpty === true,
    customBadgeText: category.customBadgeText ?? '',
    customBadgeTextBn: category.customBadgeTextBn ?? '',
    createdAt: category.createdAt || new Date().toISOString(),
    updatedAt: category.updatedAt || new Date().toISOString(),
  });
}

function handleSyncError(err: any) {
  const msg = String(err?.message || err || '');
  if (
    msg.includes('Could not load the default credentials') ||
    msg.includes('Unable to detect a Project Id') ||
    msg.includes('PERMISSION_DENIED') ||
    msg.includes('UNAUTHENTICATED')
  ) {
    // Disable noisy retries when running locally without GCP service account credentials
    syncAvailable = false;
  }
}

/**
 * Server-side synchronization, Firebase Storage upload, and startup hydration service
 * using Firebase Admin SDK. All writes/deletes happen exclusively on the Express server.
 */
export class FirestoreSyncService {
  /**
   * Uploads an image buffer directly to Firebase Cloud Storage (`products/<filename>`)
   * and returns its short public download URL (never relies on ephemeral local `uploads/`
   * and NEVER returns base64 data URIs).
   */
  static async uploadImageToStorage(
    buffer: Buffer,
    filename: string,
    mimeType: string
  ): Promise<{ url: string; storagePath: string }> {
    const storagePath = `products/${filename}`;
    const app = getAdminApp();
    const bucketName = process.env.FIREBASE_STORAGE_BUCKET || firebaseConfig.storageBucket;

    if (app && bucketName) {
      try {
        const bucket = getStorage(app).bucket(bucketName);
        const file = bucket.file(storagePath);
        const downloadToken = crypto.randomUUID();

        await file.save(buffer, {
          metadata: {
            contentType: mimeType,
            cacheControl: 'public, max-age=31536000',
            metadata: {
              firebaseStorageDownloadTokens: downloadToken,
            },
          },
          resumable: false,
        });

        const url = `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(
          storagePath
        )}?alt=media&token=${downloadToken}`;

        return { url, storagePath };
      } catch (err) {
        handleSyncError(err);
      }
    }

    throw new Error('Upload unavailable, paste an image URL');
  }

  /**
   * Deletes an uploaded file from Firebase Storage if it exists.
   */
  static async deleteImageFromStorage(filename: string): Promise<void> {
    const app = getAdminApp();
    const bucketName = process.env.FIREBASE_STORAGE_BUCKET || firebaseConfig.storageBucket;
    if (!app || !bucketName || !filename) return;

    try {
      const bucket = getStorage(app).bucket(bucketName);
      const storagePath = filename.startsWith('products/') ? filename : `products/${filename}`;
      await bucket.file(storagePath).delete({ ignoreNotFound: true });
    } catch (err) {
      handleSyncError(err);
    }
  }

  /**
   * Loads products, categories, coupons, orders, media, adminUsers, storeSettings,
   * customers, and auditLogs from Firestore on server startup.
   * Returns `connected: true` if Firestore Admin successfully queried the collections.
   */
  static async loadAllFromFirestore(): Promise<{
    connected: boolean;
    products: DbProduct[];
    categories: DbCategory[];
    coupons: DbCoupon[];
    orders: DbOrder[];
    reviews: DbReview[];
    media: DbMediaItem[];
    adminUsers: AdminUser[];
    storeSettings: DbStoreSettings | null;
    customers: DbCustomer[];
    auditLogs: DbAuditLog[];
  }> {
    const db = getAdminFirestore();
    if (!db) {
      return {
        connected: false,
        products: [],
        categories: [],
        coupons: [],
        orders: [],
        reviews: [],
        media: [],
        adminUsers: [],
        storeSettings: null,
        customers: [],
        auditLogs: [],
      };
    }

    try {
      const [
        productsSnap,
        categoriesSnap,
        couponsSnap,
        ordersSnap,
        reviewsSnap,
        mediaSnap,
        adminUsersSnap,
        settingsDocSnap,
        customersSnap,
        auditLogsSnap,
      ] = await Promise.all([
        db.collection('products').get(),
        db.collection('categories').get(),
        db.collection('coupons').get(),
        db.collection('orders').get(),
        db.collection('reviews').get(),
        db.collection('media').get(),
        db.collection('adminUsers').get(),
        db.collection('settings').doc('store_settings').get(),
        db.collection('customers').get(),
        db.collection('auditLogs').get(),
      ]);

      const products: DbProduct[] = productsSnap.docs.map((doc, idx) => {
        const data = (doc.data() || {}) as Record<string, any>;
        const id = data.id || doc.id || `prod-${idx}`;
        const name = typeof data.name === 'string' && data.name.trim() ? data.name.trim() : 'Untitled Product';
        const images = Array.isArray(data.images) ? data.images : [];
        const variants = Array.isArray(data.variants) ? data.variants : [];
        const existingSizes = Array.isArray(data.availableSizes)
          ? data.availableSizes
          : Array.isArray(data.sizes)
          ? data.sizes
          : [];
        const existingColors = Array.isArray(data.availableColors)
          ? data.availableColors
          : Array.isArray(data.colors)
          ? data.colors
          : [];

        const activeVariants = variants.filter((v: any) => v && typeof v === 'object' && v.active !== false);
        const sourceVariants = activeVariants.length > 0 ? activeVariants : variants.filter((v: any) => v && typeof v === 'object');

        const availableSizes =
          sourceVariants.length > 0
            ? Array.from(new Set(sourceVariants.map((v: any) => (typeof v.size === 'string' ? v.size.trim() : '')).filter(Boolean)))
            : existingSizes;

        const seenColors = new Set<string>();
        const derivedColors: { name: string; nameBn?: string; hex: string }[] = [];
        if (sourceVariants.length > 0) {
          for (const v of sourceVariants) {
            const colName = typeof v.color === 'string' && v.color.trim() ? v.color.trim() : 'Standard';
            const key = colName.toLowerCase();
            if (!seenColors.has(key)) {
              seenColors.add(key);
              const existingMatch = existingColors.find(
                (ec: any) => typeof ec === 'object' && typeof ec?.name === 'string' && ec.name.toLowerCase() === key
              );
              derivedColors.push({
                name: colName,
                ...(existingMatch?.nameBn ? { nameBn: existingMatch.nameBn } : {}),
                hex: (typeof v.colorHex === 'string' && v.colorHex.trim()) || existingMatch?.hex || '#111827',
              });
            }
          }
        }
        const availableColors = sourceVariants.length > 0 ? derivedColors : existingColors;
        const tags = Array.isArray(data.tags) ? data.tags : [];
        const rawStatus = typeof data.status === 'string' ? data.status.toLowerCase().trim() : 'active';
        const status: 'draft' | 'active' | 'archived' =
          rawStatus === 'draft' || rawStatus === 'archived' || rawStatus === 'active'
            ? rawStatus
            : 'active';

        return {
          ...data,
          id,
          name,
          nameBn: typeof data.nameBn === 'string' ? data.nameBn : '',
          slug: typeof data.slug === 'string' && data.slug.trim() ? data.slug.trim() : `product-${id.replace(/^prod-/, '')}`,
          sku: typeof data.sku === 'string' && data.sku.trim() ? data.sku.trim() : `RCK-${id.slice(-6).toUpperCase()}`,
          basePrice: typeof data.basePrice === 'number' ? data.basePrice : Number(data.basePrice ?? data.price ?? 0) || 0,
          categoryId: typeof data.categoryId === 'string' && data.categoryId.trim() ? data.categoryId.trim() : 'cat-drop-shoulder',
          categoryName: typeof data.categoryName === 'string' && data.categoryName.trim() ? data.categoryName.trim() : 'Drop Shoulder T-Shirts',
          brand: typeof data.brand === 'string' && data.brand.trim() ? data.brand.trim() : "ROCK'S",
          currency: 'BDT',
          shortDescription: typeof data.shortDescription === 'string' ? data.shortDescription : '',
          description: typeof data.description === 'string' ? data.description : '',
          descriptionBn: typeof data.descriptionBn === 'string' ? data.descriptionBn : '',
          images,
          colorImages: normalizeColorImagesMap(
            data.colorImages,
            images,
            availableColors.map((c: any) => c.name),
            true
          ),
          thumbnail: typeof data.thumbnail === 'string' && data.thumbnail.trim() ? data.thumbnail.trim() : (images[0]?.url || ''),
          availableSizes,
          sizes: availableSizes,
          availableColors,
          colors: availableColors,
          variants,
          totalStock:
            sourceVariants.length > 0
              ? sourceVariants.reduce((acc: number, v: any) => acc + (Number(v.stock) || 0), 0)
              : typeof data.totalStock === 'number'
              ? data.totalStock
              : Number(data.totalStock ?? 0) || 0,
          lowStockThreshold: typeof data.lowStockThreshold === 'number' ? data.lowStockThreshold : 5,
          tags,
          featured: Boolean(data.featured),
          bestseller: Boolean(data.bestseller),
          newArrival: Boolean(data.newArrival),
          status,
          advanceAmount: typeof data.advanceAmount === 'number' ? data.advanceAmount : Number(data.advanceAmount) || 0,
          rating: typeof data.rating === 'number' && !isNaN(data.rating) ? data.rating : 0,
          reviewCount: typeof data.reviewCount === 'number' && !isNaN(data.reviewCount) ? data.reviewCount : 0,
          fabric: typeof data.fabric === 'string' ? data.fabric : '100% Combed Compact Cotton',
          gsm: typeof data.gsm === 'number' ? data.gsm : 240,
          fitType: typeof data.fitType === 'string' ? data.fitType : 'Drop Shoulder',
          seoTitle: typeof data.seoTitle === 'string' ? data.seoTitle : '',
          seoDescription: typeof data.seoDescription === 'string' ? data.seoDescription : '',
          createdAt: typeof data.createdAt === 'string' && data.createdAt ? data.createdAt : new Date().toISOString(),
          updatedAt: typeof data.updatedAt === 'string' && data.updatedAt ? data.updatedAt : new Date().toISOString(),
        } as DbProduct;
      });

      const categories: DbCategory[] = categoriesSnap.docs.map((doc) => {
        const data = doc.data() as DbCategory;
        return {
          ...data,
          id: data.id || doc.id,
          name: String(data.name || ''),
          nameBn: data.nameBn ?? '',
          slug: String(data.slug || ''),
          description: data.description || '',
          descriptionBn: data.descriptionBn ?? '',
          image: typeof data.image === 'string' ? data.image : '',
          displayOrder: typeof data.displayOrder === 'number' ? data.displayOrder : 99,
          active: data.active !== false,
          showOnHomePage: data.showOnHomePage !== false,
          showWhenEmpty: data.showWhenEmpty === true,
          customBadgeText: typeof data.customBadgeText === 'string' ? data.customBadgeText : '',
          customBadgeTextBn: typeof data.customBadgeTextBn === 'string' ? data.customBadgeTextBn : '',
        };
      });

      const coupons: DbCoupon[] = couponsSnap.docs.map((doc) => {
        const data = doc.data() as DbCoupon;
        return {
          ...data,
          id: data.id || doc.id,
        };
      });

      const orders: DbOrder[] = ordersSnap.docs.map((doc) => {
        const data = doc.data() as DbOrder;
        return {
          ...data,
          id: data.id || doc.id,
        };
      });

      const reviews: DbReview[] = reviewsSnap.docs.map((doc) => {
        const data = (doc.data() || {}) as Record<string, any>;
        const rawStatus = String(data.status || 'pending').toLowerCase().trim();
        const status: 'pending' | 'published' | 'hidden' =
          rawStatus === 'published' || rawStatus === 'hidden' || rawStatus === 'pending'
            ? rawStatus
            : 'pending';
        return {
          id: String(data.id || doc.id),
          productId: String(data.productId || ''),
          productName: typeof data.productName === 'string' ? data.productName : undefined,
          rating: Math.min(5, Math.max(1, Math.round(Number(data.rating) || 5))),
          name: String(data.name || 'Customer').trim(),
          comment: String(data.comment || '').trim(),
          phoneOrOrderNumber:
            typeof data.phoneOrOrderNumber === 'string' && data.phoneOrOrderNumber.trim()
              ? data.phoneOrOrderNumber.trim()
              : undefined,
          status,
          createdAt: typeof data.createdAt === 'string' && data.createdAt ? data.createdAt : new Date().toISOString(),
          updatedAt: typeof data.updatedAt === 'string' && data.updatedAt ? data.updatedAt : new Date().toISOString(),
        };
      });

      const media: DbMediaItem[] = mediaSnap.docs.map((doc) => {
        const data = doc.data() as DbMediaItem;
        return {
          ...data,
          id: data.id || doc.id,
        };
      });

      const adminUsers: AdminUser[] = adminUsersSnap.docs.map((doc) => {
        const data = doc.data() as AdminUser;
        return {
          ...data,
          id: data.id || doc.id,
        };
      });

      const storeSettings: DbStoreSettings | null = settingsDocSnap.exists
        ? (settingsDocSnap.data() as DbStoreSettings)
        : null;

      const customers: DbCustomer[] = customersSnap.docs.map((doc) => {
        const data = doc.data() as DbCustomer;
        return {
          ...data,
          id: data.id || doc.id,
        };
      });

      const auditLogs: DbAuditLog[] = auditLogsSnap.docs.map((doc) => {
        const data = doc.data() as DbAuditLog;
        return {
          ...data,
          id: data.id || doc.id,
        };
      });

      return {
        connected: true,
        products,
        categories,
        coupons,
        orders,
        reviews,
        media,
        adminUsers,
        storeSettings,
        customers,
        auditLogs,
      };
    } catch (err) {
      handleSyncError(err);
      return {
        connected: false,
        products: [],
        categories: [],
        coupons: [],
        orders: [],
        reviews: [],
        media: [],
        adminUsers: [],
        storeSettings: null,
        customers: [],
        auditLogs: [],
      };
    }
  }

  static async syncAdminUser(admin: AdminUser): Promise<void> {
    const db = getAdminFirestore();
    if (!db) return;
    try {
      const payload = sanitizeForFirestore({
        id: admin.id,
        email: String(admin.email).trim().toLowerCase(),
        passwordHash: String(admin.passwordHash),
        name: String(admin.name || "ROCK'S Store Owner"),
        role: admin.role || 'super_admin',
        active: admin.active !== false,
        createdAt: admin.createdAt || new Date().toISOString(),
        updatedAt: admin.updatedAt || new Date().toISOString(),
        lastLoginAt: admin.lastLoginAt || undefined,
      });
      await db.collection('adminUsers').doc(admin.id).set(payload, { merge: true });
    } catch (err) {
      handleSyncError(err);
    }
  }

  static async deleteAdminUser(adminId: string): Promise<void> {
    const db = getAdminFirestore();
    if (!db) return;
    try {
      await db.collection('adminUsers').doc(adminId).delete();
    } catch (err) {
      handleSyncError(err);
    }
  }

  static async syncStoreSettings(settings: DbStoreSettings): Promise<void> {
    const db = getAdminFirestore();
    if (!db) return;
    try {
      const payload = sanitizeForFirestore({
        ...settings,
        updatedAt: settings.updatedAt || new Date().toISOString(),
      });
      await db.collection('settings').doc('store_settings').set(payload, { merge: true });
    } catch (err) {
      handleSyncError(err);
    }
  }

  static async syncCustomer(customer: DbCustomer): Promise<void> {
    const db = getAdminFirestore();
    if (!db) return;
    try {
      const payload = sanitizeForFirestore({ ...customer });
      await db.collection('customers').doc(customer.id).set(payload, { merge: true });
    } catch (err) {
      handleSyncError(err);
    }
  }

  static async syncAllCustomers(customers: DbCustomer[]): Promise<void> {
    const db = getAdminFirestore();
    if (!db || customers.length === 0) return;
    try {
      const batch = db.batch();
      for (const customer of customers.slice(0, 450)) {
        const ref = db.collection('customers').doc(customer.id);
        batch.set(ref, sanitizeForFirestore({ ...customer }), { merge: true });
      }
      await batch.commit();
    } catch (err) {
      handleSyncError(err);
    }
  }

  static async syncAuditLog(entry: DbAuditLog): Promise<void> {
    const db = getAdminFirestore();
    if (!db) return;
    try {
      const payload = sanitizeForFirestore({ ...entry });
      await db.collection('auditLogs').doc(entry.id).set(payload, { merge: true });
    } catch (err) {
      handleSyncError(err);
    }
  }

  static async syncAllAuditLogs(logs: DbAuditLog[]): Promise<void> {
    const db = getAdminFirestore();
    if (!db || logs.length === 0) return;
    try {
      const batch = db.batch();
      for (const log of logs.slice(0, 450)) {
        const ref = db.collection('auditLogs').doc(log.id);
        batch.set(ref, sanitizeForFirestore({ ...log }), { merge: true });
      }
      await batch.commit();
    } catch (err) {
      handleSyncError(err);
    }
  }

  static async syncAllMedia(items: DbMediaItem[]): Promise<void> {
    const db = getAdminFirestore();
    if (!db || items.length === 0) return;
    try {
      const batch = db.batch();
      for (const item of items.slice(0, 450)) {
        const ref = db.collection('media').doc(item.id);
        batch.set(ref, sanitizeForFirestore({ ...item }), { merge: true });
      }
      await batch.commit();
    } catch (err) {
      handleSyncError(err);
    }
  }

  static async syncProduct(product: DbProduct): Promise<void> {
    const db = getAdminFirestore();
    if (!db) return;
    try {
      const payload = buildProductPayload(product);
      await db.collection('products').doc(product.id).set(payload, { merge: true });
    } catch (err) {
      handleSyncError(err);
    }
  }

  static async deleteProduct(productId: string): Promise<void> {
    const db = getAdminFirestore();
    if (!db) return;
    try {
      await db.collection('products').doc(productId).delete();
    } catch (err) {
      handleSyncError(err);
    }
  }

  static async syncCategory(category: DbCategory): Promise<void> {
    const db = getAdminFirestore();
    if (!db) return;
    try {
      const payload = buildCategoryPayload(category);
      await db.collection('categories').doc(category.id).set(payload, { merge: true });
    } catch (err) {
      handleSyncError(err);
    }
  }

  static async deleteCategory(categoryId: string): Promise<void> {
    const db = getAdminFirestore();
    if (!db) return;
    try {
      await db.collection('categories').doc(categoryId).delete();
    } catch (err) {
      handleSyncError(err);
    }
  }

  static async syncCoupon(coupon: DbCoupon): Promise<void> {
    const db = getAdminFirestore();
    if (!db) return;
    try {
      const payload = sanitizeForFirestore({ ...coupon });
      await db.collection('coupons').doc(coupon.id).set(payload, { merge: true });
    } catch (err) {
      handleSyncError(err);
    }
  }

  static async deleteCoupon(couponId: string): Promise<void> {
    const db = getAdminFirestore();
    if (!db) return;
    try {
      await db.collection('coupons').doc(couponId).delete();
    } catch (err) {
      handleSyncError(err);
    }
  }

  static async syncMedia(item: DbMediaItem): Promise<void> {
    const db = getAdminFirestore();
    if (!db) return;
    try {
      const payload = sanitizeForFirestore({ ...item });
      await db.collection('media').doc(item.id).set(payload, { merge: true });
    } catch (err) {
      handleSyncError(err);
    }
  }

  static async deleteMedia(mediaId: string): Promise<void> {
    const db = getAdminFirestore();
    if (!db) return;
    try {
      await db.collection('media').doc(mediaId).delete();
    } catch (err) {
      handleSyncError(err);
    }
  }

  static async syncOrder(order: DbOrder): Promise<void> {
    const db = getAdminFirestore();
    if (!db) return;
    try {
      const payload = sanitizeForFirestore({
        id: order.id,
        orderNumber: String(order.orderNumber),
        customerName: String(order.customerName),
        customerPhone: String(order.customerPhone),
        customerEmail: order.customerEmail || '',
        shippingAddress: String(order.shippingAddress),
        district: String(order.district),
        cityOrArea: String(order.cityOrArea),
        deliveryNotes: order.deliveryNotes || '',
        items: Array.isArray(order.items) ? order.items : [],
        subtotal: typeof order.subtotal === 'number' ? order.subtotal : 0,
        discountAmount: typeof order.discountAmount === 'number' ? order.discountAmount : 0,
        deliveryCharge: typeof order.deliveryCharge === 'number' ? order.deliveryCharge : 0,
        totalAmount: typeof order.totalAmount === 'number' ? order.totalAmount : Number(order.totalAmount) || 0,
        advanceAmount: typeof order.advanceAmount === 'number' ? order.advanceAmount : 0,
        dueAmount: typeof order.dueAmount === 'number' ? order.dueAmount : 0,
        paymentMethod: order.paymentMethod || 'cod',
        paymentStatus: order.paymentStatus || 'unpaid',
        orderStatus: order.orderStatus || 'pending',
        transactionId: order.transactionId || '',
        senderPhone: order.senderPhone || '',
        trackingNumber: order.trackingNumber || '',
        couponCode: order.couponCode || '',
        stockRestored: Boolean(order.stockRestored),
        statusHistory: Array.isArray(order.statusHistory) ? order.statusHistory : [],
        createdAt: order.createdAt || new Date().toISOString(),
        updatedAt: order.updatedAt || new Date().toISOString(),
      });
      await db.collection('orders').doc(order.id).set(payload, { merge: true });
    } catch (err) {
      handleSyncError(err);
    }
  }

  static async deleteOrder(orderId: string): Promise<void> {
    const db = getAdminFirestore();
    if (!db) return;
    try {
      await db.collection('orders').doc(orderId).delete();
    } catch (err) {
      handleSyncError(err);
    }
  }

  static async syncAllProducts(products: DbProduct[]): Promise<void> {
    const db = getAdminFirestore();
    if (!db || products.length === 0) return;
    try {
      const batch = db.batch();
      for (const product of products.slice(0, 450)) {
        const ref = db.collection('products').doc(product.id);
        batch.set(ref, buildProductPayload(product), { merge: true });
      }
      await batch.commit();
    } catch (err) {
      handleSyncError(err);
    }
  }

  static async syncAllCategories(categories: DbCategory[]): Promise<void> {
    const db = getAdminFirestore();
    if (!db || categories.length === 0) return;
    try {
      const batch = db.batch();
      for (const category of categories.slice(0, 450)) {
        const ref = db.collection('categories').doc(category.id);
        batch.set(ref, buildCategoryPayload(category), { merge: true });
      }
      await batch.commit();
    } catch (err) {
      handleSyncError(err);
    }
  }

  static async syncAllCoupons(coupons: DbCoupon[]): Promise<void> {
    const db = getAdminFirestore();
    if (!db || coupons.length === 0) return;
    try {
      const batch = db.batch();
      for (const coupon of coupons.slice(0, 450)) {
        const ref = db.collection('coupons').doc(coupon.id);
        batch.set(ref, sanitizeForFirestore({ ...coupon }), { merge: true });
      }
      await batch.commit();
    } catch (err) {
      handleSyncError(err);
    }
  }

  static async syncReview(review: DbReview): Promise<void> {
    const db = getAdminFirestore();
    if (!db) return;
    try {
      const payload = sanitizeForFirestore({
        id: String(review.id),
        productId: String(review.productId),
        productName: review.productName ? String(review.productName) : undefined,
        rating: Math.min(5, Math.max(1, Math.round(Number(review.rating) || 5))),
        name: String(review.name || '').trim(),
        comment: String(review.comment || '').trim(),
        phoneOrOrderNumber:
          review.phoneOrOrderNumber && String(review.phoneOrOrderNumber).trim()
            ? String(review.phoneOrOrderNumber).trim()
            : undefined,
        status: review.status || 'pending',
        createdAt: review.createdAt || new Date().toISOString(),
        updatedAt: review.updatedAt || new Date().toISOString(),
      });
      await db.collection('reviews').doc(review.id).set(payload, { merge: true });
    } catch (err) {
      handleSyncError(err);
    }
  }

  static async deleteReview(reviewId: string): Promise<void> {
    const db = getAdminFirestore();
    if (!db) return;
    try {
      await db.collection('reviews').doc(reviewId).delete();
    } catch (err) {
      handleSyncError(err);
    }
  }

  static async syncAllReviews(reviews: DbReview[]): Promise<void> {
    const db = getAdminFirestore();
    if (!db || reviews.length === 0) return;
    try {
      const batch = db.batch();
      for (const review of reviews.slice(0, 450)) {
        const ref = db.collection('reviews').doc(review.id);
        batch.set(
          ref,
          sanitizeForFirestore({
            id: String(review.id),
            productId: String(review.productId),
            productName: review.productName ? String(review.productName) : undefined,
            rating: Math.min(5, Math.max(1, Math.round(Number(review.rating) || 5))),
            name: String(review.name || '').trim(),
            comment: String(review.comment || '').trim(),
            phoneOrOrderNumber:
              review.phoneOrOrderNumber && String(review.phoneOrOrderNumber).trim()
                ? String(review.phoneOrOrderNumber).trim()
                : undefined,
            status: review.status || 'pending',
            createdAt: review.createdAt || new Date().toISOString(),
            updatedAt: review.updatedAt || new Date().toISOString(),
          }),
          { merge: true }
        );
      }
      await batch.commit();
    } catch (err) {
      handleSyncError(err);
    }
  }
}
