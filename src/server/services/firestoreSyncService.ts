/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import crypto from 'crypto';
import { initializeApp, getApps, getApp, cert, App } from 'firebase-admin/app';
import { getFirestore, Firestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import firebaseConfig from '../../../firebase-applet-config.json';
import { DbCategory, DbCoupon, DbMediaItem, DbOrder, DbProduct } from '../db/types';

let adminDb: Firestore | null = null;
let syncAvailable = true;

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
    images: Array.isArray(product.images) ? product.images : [],
    thumbnail: product.thumbnail || (product.images?.[0]?.url ?? ''),
    availableSizes: Array.isArray(product.availableSizes) ? product.availableSizes : ['M', 'L', 'XL'],
    availableColors: Array.isArray(product.availableColors) ? product.availableColors : [],
    variants: Array.isArray(product.variants) ? product.variants : [],
    totalStock: typeof product.totalStock === 'number' ? product.totalStock : Number(product.totalStock) || 0,
    lowStockThreshold: product.lowStockThreshold ?? 5,
    tags: Array.isArray(product.tags) ? product.tags : [],
    status: product.status || 'active',
    featured: Boolean(product.featured),
    bestseller: Boolean(product.bestseller),
    newArrival: Boolean(product.newArrival),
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
    nameBn: category.nameBn || category.name || '',
    slug: String(category.slug || ''),
    description: category.description || '',
    descriptionBn: category.descriptionBn || '',
    image: category.image || '',
    displayOrder: typeof category.displayOrder === 'number' ? category.displayOrder : 99,
    active: category.active !== false,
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
   * and returns its public download URL (never relies on ephemeral local `uploads/`).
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

    // Fallback if Firebase Storage credentials/bucket are unavailable in local preview:
    // return an inline data URI so the image persists inside Firestore without local `uploads/`
    const base64DataUrl = `data:${mimeType};base64,${buffer.toString('base64')}`;
    return { url: base64DataUrl, storagePath };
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
   * Loads products, categories, coupons, and orders from Firestore on server startup.
   * Returns `connected: true` if Firestore Admin successfully queried the collections.
   */
  static async loadAllFromFirestore(): Promise<{
    connected: boolean;
    products: DbProduct[];
    categories: DbCategory[];
    coupons: DbCoupon[];
    orders: DbOrder[];
    media: DbMediaItem[];
  }> {
    const db = getAdminFirestore();
    if (!db) {
      return { connected: false, products: [], categories: [], coupons: [], orders: [], media: [] };
    }

    try {
      const [productsSnap, categoriesSnap, couponsSnap, ordersSnap, mediaSnap] = await Promise.all([
        db.collection('products').get(),
        db.collection('categories').get(),
        db.collection('coupons').get(),
        db.collection('orders').get(),
        db.collection('media').get(),
      ]);

      const products: DbProduct[] = productsSnap.docs.map((doc) => {
        const data = doc.data() as DbProduct;
        return {
          ...data,
          id: data.id || doc.id,
        };
      });

      const categories: DbCategory[] = categoriesSnap.docs.map((doc) => {
        const data = doc.data() as DbCategory;
        return {
          ...data,
          id: data.id || doc.id,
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

      const media: DbMediaItem[] = mediaSnap.docs.map((doc) => {
        const data = doc.data() as DbMediaItem;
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
        media,
      };
    } catch (err) {
      handleSyncError(err);
      return { connected: false, products: [], categories: [], coupons: [], orders: [], media: [] };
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
}
