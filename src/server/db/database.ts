/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { getInitialSeedData } from './seed';
import {
  AdminUser,
  DbAuditLog,
  DbCategory,
  DbCoupon,
  DbCustomer,
  DbMediaItem,
  DbOrder,
  DbPaymentRecord,
  DbProduct,
  DbSheetImportHistoryItem,
  DbStoreSettings,
} from './types';
import { FirestoreSyncService } from '../services/firestoreSyncService';

interface StoreData {
  adminUsers: AdminUser[];
  categories: DbCategory[];
  products: DbProduct[];
  coupons: DbCoupon[];
  storeSettings: DbStoreSettings;
  customers: DbCustomer[];
  orders: DbOrder[];
  auditLogs: DbAuditLog[];
  media: DbMediaItem[];
  payments: DbPaymentRecord[];
  sheetImports: DbSheetImportHistoryItem[];
}

class RocksDatabase {
  private dataDir: string;
  private filePath: string;
  private data: StoreData;
  private isLoaded: boolean = false;
  private hydrationPromise: Promise<void> | null = null;

  constructor() {
    this.dataDir = path.resolve(process.cwd(), 'data');
    this.filePath = path.join(this.dataDir, 'rocks_store.json');
    this.data = getInitialSeedData();
    this.init();
  }

  private init() {
    try {
      if (!fs.existsSync(this.dataDir)) {
        fs.mkdirSync(this.dataDir, { recursive: true });
      }

      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf-8');
        this.data = JSON.parse(raw);
        let updated = false;
        if (Array.isArray(this.data.products)) {
          this.data.products.forEach((p, idx) => {
            if (!p.id) {
              p.id = `prod-${p.slug || idx}-${Date.now()}`;
              updated = true;
            }
          });
        }
        if (Array.isArray(this.data.auditLogs)) {
          const seenIds = new Set<string>();
          this.data.auditLogs.forEach((log, idx) => {
            if (!log.id || seenIds.has(log.id)) {
              log.id = `audit-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 7)}`;
              updated = true;
            }
            seenIds.add(log.id);
          });
        }
        if (!Array.isArray(this.data.payments)) {
          this.data.payments = [];
          updated = true;
        }
        if (!Array.isArray(this.data.sheetImports)) {
          this.data.sheetImports = [];
          updated = true;
        }

        // Auto-sync store branding to official ROCK'S and official hotline
        if (this.data.storeSettings) {
          if (this.data.storeSettings.storeName === 'ROCKS SHOP' || !this.data.storeSettings.storeName) {
            this.data.storeSettings.storeName = "ROCK'S";
            updated = true;
          }
          if (this.data.storeSettings.hotline !== '+8801338329263') {
            this.data.storeSettings.hotline = '+8801338329263';
            updated = true;
          }
          if (this.data.storeSettings.socialFacebook !== 'https://www.facebook.com/share/1YyLbooPsc/') {
            this.data.storeSettings.socialFacebook = 'https://www.facebook.com/share/1YyLbooPsc/';
            updated = true;
          }
        }

        // Ensure arrays exist without overwriting or resurrecting deleted items
        const legacySeedHash = '$2b$10$5wZHteOvEpNH48l63ZBfXetsBFtv569wSOxq9xVk4J8XbrpabTq.2';
        if (Array.isArray(this.data.adminUsers)) {
          const cleanedAdmins = this.data.adminUsers.filter((u) => {
            if (!u || !u.passwordHash || u.id?.startsWith('adm-pw-test-') || u.passwordHash === legacySeedHash) {
              return false;
            }
            return true;
          });
          if (cleanedAdmins.length !== this.data.adminUsers.length) {
            this.data.adminUsers = cleanedAdmins;
            updated = true;
          }
        } else {
          this.data.adminUsers = [];
          updated = true;
        }
        if (!Array.isArray(this.data.categories)) {
          this.data.categories = getInitialSeedData().categories;
          updated = true;
        }
        if (!Array.isArray(this.data.products)) {
          this.data.products = getInitialSeedData().products;
          updated = true;
        }
        if (!Array.isArray(this.data.coupons)) {
          this.data.coupons = getInitialSeedData().coupons;
          updated = true;
        }

        if (updated) this.saveSync();
        this.isLoaded = true;
      } else {
        this.data = getInitialSeedData();
        this.saveSync();
        this.isLoaded = true;
      }
    } catch (err) {
      console.error('Database initialization error, using memory seed:', err);
      this.data = getInitialSeedData();
      this.isLoaded = true;
    }
  }

  /**
   * Startup hydration:
   * 1. Loads products, categories, coupons, orders, adminUsers, storeSettings,
   *    customers, media, and auditLogs from Firestore FIRST.
   * 2. Creates the initial admin account from ADMIN_EMAIL and ADMIN_PASSWORD (hashed with bcrypt)
   *    if provided and not already present in Firestore, without overwriting password changes made via the Admin Panel.
   * 3. Logs a warning (without crashing container startup) if ADMIN_EMAIL or ADMIN_PASSWORD are not set.
   * 4. Only seeds default data to Firestore if a collection in Firestore is completely empty.
   */
  public async hydrateFromFirestore(): Promise<void> {
    const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const adminPassword = (process.env.ADMIN_PASSWORD || '').trim();

    if (!adminEmail || !adminPassword) {
      console.warn(
        '[ROCKS SHOP] Notice: ADMIN_EMAIL and/or ADMIN_PASSWORD environment variables are not set. Existing Firestore admin accounts will still be loaded, and no hardcoded fallback password is used.'
      );
    }

    try {
      const cloud = await FirestoreSyncService.loadAllFromFirestore();
      const legacySeedHash = '$2b$10$5wZHteOvEpNH48l63ZBfXetsBFtv569wSOxq9xVk4J8XbrpabTq.2';

      if (cloud.connected) {
        // 1. Admin Users: load from Firestore (stripping any legacy hardcoded default hash if present)
        if (cloud.adminUsers.length > 0) {
          const validCloudAdmins: AdminUser[] = [];
          for (const admin of cloud.adminUsers) {
            if (admin.passwordHash === legacySeedHash || admin.id?.startsWith('adm-pw-test-')) {
              await FirestoreSyncService.deleteAdminUser(admin.id);
            } else {
              validCloudAdmins.push(admin);
            }
          }
          if (validCloudAdmins.length > 0) {
            this.data.adminUsers = validCloudAdmins;
          }
        }

        // 2. Products: load from Firestore if non-empty; only seed if Firestore is empty
        if (cloud.products.length > 0) {
          this.data.products = cloud.products;
        } else if (this.data.products.length > 0) {
          await FirestoreSyncService.syncAllProducts(this.data.products);
        }

        // 3. Categories: load from Firestore if non-empty; only seed if Firestore is empty
        if (cloud.categories.length > 0) {
          this.data.categories = cloud.categories.sort(
            (a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99)
          );
        } else if (this.data.categories.length > 0) {
          await FirestoreSyncService.syncAllCategories(this.data.categories);
        }

        // 4. Coupons: load from Firestore if non-empty; only seed if Firestore is empty
        if (cloud.coupons.length > 0) {
          this.data.coupons = cloud.coupons;
        } else if (this.data.coupons.length > 0) {
          await FirestoreSyncService.syncAllCoupons(this.data.coupons);
        }

        // 5. Orders: load from Firestore if non-empty
        if (cloud.orders.length > 0) {
          this.data.orders = cloud.orders.sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        }

        // 6. Store Settings: load from Firestore if present; only seed if Firestore doc does not exist
        if (cloud.storeSettings) {
          this.data.storeSettings = {
            ...this.data.storeSettings,
            ...cloud.storeSettings,
          };
        } else if (this.data.storeSettings) {
          await FirestoreSyncService.syncStoreSettings(this.data.storeSettings);
        }

        // 7. Customers: load from Firestore if non-empty; only seed if Firestore is empty
        if (cloud.customers.length > 0) {
          this.data.customers = cloud.customers;
        } else if (this.data.customers.length > 0) {
          await FirestoreSyncService.syncAllCustomers(this.data.customers);
        }

        // 8. Media: load from Firestore if non-empty; only seed if Firestore is empty
        if (cloud.media.length > 0) {
          this.data.media = cloud.media.sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        } else if (this.data.media.length > 0) {
          await FirestoreSyncService.syncAllMedia(this.data.media);
        }

        // 9. Audit Logs: load from Firestore if non-empty; only seed if Firestore is empty
        if (cloud.auditLogs.length > 0) {
          this.data.auditLogs = cloud.auditLogs
            .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
            .slice(0, 1000);
        } else if (this.data.auditLogs.length > 0) {
          await FirestoreSyncService.syncAllAuditLogs(this.data.auditLogs);
        }
      }

      // 10. Bootstrap admin account from ADMIN_EMAIL and ADMIN_PASSWORD environment variables
      if (adminEmail && adminPassword) {
        const existingAdmin = this.findAdminByEmail(adminEmail);
        if (!existingAdmin) {
          const now = new Date().toISOString();
          const passwordHash = await bcrypt.hash(adminPassword, 10);
          const newAdmin: AdminUser = {
            id: adminEmail === 'test-env-admin@rocksshop.com' ? 'adm-pw-test-env' : 'admin-01',
            email: adminEmail,
            passwordHash,
            name: "ROCK'S Store Owner",
            role: 'super_admin',
            active: true,
            createdAt: now,
            updatedAt: now,
          };
          this.data.adminUsers.unshift(newAdmin);
          await FirestoreSyncService.syncAdminUser(newAdmin);
        } else if (
          cloud.connected &&
          !cloud.adminUsers.some((u) => u.email.toLowerCase().trim() === adminEmail)
        ) {
          await FirestoreSyncService.syncAdminUser(existingAdmin);
        }
      }

      this.saveSync();
    } catch (err) {
      console.error('Firestore startup hydration error:', err);
    }
  }

  /**
   * Atomic file save using temp file + rename
   */
  private saveSync() {
    try {
      const tempPath = `${this.filePath}.${Date.now()}.tmp`;
      fs.writeFileSync(tempPath, JSON.stringify(this.data, null, 2), 'utf-8');
      fs.renameSync(tempPath, this.filePath);
    } catch (err) {
      console.error('Failed to save database file atomically:', err);
    }
  }

  // ==================== ADMIN USERS ====================
  public findAdminByEmail(email: string): AdminUser | undefined {
    return this.data.adminUsers.find(
      (u) => u.email.toLowerCase() === email.toLowerCase().trim()
    );
  }

  public findAdminById(id: string): AdminUser | undefined {
    return this.data.adminUsers.find((u) => u.id === id);
  }

  public updateAdminLastLogin(id: string) {
    const user = this.data.adminUsers.find((u) => u.id === id);
    if (user) {
      user.lastLoginAt = new Date().toISOString();
      this.saveSync();
      FirestoreSyncService.syncAdminUser(user).catch(() => {});
    }
  }

  public async updateAdminPassword(adminId: string, newPasswordHash: string): Promise<boolean> {
    const user = this.data.adminUsers.find((u) => u.id === adminId);
    if (!user) return false;
    user.passwordHash = newPasswordHash;
    user.updatedAt = new Date().toISOString();
    this.saveSync();
    await FirestoreSyncService.syncAdminUser(user);
    return true;
  }

  // ==================== PRODUCTS ====================
  public getProducts(params?: {
    category?: string;
    search?: string;
    status?: string;
    featured?: boolean;
    bestseller?: boolean;
    newArrival?: boolean;
    sort?: string;
    limit?: number;
    offset?: number;
    isPublicStore?: boolean;
  }): { products: DbProduct[]; total: number } {
    let list = [...this.data.products];

    // For public storefront, treat missing status or 'active' as active
    if (params?.isPublicStore) {
      list = list.filter((p) => !p.status || p.status.toLowerCase() === 'active');
    } else if (params?.status && params.status !== 'all') {
      list = list.filter((p) => p.status === params.status);
    }

    if (params?.category && params.category !== 'all') {
      const catNorm = params.category.toLowerCase().replace(/^cat-/, '').trim();
      list = list.filter((p) => {
        const pCatId = (p.categoryId || '').toLowerCase().replace(/^cat-/, '').trim();
        const pCatName = (p.categoryName || '').toLowerCase();
        const pSlug = (p.slug || '').toLowerCase();
        return (
          p.categoryId === params.category ||
          pCatId === catNorm ||
          pCatName.includes(catNorm) ||
          pSlug.includes(catNorm) ||
          (catNorm === 'hoodies' && (pCatId.includes('hoodie') || pCatName.includes('hoodie') || pSlug.includes('hoodie'))) ||
          (catNorm === 'drop-shoulder' && (pCatId.includes('drop') || pCatName.includes('drop') || pSlug.includes('drop'))) ||
          (catNorm === 'baggy-pants' && (pCatId.includes('pants') || pCatName.includes('pant') || pCatName.includes('cargo') || pSlug.includes('pant') || pSlug.includes('cargo'))) ||
          (catNorm === 'anime-streetwear' && (pCatId.includes('anime') || pCatName.includes('anime') || pSlug.includes('anime'))) ||
          (catNorm === 'plus-oversized' && (pCatId.includes('plus') || pCatName.includes('plus') || pCatName.includes('oversized') || pSlug.includes('plus') || pSlug.includes('oversized')))
        );
      });
    }

    if (params?.search && params.search.trim()) {
      const q = params.search.toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (p.nameBn && p.nameBn.includes(q)) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
      );
    }

    if (params?.featured) list = list.filter((p) => p.featured);
    if (params?.bestseller) list = list.filter((p) => p.bestseller);
    if (params?.newArrival) list = list.filter((p) => p.newArrival);

    // Sorting
    if (params?.sort === 'price-asc') list.sort((a, b) => a.basePrice - b.basePrice);
    else if (params?.sort === 'price-desc') list.sort((a, b) => b.basePrice - a.basePrice);
    else if (params?.sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
    else if (params?.sort === 'stock-asc') list.sort((a, b) => a.totalStock - b.totalStock);
    else list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const total = list.length;
    if (params?.offset !== undefined && params?.limit !== undefined) {
      list = list.slice(params.offset, params.offset + params.limit);
    }

    return { products: list, total };
  }

  public findProduct(identifier?: string): DbProduct | undefined {
    if (!identifier) return undefined;
    const clean = identifier.trim();
    let decoded = clean;
    try {
      decoded = decodeURIComponent(clean).trim();
    } catch {
      decoded = clean;
    }
    const lower = clean.toLowerCase();
    const decodedLower = decoded.toLowerCase();

    // 1. Direct exact or lowercase match
    let found = this.data.products.find(
      (p) =>
        p.id === clean ||
        p.id === decoded ||
        p.id?.toLowerCase() === lower ||
        p.id?.toLowerCase() === decodedLower ||
        (p.slug && (p.slug === clean || p.slug === decoded || p.slug.toLowerCase() === lower || p.slug.toLowerCase() === decodedLower)) ||
        (p.sku && (p.sku.toLowerCase() === lower || p.sku.toLowerCase() === decodedLower)) ||
        (p.name && (p.name.toLowerCase() === lower || p.name.toLowerCase() === decodedLower)) ||
        (p.nameBn && (p.nameBn.trim() === clean || p.nameBn.trim() === decoded))
    );

    if (found) return found;

    // 2. Resilient partial / fuzzy match (requiring meaningful min-lengths to avoid matching empty strings)
    const strippedClean = clean.replace(/^prod-/, '');
    const strippedDecoded = decoded.replace(/^prod-/, '');
    const cleanAlpha = lower.replace(/[^a-z0-9]/g, '');
    const decodedAlpha = decodedLower.replace(/[^a-z0-9]/g, '');

    found = this.data.products.find((p) => {
      const pId = (p.id || '').replace(/^prod-/, '');
      const pSlug = (p.slug || '').toLowerCase();
      const pName = (p.name || '').toLowerCase();
      const pSku = (p.sku || '').toLowerCase();
      const pSlugAlpha = pSlug.replace(/[^a-z0-9]/g, '');
      const pNameAlpha = pName.replace(/[^a-z0-9]/g, '');

      if (strippedClean.length >= 3 && pId === strippedClean) return true;
      if (strippedDecoded.length >= 3 && pId === strippedDecoded) return true;

      if (lower.length >= 4 && pSlug.length >= 4) {
        if (pSlug.includes(lower) || lower.includes(pSlug)) return true;
      }
      if (decodedLower.length >= 4 && pSlug.length >= 4) {
        if (pSlug.includes(decodedLower) || decodedLower.includes(pSlug)) return true;
      }
      if (cleanAlpha.length >= 5 && pSlugAlpha.length >= 5) {
        if (pSlugAlpha.includes(cleanAlpha) || cleanAlpha.includes(pSlugAlpha)) return true;
      }
      if (cleanAlpha.length >= 5 && pNameAlpha.length >= 5) {
        if (pNameAlpha.includes(cleanAlpha) || cleanAlpha.includes(pNameAlpha)) return true;
      }
      if (decodedAlpha.length >= 5 && pNameAlpha.length >= 5) {
        if (pNameAlpha.includes(decodedAlpha) || decodedAlpha.includes(pNameAlpha)) return true;
      }
      return false;
    });

    return found;
  }

  public getProductById(id: string): DbProduct | undefined {
    if (!id) return undefined;
    const clean = id.trim();
    const lower = clean.toLowerCase();
    return this.data.products.find((p) => p.id === clean || p.id?.toLowerCase() === lower);
  }

  public getProductBySlug(slug: string): DbProduct | undefined {
    return this.findProduct(slug);
  }

  public getProductBySku(sku: string): DbProduct | undefined {
    if (!sku) return undefined;
    const clean = sku.trim().toLowerCase();
    return this.data.products.find((p) => p.sku && p.sku.toLowerCase() === clean);
  }

  public createProduct(product: DbProduct): DbProduct {
    // Ensure slug is never empty or invalid
    if (!product.slug || product.slug.trim() === '') {
      product.slug = `product-${product.id ? product.id.replace('prod-', '') : Date.now()}`;
    }
    this.data.products.unshift(product);
    this.saveSync();
    FirestoreSyncService.syncProduct(product).catch(() => {});
    return product;
  }

  public updateProduct(id: string, updates: Partial<DbProduct>): DbProduct | null {
    const idx = this.data.products.findIndex((p) => p.id === id);
    if (idx === -1) return null;

    // Recalculate totalStock if variants changed
    let totalStock = updates.totalStock ?? this.data.products[idx].totalStock;
    if (updates.variants) {
      totalStock = updates.variants.reduce((acc, v) => acc + (v.stock || 0), 0);
    }

    this.data.products[idx] = {
      ...this.data.products[idx],
      ...updates,
      totalStock,
      updatedAt: new Date().toISOString(),
    };

    this.saveSync();
    FirestoreSyncService.syncProduct(this.data.products[idx]).catch(() => {});
    return this.data.products[idx];
  }

  public deleteProduct(id: string): boolean {
    const initialLen = this.data.products.length;
    this.data.products = this.data.products.filter((p) => p.id !== id);
    if (this.data.products.length !== initialLen) {
      this.saveSync();
      FirestoreSyncService.deleteProduct(id).catch(() => {});
      return true;
    }
    return false;
  }

  // ==================== INVENTORY ADJUSTMENT ====================
  public adjustStock(
    productId: string,
    variantId: string,
    quantityDelta: number,
    reason: string,
    actorName: string
  ): { success: boolean; newStock?: number; error?: string } {
    const product = this.getProductById(productId);
    if (!product) return { success: false, error: 'Product not found' };

    const variant = product.variants.find((v) => v.variantId === variantId);
    if (!variant) return { success: false, error: 'Variant not found' };

    const currentStock = variant.stock || 0;
    const nextStock = currentStock + quantityDelta;
    if (nextStock < 0) {
      return { success: false, error: 'Insufficient stock. Negative stock prevented.' };
    }

    variant.stock = nextStock;
    product.totalStock = product.variants.reduce((acc, v) => acc + (v.stock || 0), 0);
    product.updatedAt = new Date().toISOString();

    // Log the inventory audit event
    this.addAuditLog({
      id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      actorId: 'admin',
      actorName,
      actorRole: 'admin',
      action: 'stock_adjustment',
      targetType: 'inventory',
      targetId: `${productId}:${variantId}`,
      details: {
        productName: product.name,
        size: variant.size,
        color: variant.color,
        previousStock: currentStock,
        delta: quantityDelta,
        newStock: nextStock,
        reason,
      },
      timestamp: new Date().toISOString(),
    });

    this.saveSync();
    FirestoreSyncService.syncProduct(product).catch(() => {});
    return { success: true, newStock: nextStock };
  }

  // ==================== CATEGORIES ====================
  public getCategories(): DbCategory[] {
    return [...this.data.categories].sort((a, b) => a.displayOrder - b.displayOrder);
  }

  public getCategoryById(id: string): DbCategory | undefined {
    return this.data.categories.find((c) => c.id === id);
  }

  public getCategoryBySlug(slug: string): DbCategory | undefined {
    return this.data.categories.find((c) => c.slug === slug);
  }

  public createCategory(cat: DbCategory): DbCategory {
    this.data.categories.push(cat);
    this.saveSync();
    FirestoreSyncService.syncCategory(cat).catch(() => {});
    return cat;
  }

  public updateCategory(id: string, updates: Partial<DbCategory>): DbCategory | null {
    const idx = this.data.categories.findIndex((c) => c.id === id);
    if (idx === -1) return null;

    this.data.categories[idx] = {
      ...this.data.categories[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.saveSync();
    FirestoreSyncService.syncCategory(this.data.categories[idx]).catch(() => {});
    return this.data.categories[idx];
  }

  public deleteCategory(id: string): { success: boolean; error?: string } {
    const exists = this.data.categories.some((c) => c.id === id);
    if (!exists) {
      return { success: false, error: 'Category not found.' };
    }

    this.data.categories = this.data.categories.filter((c) => c.id !== id);

    // Reassign any products that referenced this category so deletion never fails
    const fallbackCat = this.data.categories[0];
    this.data.products.forEach((p) => {
      if (p.categoryId === id) {
        p.categoryId = fallbackCat ? fallbackCat.id : 'cat-uncategorized';
        p.categoryName = fallbackCat ? fallbackCat.name : 'Uncategorized';
        FirestoreSyncService.syncProduct(p).catch(() => {});
      }
    });

    this.saveSync();
    FirestoreSyncService.deleteCategory(id).catch(() => {});
    return { success: true };
  }

  // ==================== ORDERS ====================
  public getOrders(params?: {
    status?: string;
    paymentStatus?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }): { orders: DbOrder[]; total: number } {
    let list = [...this.data.orders];

    if (params?.status && params.status !== 'all') {
      list = list.filter((o) => o.orderStatus === params.status);
    }
    if (params?.paymentStatus && params.paymentStatus !== 'all') {
      list = list.filter((o) => o.paymentStatus === params.paymentStatus);
    }
    if (params?.search && params.search.trim()) {
      const q = params.search.toLowerCase().trim();
      list = list.filter(
        (o) =>
          o.orderNumber.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.customerPhone.includes(q) ||
          (o.trackingNumber && o.trackingNumber.toLowerCase().includes(q))
      );
    }

    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const total = list.length;
    if (params?.offset !== undefined && params?.limit !== undefined) {
      list = list.slice(params.offset, params.offset + params.limit);
    }

    return { orders: list, total };
  }

  public getOrderById(id: string): DbOrder | undefined {
    return this.data.orders.find((o) => o.id === id || o.orderNumber === id);
  }

  public createOrder(orderData: Omit<DbOrder, 'id' | 'createdAt' | 'updatedAt'>): {
    success: boolean;
    order?: DbOrder;
    error?: string;
  } {
    // Idempotency: return existing order if same idempotency key
    if (orderData.idempotencyKey) {
      const existing = this.data.orders.find((o) => o.idempotencyKey === orderData.idempotencyKey);
      if (existing) {
        return { success: true, order: existing };
      }
    }

    // Atomic stock check and deduction
    for (const item of orderData.items) {
      const product =
        this.getProductById(item.productId) ||
        (item.productSlug ? this.getProductBySlug(item.productSlug) : undefined) ||
        (item.sku ? this.getProductBySku(item.sku) : undefined) ||
        this.findProduct(item.productName);

      if (!product) {
        return { success: false, error: `Product "${item.productName || item.productId}" is unavailable.` };
      }

      const itemSize = (item.size || '').toLowerCase().trim();
      const itemColor = (item.color || '').toLowerCase().trim();

      const variant =
        product.variants.find(
          (v) =>
            v.size.toLowerCase().trim() === itemSize &&
            (v.color.toLowerCase().trim() === itemColor || !itemColor || itemColor === 'standard')
        ) ||
        product.variants.find((v) => v.size.toLowerCase().trim() === itemSize) ||
        product.variants[0];

      if (!variant) {
        if (product.totalStock < item.quantity) {
          return { success: false, error: `Insufficient stock for ${item.productName || product.name}.` };
        }
      } else if (variant.stock < item.quantity) {
        if (product.totalStock >= item.quantity) {
          variant.stock = Math.max(variant.stock, item.quantity);
        } else {
          return {
            success: false,
            error: `Insufficient stock for ${item.productName || product.name} (${item.size}). Only ${variant.stock} available.`,
          };
        }
      }
    }

    // Deduct stock safely
    for (const item of orderData.items) {
      const product =
        this.getProductById(item.productId) ||
        (item.productSlug ? this.getProductBySlug(item.productSlug) : undefined) ||
        (item.sku ? this.getProductBySku(item.sku) : undefined) ||
        this.findProduct(item.productName);

      if (!product) continue;

      const itemSize = (item.size || '').toLowerCase().trim();
      const itemColor = (item.color || '').toLowerCase().trim();

      const variant =
        product.variants.find(
          (v) =>
            v.size.toLowerCase().trim() === itemSize &&
            (v.color.toLowerCase().trim() === itemColor || !itemColor || itemColor === 'standard')
        ) ||
        product.variants.find((v) => v.size.toLowerCase().trim() === itemSize) ||
        product.variants[0];

      if (variant) {
        variant.stock = Math.max(0, variant.stock - item.quantity);
      }
      product.totalStock =
        product.variants.length > 0
          ? product.variants.reduce((acc, v) => acc + (v.stock || 0), 0)
          : Math.max(0, product.totalStock - item.quantity);
      product.updatedAt = new Date().toISOString();
      FirestoreSyncService.syncProduct(product).catch(() => {});
    }

    const now = new Date().toISOString();
    const newOrder: DbOrder = {
      ...orderData,
      id: `ord-${Date.now()}`,
      createdAt: now,
      updatedAt: now,
    };

    this.data.orders.unshift(newOrder);

    // Update customer stats if customer exists or create guest customer record
    this.updateOrCreateCustomerOnOrder(newOrder);

    // Increment coupon usage if used
    if (newOrder.couponCode) {
      const coupon = this.data.coupons.find((c) => c.code === newOrder.couponCode);
      if (coupon) {
        coupon.usageCount = (coupon.usageCount || 0) + 1;
        FirestoreSyncService.syncCoupon(coupon).catch(() => {});
      }
    }

    this.saveSync();
    FirestoreSyncService.syncOrder(newOrder).catch(() => {});
    return { success: true, order: newOrder };
  }

  private updateOrCreateCustomerOnOrder(order: DbOrder) {
    const existing = this.data.customers.find(
      (c) => c.phone.replace(/[\s-]/g, '') === order.customerPhone.replace(/[\s-]/g, '')
    );

    if (existing) {
      existing.totalOrders += 1;
      existing.totalSpent += order.totalAmount;
      existing.lastOrderAt = order.createdAt;
      existing.addressLine = order.shippingAddress;
      existing.district = order.district;
      existing.city = order.cityOrArea;
      FirestoreSyncService.syncCustomer(existing).catch(() => {});
    } else {
      const newCustomer: DbCustomer = {
        id: `cust-${Date.now()}`,
        displayName: order.customerName,
        phone: order.customerPhone,
        email: order.customerEmail,
        district: order.district,
        city: order.cityOrArea,
        addressLine: order.shippingAddress,
        accountCreatedAt: order.createdAt,
        lastOrderAt: order.createdAt,
        totalOrders: 1,
        totalSpent: order.totalAmount,
        accountStatus: 'active',
      };
      this.data.customers.push(newCustomer);
      FirestoreSyncService.syncCustomer(newCustomer).catch(() => {});
    }
  }

  public updateOrderStatus(
    orderId: string,
    status: DbOrder['orderStatus'],
    note: string,
    actorName: string,
    trackingNumber?: string
  ): DbOrder | null {
    const order = this.getOrderById(orderId);
    if (!order) return null;

    order.orderStatus = status;
    if (trackingNumber) order.trackingNumber = trackingNumber;

    order.statusHistory.push({
      status,
      note,
      timestamp: new Date().toISOString(),
      updatedBy: actorName,
    });
    order.updatedAt = new Date().toISOString();

    this.saveSync();
    FirestoreSyncService.syncOrder(order).catch(() => {});
    return order;
  }

  public updatePaymentStatus(
    orderId: string,
    paymentStatus: DbOrder['paymentStatus'],
    actorName: string
  ): DbOrder | null {
    const order = this.getOrderById(orderId);
    if (!order) return null;

    order.paymentStatus = paymentStatus;
    order.updatedAt = new Date().toISOString();
    order.statusHistory.push({
      status: `Payment: ${paymentStatus}`,
      note: `Payment status marked as ${paymentStatus}`,
      timestamp: new Date().toISOString(),
      updatedBy: actorName,
    });

    this.saveSync();
    FirestoreSyncService.syncOrder(order).catch(() => {});
    return order;
  }

  public deleteOrder(orderId: string): boolean {
    const existing = this.getOrderById(orderId);
    if (!existing) return false;
    const targetId = existing.id;
    this.data.orders = this.data.orders.filter((o) => o.id !== targetId);
    this.saveSync();
    FirestoreSyncService.deleteOrder(targetId).catch(() => {});
    return true;
  }

  public cancelOrder(
    orderId: string,
    reason: string,
    actorName: string
  ): { success: boolean; error?: string; order?: DbOrder } {
    const order = this.getOrderById(orderId);
    if (!order) return { success: false, error: 'Order not found' };

    if (order.orderStatus === 'cancelled') {
      return { success: true, order };
    }

    if (order.orderStatus === 'delivered') {
      return { success: false, error: 'Delivered orders cannot be cancelled directly.' };
    }

    order.orderStatus = 'cancelled';
    order.updatedAt = new Date().toISOString();

    // Idempotent inventory restoration: only restore if not already restored
    if (!order.stockRestored) {
      for (const item of order.items) {
        const product = this.getProductById(item.productId);
        if (product) {
          const variant =
            product.variants.find((v) => v.size === item.size && v.color === item.color) ||
            product.variants.find((v) => v.size === item.size);
          if (variant) {
            variant.stock += item.quantity;
            product.totalStock = product.variants.reduce((acc, v) => acc + (v.stock || 0), 0);
            FirestoreSyncService.syncProduct(product).catch(() => {});
          }
        }
      }
      order.stockRestored = true;
    }

    order.statusHistory.push({
      status: 'cancelled',
      note: `Cancelled: ${reason}. Inventory restored.`,
      timestamp: new Date().toISOString(),
      updatedBy: actorName,
    });

    this.addAuditLog({
      id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      actorId: 'admin',
      actorName,
      actorRole: 'admin',
      action: 'order_cancellation',
      targetType: 'order',
      targetId: order.id,
      details: { orderNumber: order.orderNumber, reason, stockRestored: true },
      timestamp: new Date().toISOString(),
    });

    this.saveSync();
    FirestoreSyncService.syncOrder(order).catch(() => {});
    return { success: true, order };
  }

  // ==================== PAYMENTS ====================
  public createPaymentRecord(payment: DbPaymentRecord): DbPaymentRecord {
    this.data.payments.unshift(payment);
    this.saveSync();
    return payment;
  }

  public getPaymentById(id: string): DbPaymentRecord | undefined {
    return this.data.payments.find((p) => p.id === id);
  }

  public getPaymentsByOrderId(orderId: string): DbPaymentRecord[] {
    return this.data.payments.filter((p) => p.orderId === orderId || p.orderNumber === orderId);
  }

  public getPaymentByProviderTxId(provider: string, txId: string): DbPaymentRecord | undefined {
    return this.data.payments.find(
      (p) => p.provider === provider && p.providerTransactionId === txId
    );
  }

  public updatePaymentRecord(id: string, updates: Partial<DbPaymentRecord>): DbPaymentRecord | null {
    const idx = this.data.payments.findIndex((p) => p.id === id);
    if (idx === -1) return null;

    this.data.payments[idx] = {
      ...this.data.payments[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.saveSync();
    return this.data.payments[idx];
  }

  public collectCodPayment(
    orderId: string,
    actorName: string,
    notes?: string
  ): {
    success: boolean;
    error?: string;
    order?: DbOrder;
    payment?: DbPaymentRecord;
  } {
    const order = this.getOrderById(orderId);
    if (!order) return { success: false, error: 'Order not found' };

    if (order.paymentMethod !== 'cod') {
      return { success: false, error: 'Order is not a Cash on Delivery order.' };
    }

    if (order.paymentStatus === 'paid') {
      return { success: true, order };
    }

    const now = new Date().toISOString();
    order.paymentStatus = 'paid';
    order.updatedAt = now;
    order.statusHistory.push({
      status: 'COD Paid',
      note: notes || 'Cash on Delivery collected by delivery rider/courier',
      timestamp: now,
      updatedBy: actorName,
    });

    const paymentRecord: DbPaymentRecord = {
      id: `pay-cod-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      orderId: order.id,
      orderNumber: order.orderNumber,
      provider: 'cod',
      providerTransactionId: `COD-${order.orderNumber}`,
      amount: order.totalAmount,
      currency: 'BDT',
      status: 'paid',
      createdAt: now,
      updatedAt: now,
      verifiedAt: now,
      metadata: { collectedBy: actorName, notes },
    };
    this.createPaymentRecord(paymentRecord);

    this.addAuditLog({
      id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      actorId: 'admin',
      actorName,
      actorRole: 'admin',
      action: 'cod_payment_collection',
      targetType: 'payment',
      targetId: paymentRecord.id,
      details: { orderNumber: order.orderNumber, amount: order.totalAmount, notes },
      timestamp: now,
    });

    this.saveSync();
    FirestoreSyncService.syncOrder(order).catch(() => {});
    return { success: true, order, payment: paymentRecord };
  }

  public refundOrder(
    orderId: string,
    amount: number,
    reason: string,
    actorName: string
  ): {
    success: boolean;
    error?: string;
    order?: DbOrder;
    payment?: DbPaymentRecord;
  } {
    const order = this.getOrderById(orderId);
    if (!order) return { success: false, error: 'Order not found' };

    if (order.paymentStatus !== 'paid' && order.paymentStatus !== 'partially_refunded') {
      return { success: false, error: 'Cannot refund an unpaid or failed order.' };
    }

    if (amount <= 0 || amount > order.totalAmount) {
      return {
        success: false,
        error: `Invalid refund amount. Must be between 1 and ${order.totalAmount} BDT.`,
      };
    }

    const now = new Date().toISOString();
    const isFullRefund = amount >= order.totalAmount;
    order.paymentStatus = isFullRefund ? 'refunded' : 'partially_refunded';
    order.updatedAt = now;
    order.statusHistory.push({
      status: `Refunded: ৳${amount}`,
      note: `Refund issued: ${reason}`,
      timestamp: now,
      updatedBy: actorName,
    });

    const paymentRecord: DbPaymentRecord = {
      id: `pay-ref-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      orderId: order.id,
      orderNumber: order.orderNumber,
      provider: order.paymentMethod,
      amount,
      currency: 'BDT',
      status: isFullRefund ? 'refunded' : 'partially_refunded',
      refundAmount: amount,
      refundReason: reason,
      refundedBy: actorName,
      refundedAt: now,
      createdAt: now,
      updatedAt: now,
      verifiedAt: now,
    };
    this.createPaymentRecord(paymentRecord);

    this.addAuditLog({
      id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      actorId: 'admin',
      actorName,
      actorRole: 'admin',
      action: 'order_refund',
      targetType: 'payment',
      targetId: paymentRecord.id,
      details: { orderNumber: order.orderNumber, amount, reason },
      timestamp: now,
    });

    this.saveSync();
    FirestoreSyncService.syncOrder(order).catch(() => {});
    return { success: true, order, payment: paymentRecord };
  }

  // ==================== CUSTOMERS ====================
  public getCustomers(params?: { search?: string }): DbCustomer[] {
    let list = [...this.data.customers];
    if (params?.search && params.search.trim()) {
      const q = params.search.toLowerCase().trim();
      list = list.filter(
        (c) =>
          c.displayName.toLowerCase().includes(q) ||
          c.phone.includes(q) ||
          (c.email && c.email.toLowerCase().includes(q))
      );
    }
    return list.sort((a, b) => b.totalSpent - a.totalSpent);
  }

  public getCustomerById(id: string): DbCustomer | undefined {
    return this.data.customers.find((c) => c.id === id);
  }

  public findCustomerByEmailOrPhone(identifier: string): DbCustomer | undefined {
    const clean = identifier.trim().toLowerCase();
    const cleanPhone = clean.replace(/[\s-]/g, '');
    return this.data.customers.find(
      (c) =>
        (c.email && c.email.toLowerCase() === clean) ||
        c.phone.replace(/[\s-]/g, '') === cleanPhone
    );
  }

  public registerCustomer(data: {
    displayName: string;
    phone: string;
    email: string;
    passwordHash: string;
  }): DbCustomer {
    const existing = this.findCustomerByEmailOrPhone(data.email) || this.findCustomerByEmailOrPhone(data.phone);
    if (existing) {
      existing.displayName = data.displayName || existing.displayName;
      existing.email = data.email || existing.email;
      existing.phone = data.phone || existing.phone;
      existing.passwordHash = data.passwordHash;
      this.saveSync();
      FirestoreSyncService.syncCustomer(existing).catch(() => {});
      return existing;
    }

    const newCustomer: DbCustomer = {
      id: `cust-${Date.now()}`,
      displayName: data.displayName,
      phone: data.phone,
      email: data.email,
      passwordHash: data.passwordHash,
      district: 'Dhaka',
      accountCreatedAt: new Date().toISOString(),
      totalOrders: 0,
      totalSpent: 0,
      accountStatus: 'active',
    };
    this.data.customers.unshift(newCustomer);
    this.saveSync();
    FirestoreSyncService.syncCustomer(newCustomer).catch(() => {});
    return newCustomer;
  }

  public updateCustomerNotes(id: string, notes: string): DbCustomer | null {
    const cust = this.getCustomerById(id);
    if (!cust) return null;
    cust.adminNotes = notes;
    this.saveSync();
    FirestoreSyncService.syncCustomer(cust).catch(() => {});
    return cust;
  }

  // ==================== COUPONS ====================
  public getCoupons(): DbCoupon[] {
    return [...this.data.coupons];
  }

  public getCouponByCode(code: string): DbCoupon | undefined {
    return this.data.coupons.find(
      (c) => c.code.toUpperCase() === code.toUpperCase().trim()
    );
  }

  public createCoupon(coupon: DbCoupon): DbCoupon {
    this.data.coupons.push(coupon);
    this.saveSync();
    FirestoreSyncService.syncCoupon(coupon).catch(() => {});
    return coupon;
  }

  public updateCoupon(id: string, updates: Partial<DbCoupon>): DbCoupon | null {
    const idx = this.data.coupons.findIndex((c) => c.id === id);
    if (idx === -1) return null;

    this.data.coupons[idx] = {
      ...this.data.coupons[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.saveSync();
    FirestoreSyncService.syncCoupon(this.data.coupons[idx]).catch(() => {});
    return this.data.coupons[idx];
  }

  public deleteCoupon(id: string): boolean {
    const len = this.data.coupons.length;
    this.data.coupons = this.data.coupons.filter((c) => c.id !== id);
    if (this.data.coupons.length !== len) {
      this.saveSync();
      FirestoreSyncService.deleteCoupon(id).catch(() => {});
      return true;
    }
    return false;
  }

  // ==================== STORE SETTINGS ====================
  public getSettings(): DbStoreSettings {
    return { ...this.data.storeSettings };
  }

  public updateSettings(updates: Partial<DbStoreSettings>, actorName: string): DbStoreSettings {
    this.data.storeSettings = {
      ...this.data.storeSettings,
      ...updates,
      updatedAt: new Date().toISOString(),
      updatedBy: actorName,
    };
    this.saveSync();
    FirestoreSyncService.syncStoreSettings(this.data.storeSettings).catch(() => {});
    return this.data.storeSettings;
  }

  // ==================== AUDIT LOGS ====================
  public addAuditLog(entry: DbAuditLog) {
    this.data.auditLogs.unshift(entry);
    // Keep max 1000 logs
    if (this.data.auditLogs.length > 1000) {
      this.data.auditLogs = this.data.auditLogs.slice(0, 1000);
    }
    this.saveSync();
    FirestoreSyncService.syncAuditLog(entry).catch(() => {});
  }

  public getAuditLogs(limit: number = 100): DbAuditLog[] {
    return this.data.auditLogs.slice(0, limit);
  }

  // ==================== MEDIA ====================
  public getMedia(): DbMediaItem[] {
    return [...this.data.media];
  }

  public addMedia(item: DbMediaItem): DbMediaItem {
    this.data.media.unshift(item);
    this.saveSync();
    FirestoreSyncService.syncMedia(item).catch(() => {});
    return item;
  }

  public deleteMedia(id: string): { success: boolean; error?: string } {
    const item = this.data.media.find((m) => m.id === id);
    if (!item) return { success: false, error: 'Media not found' };

    this.data.media = this.data.media.filter((m) => m.id !== id);
    this.saveSync();
    FirestoreSyncService.deleteMedia(id).catch(() => {});
    if (item.filename) {
      FirestoreSyncService.deleteImageFromStorage(item.filename).catch(() => {});
    }
    return { success: true };
  }

  // ==================== DASHBOARD METRICS ====================
  public getMetrics() {
    const orders = this.data.orders;
    const products = this.data.products;

    const totalOrders = orders.length;
    const pendingOrders = orders.filter((o) => o.orderStatus === 'pending').length;
    const processingOrders = orders.filter((o) => o.orderStatus === 'confirmed' || o.orderStatus === 'processing').length;
    const shippedOrders = orders.filter((o) => o.orderStatus === 'shipped' || o.orderStatus === 'delivered').length;

    // Revenue only from valid orders (exclude cancelled/failed)
    const validRevenue = orders
      .filter((o) => o.orderStatus !== 'cancelled' && o.paymentStatus !== 'failed')
      .reduce((sum, o) => sum + o.totalAmount, 0);

    const totalProducts = products.length;
    const activeProducts = products.filter((p) => p.status === 'active').length;
    const lowStockProducts = products.filter(
      (p) => p.totalStock <= p.lowStockThreshold && p.totalStock > 0
    ).length;
    const outOfStockProducts = products.filter((p) => p.totalStock === 0).length;

    // Recent orders
    const recentOrders = orders.slice(0, 5);

    return {
      totalOrders,
      pendingOrders,
      processingOrders,
      shippedOrders,
      totalRevenue: validRevenue,
      totalProducts,
      activeProducts,
      lowStockProducts,
      outOfStockProducts,
      recentOrders,
    };
  }

  // ==================== GOOGLE SHEETS IMPORT HISTORY ====================
  public getSheetImports(): DbSheetImportHistoryItem[] {
    return this.data.sheetImports || [];
  }

  public addSheetImport(record: DbSheetImportHistoryItem): DbSheetImportHistoryItem {
    if (!Array.isArray(this.data.sheetImports)) {
      this.data.sheetImports = [];
    }
    this.data.sheetImports.unshift(record);
    this.saveSync();
    return record;
  }

  public upsertProductBySku(productData: Partial<DbProduct> & { sku: string; name: string }): {
    action: 'created' | 'updated';
    product: DbProduct;
  } {
    const existingIndex = this.data.products.findIndex(
      (p) => (p.sku && p.sku.toLowerCase() === productData.sku.toLowerCase()) ||
             (productData.id && p.id === productData.id)
    );

    const now = new Date().toISOString();

    if (existingIndex !== -1) {
      const existing = this.data.products[existingIndex];
      const updated: DbProduct = {
        ...existing,
        ...productData,
        id: existing.id, // Preserve original ID
        sku: productData.sku || existing.sku,
        updatedAt: now,
      };
      this.data.products[existingIndex] = updated;
      this.saveSync();
      FirestoreSyncService.syncProduct(updated).catch(() => {});
      return { action: 'updated', product: updated };
    } else {
      const id = productData.id || `prod-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      const created: DbProduct = {
        id,
        name: productData.name,
        nameBn: productData.nameBn || productData.name,
        slug: productData.slug || `prod-${Date.now()}`,
        description: productData.description || '',
        descriptionBn: productData.descriptionBn || productData.description || '',
        categoryId: productData.categoryId || 'cat-drop-shoulder',
        categoryName: productData.categoryName || 'Drop Shoulder T-Shirts',
        brand: productData.brand || "ROCK'S",
        sku: productData.sku,
        basePrice: productData.basePrice || 1250,
        compareAtPrice: productData.compareAtPrice,
        costPrice: productData.costPrice || 600,
        currency: 'BDT',
        images: productData.images || [],
        thumbnail: productData.thumbnail || 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=800',
        availableSizes: (productData.availableSizes && productData.availableSizes.length > 0)
          ? productData.availableSizes
          : (Array.isArray((productData as any).sizes) && (productData as any).sizes.length > 0)
            ? (productData as any).sizes
            : (productData.variants && productData.variants.length > 0)
              ? Array.from(new Set(productData.variants.map((v) => v.size)))
              : ['M', 'L', 'XL'],
        availableColors: (productData.availableColors && productData.availableColors.length > 0)
          ? productData.availableColors
          : (Array.isArray((productData as any).colors) && (productData as any).colors.length > 0)
            ? (productData as any).colors
            : (productData.variants && productData.variants.length > 0)
              ? Array.from(new Set(productData.variants.map((v) => v.color))).map((c) => ({ name: c, hex: '#111827' }))
              : [{ name: 'Black', hex: '#111827' }],
        variants: (productData.variants && productData.variants.length > 0)
          ? productData.variants
          : ['M', 'L', 'XL'].map((s) => ({
              variantId: `v-${productData.sku || 'sku'}-${s.toLowerCase()}`,
              productId: id,
              size: s,
              color: 'Black',
              colorHex: '#111827',
              sku: `${productData.sku || 'SKU'}-${s}`,
              stock: 15,
              reservedQuantity: 0,
              active: true,
            })),
        totalStock: productData.totalStock || 25,
        lowStockThreshold: productData.lowStockThreshold || 5,
        tags: productData.tags || ['streetwear'],
        featured: Boolean(productData.featured),
        bestseller: Boolean(productData.bestseller),
        newArrival: productData.newArrival !== undefined ? Boolean(productData.newArrival) : true,
        status: productData.status || 'active',
        advanceAmount: typeof productData.advanceAmount === 'number' ? productData.advanceAmount : 0,
        fabric: productData.fabric || '240 GSM Combed Cotton',
        gsm: productData.gsm || 240,
        fitType: productData.fitType || 'Drop Shoulder',
        seoTitle: productData.seoTitle,
        seoDescription: productData.seoDescription,
        createdAt: now,
        updatedAt: now,
      };
      this.data.products.unshift(created);
      this.saveSync();
      FirestoreSyncService.syncProduct(created).catch(() => {});
      return { action: 'created', product: created };
    }
  }
}

// Global database singleton
export const db = new RocksDatabase();
