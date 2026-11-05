/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AdminRole, DbCategory, DbCoupon, DbCustomer, DbMediaItem, DbOrder, DbProduct, DbReview, DbStoreSettings, DbHomepageSettings, EnrichedCategory, ResolvedHomepageData, ReviewStatus } from '../server/db/types';

const API_BASE = '/api';

function getAuthHeaders(): HeadersInit {
  const token = localStorage.getItem('rocks_admin_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function parseJsonOrRedirect(res: Response) {
  if (res.status === 401) {
    localStorage.removeItem('rocks_admin_token');
    if (typeof window !== 'undefined' && !window.location.pathname.includes('/admin/login')) {
      window.location.href = '/admin/login';
    }
  }
  const text = await res.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return {
      success: false,
      error: `Server error (${res.status}): ${text.slice(0, 140) || res.statusText || 'Unexpected response'}`,
    };
  }
}

export class AdminService {
  // ==================== AUTH ====================
  static async login(email: string, password: string) {
    const res = await fetch(`${API_BASE}/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Login failed');
    }
    localStorage.setItem('rocks_admin_token', data.token);
    return data;
  }

  static logout() {
    localStorage.removeItem('rocks_admin_token');
  }

  static async getMe() {
    const res = await fetch(`${API_BASE}/admin/me`, {
      headers: getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Session expired');
    }
    return data.user;
  }

  // ==================== METRICS ====================
  static async getMetrics() {
    const res = await fetch(`${API_BASE}/metrics`, {
      headers: getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load metrics');
    return data.metrics;
  }

  // ==================== PRODUCTS ====================
  static async getProducts(params?: Record<string, string>) {
    const q = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/products/admin/all?${q}`, {
      headers: getAuthHeaders(),
    });
    const data = await parseJsonOrRedirect(res);
    if (!res.ok || data.success === false) {
      throw new Error(data.error || 'Failed to load products');
    }
    return data;
  }

  static async getProductById(id: string): Promise<DbProduct> {
    const res = await fetch(`${API_BASE}/products/admin/${encodeURIComponent(id)}`, {
      headers: getAuthHeaders(),
    });
    const data = await parseJsonOrRedirect(res);
    if (!res.ok || data.success === false || !data.product) {
      throw new Error(data.error || `Failed to load product (${res.status})`);
    }
    return data.product as DbProduct;
  }

  static async createProduct(productData: Partial<DbProduct>) {
    const res = await fetch(`${API_BASE}/products/admin/create`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(productData),
    });
    const data = await parseJsonOrRedirect(res);
    if (!res.ok || data.success === false) {
      throw new Error(data.error || 'Failed to create product');
    }
    return data.product;
  }

  static async updateProduct(id: string, updates: Partial<DbProduct>) {
    const res = await fetch(`${API_BASE}/products/admin/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(updates),
    });
    const data = await parseJsonOrRedirect(res);
    if (!res.ok || data.success === false) {
      throw new Error(data.error || 'Failed to update product');
    }
    return data.product;
  }

  static async deleteProduct(id: string) {
    const res = await fetch(`${API_BASE}/products/admin/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    const data = await parseJsonOrRedirect(res);
    if (!res.ok || data.success === false) {
      throw new Error(data.error || 'Failed to delete product');
    }
    return data;
  }

  static async analyzeProductWithAi(params: {
    imageUrl?: string;
    imageBase64?: string;
    mimeType?: string;
    notes?: string;
  }) {
    const res = await fetch(`${API_BASE}/products/admin/ai-analyze`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(params),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to analyze product with AI');
    }
    return data.analysis;
  }

  // ==================== CATEGORIES ====================
  static async getCategories(): Promise<EnrichedCategory[]> {
    const res = await fetch(`${API_BASE}/categories/admin/all`, {
      headers: getAuthHeaders(),
    });
    const data = await parseJsonOrRedirect(res);
    if (!res.ok || data.success === false) throw new Error(data.error || 'Failed to load categories');
    return data.categories as EnrichedCategory[];
  }

  static async createCategory(cat: Partial<DbCategory>): Promise<EnrichedCategory> {
    const res = await fetch(`${API_BASE}/categories/admin/create`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(cat),
    });
    const data = await parseJsonOrRedirect(res);
    if (!res.ok || data.success === false) throw new Error(data.error || 'Failed to create category');
    return data.category as EnrichedCategory;
  }

  static async updateCategory(id: string, updates: Partial<DbCategory>): Promise<EnrichedCategory> {
    const res = await fetch(`${API_BASE}/categories/admin/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(updates),
    });
    const data = await parseJsonOrRedirect(res);
    if (!res.ok || data.success === false) throw new Error(data.error || 'Failed to update category');
    return data.category as EnrichedCategory;
  }

  static async reorderCategories(orderedIds: string[]): Promise<EnrichedCategory[]> {
    const res = await fetch(`${API_BASE}/categories/admin/reorder`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ orderedIds }),
    });
    const data = await parseJsonOrRedirect(res);
    if (!res.ok || data.success === false) throw new Error(data.error || 'Failed to reorder categories');
    return data.categories as EnrichedCategory[];
  }

  static async deleteCategory(id: string) {
    const res = await fetch(`${API_BASE}/categories/admin/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    const data = await parseJsonOrRedirect(res);
    if (!res.ok) throw new Error(data.error || 'Failed to delete category');
    return data;
  }

  // ==================== INVENTORY ====================
  static async getInventory(params?: { search?: string; lowStockOnly?: boolean }) {
    const q = new URLSearchParams({
      ...(params?.search ? { search: params.search } : {}),
      ...(params?.lowStockOnly ? { lowStockOnly: 'true' } : {}),
    }).toString();
    const res = await fetch(`${API_BASE}/inventory?${q}`, {
      headers: getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load inventory');
    return data.items;
  }

  static async adjustStock(productId: string, variantId: string, quantityDelta: number, reason: string) {
    const res = await fetch(`${API_BASE}/inventory/adjust`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ productId, variantId, quantityDelta, reason }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to adjust stock');
    return data;
  }

  // ==================== ORDERS ====================
  static async getOrders(params?: Record<string, string>) {
    const q = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/orders/admin/all?${q}`, {
      headers: getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load orders');
    return data;
  }

  static async getOrder(id: string) {
    const res = await fetch(`${API_BASE}/orders/admin/${id}`, {
      headers: getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load order');
    return data.order as DbOrder;
  }

  static async updateOrderStatus(id: string, status: string, note?: string, trackingNumber?: string) {
    const res = await fetch(`${API_BASE}/orders/admin/${id}/status`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status, note, trackingNumber }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update order status');
    return data.order;
  }

  static async updatePaymentStatus(id: string, paymentStatus: string) {
    const res = await fetch(`${API_BASE}/orders/admin/${id}/payment`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ paymentStatus }),
    });
    const data = await parseJsonOrRedirect(res);
    if (!res.ok) throw new Error(data.error || 'Failed to update payment status');
    return data.order;
  }

  static async deleteOrder(id: string) {
    const res = await fetch(`${API_BASE}/orders/admin/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    const data = await parseJsonOrRedirect(res);
    if (!res.ok) throw new Error(data.error || 'Failed to delete order');
    return data;
  }

  // ==================== CUSTOMERS ====================
  static async getCustomers(params?: { search?: string }) {
    const q = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/customers?${q}`, {
      headers: getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load customers');
    return data.customers as DbCustomer[];
  }

  static async getCustomer(id: string) {
    const res = await fetch(`${API_BASE}/customers/${id}`, {
      headers: getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load customer');
    return data;
  }

  static async updateCustomerNotes(id: string, adminNotes: string) {
    const res = await fetch(`${API_BASE}/customers/${id}/notes`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ adminNotes }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update customer notes');
    return data.customer;
  }

  // ==================== COUPONS ====================
  static async getCoupons() {
    const res = await fetch(`${API_BASE}/coupons/admin/all`, {
      headers: getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load coupons');
    return data.coupons as DbCoupon[];
  }

  static async createCoupon(coupon: Partial<DbCoupon>) {
    const res = await fetch(`${API_BASE}/coupons/admin/create`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(coupon),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to create coupon');
    return data.coupon;
  }

  static async updateCoupon(id: string, updates: Partial<DbCoupon>) {
    const res = await fetch(`${API_BASE}/coupons/admin/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(updates),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update coupon');
    return data.coupon;
  }

  static async deleteCoupon(id: string) {
    const res = await fetch(`${API_BASE}/coupons/admin/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    const data = await parseJsonOrRedirect(res);
    if (!res.ok) throw new Error(data.error || 'Failed to delete coupon');
    return data;
  }

  // ==================== MEDIA ====================
  static async getMedia() {
    const res = await fetch(`${API_BASE}/media`, {
      headers: getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load media');
    return data.media as DbMediaItem[];
  }

  static async uploadMedia(file: File) {
    const token = localStorage.getItem('rocks_admin_token');
    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch(`${API_BASE}/media/upload`, {
      method: 'POST',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: formData,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Upload failed');
    return data.media as DbMediaItem;
  }

  static async uploadMultipleMedia(files: File[]) {
    const token = localStorage.getItem('rocks_admin_token');
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('files', file);
    });

    const res = await fetch(`${API_BASE}/media/upload-multiple`, {
      method: 'POST',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: formData,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Bulk upload failed');
    return data.media as DbMediaItem[];
  }

  static async importFromGoogleDrive(driveUrl: string, fileName?: string) {
    const res = await fetch(`${API_BASE}/media/drive-import`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ driveUrl, fileName }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Drive import failed');
    return data;
  }

  static async deleteMedia(id: string) {
    const res = await fetch(`${API_BASE}/media/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    const data = await parseJsonOrRedirect(res);
    if (!res.ok) throw new Error(data.error || 'Failed to delete media');
    return data;
  }

  // ==================== SETTINGS ====================
  static async getSettings() {
    const res = await fetch(`${API_BASE}/settings/admin/all`, {
      headers: getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load settings');
    return data.settings as DbStoreSettings;
  }

  static async updateSettings(updates: Partial<DbStoreSettings>) {
    const res = await fetch(`${API_BASE}/settings/admin/update`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(updates),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update settings');
    return data.settings;
  }

  // ==================== HOMEPAGE SETTINGS ====================
  static async getHomepageSettings() {
    const res = await fetch(`${API_BASE}/settings/admin/homepage`, {
      headers: getAuthHeaders(),
    });
    const data = await parseJsonOrRedirect(res);
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to load homepage settings');
    }
    return {
      homepage: data.homepage as DbHomepageSettings,
      resolved: data.resolved as ResolvedHomepageData,
    };
  }

  static async updateHomepageSettings(updates: Partial<DbHomepageSettings>) {
    const res = await fetch(`${API_BASE}/settings/admin/homepage`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(updates),
    });
    const data = await parseJsonOrRedirect(res);
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to update homepage settings');
    }
    return {
      homepage: data.homepage as DbHomepageSettings,
      resolved: data.resolved as ResolvedHomepageData,
    };
  }

  // ==================== AUDIT LOGS ====================
  static async getAuditLogs(limit: number = 100) {
    const res = await fetch(`${API_BASE}/audit-logs?limit=${limit}`, {
      headers: getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load audit logs');
    return data.logs;
  }

  // ==================== GOOGLE SHEETS IMPORT ====================
  static async fetchSheetProducts(params: {
    spreadsheetUrl?: string;
    gid?: string;
    csvText?: string;
  }) {
    const res = await fetch(`${API_BASE}/admin/sheets/fetch`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(params),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || data.error || 'Failed to fetch spreadsheet data');
    }
    return data.data;
  }

  static async importSheetProducts(params: {
    rows: any[];
    importPolicy: 'skip_duplicates' | 'update_existing' | 'import_all';
    defaultStatus: 'draft' | 'active';
    spreadsheetUrl?: string;
  }) {
    const res = await fetch(`${API_BASE}/admin/sheets/import`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(params),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || data.error || 'Failed to import products');
    }
    return data;
  }

  static async getSheetImportHistory() {
    const res = await fetch(`${API_BASE}/admin/sheets/history`, {
      headers: getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to load import history');
    }
    return data.history;
  }

  static async getSheetsSyncSettings() {
    const res = await fetch(`${API_BASE}/admin/sheets/settings`, {
      headers: getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to load sync settings');
    }
    return data.settings;
  }

  static async updateSheetsSyncSettings(settings: {
    enabled: boolean;
    spreadsheetUrl: string;
    frequencyHours: number;
    importPolicy: string;
    defaultStatus: string;
  }) {
    const res = await fetch(`${API_BASE}/admin/sheets/settings`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(settings),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to update sync settings');
    }
    return data.settings;
  }

  // ==================== ADMIN PASSWORD CHANGE ====================
  static async changePassword(payload: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) {
    const res = await fetch(`${API_BASE}/admin/change-password`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to update password');
    }
    return data;
  }

  // ==================== GOOGLE SHEETS LIVE ORDER SYNC ====================
  static async testGoogleSheetsOrderWebhook(webhookUrl: string) {
    const res = await fetch(`${API_BASE}/orders/google-sheets/test`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ webhookUrl }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || data.error || 'Webhook test failed');
    }
    return data;
  }

  static async syncAllOrdersToGoogleSheets(webhookUrl?: string) {
    const res = await fetch(`${API_BASE}/orders/google-sheets/sync-all`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ webhookUrl }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || data.error || 'Batch sync failed');
    }
    return data;
  }

  static async getGoogleAppsScriptCode() {
    const res = await fetch(`${API_BASE}/orders/google-sheets/script`, {
      headers: getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error('Failed to retrieve script template');
    }
    return data.scriptCode;
  }

  // ==================== HTML & CSV EXPORTS ====================
  static async downloadStorefrontHtml() {
    const token = localStorage.getItem('rocks_admin_token');
    const res = await fetch(`${API_BASE}/settings/admin/export/html`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error('Failed to generate storefront HTML');
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rocks_shop_full_storefront.html';
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  }

  static async downloadProductsCatalogHtml() {
    const token = localStorage.getItem('rocks_admin_token');
    const res = await fetch(`${API_BASE}/settings/admin/export/products-html`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error('Failed to generate products catalog HTML');
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rocks_shop_products_catalog.html';
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  }

  static async downloadOrdersReportHtml() {
    const token = localStorage.getItem('rocks_admin_token');
    const res = await fetch(`${API_BASE}/settings/admin/export/orders-html`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error('Failed to generate orders report HTML');
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rocks_shop_orders_report.html';
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  }

  static async downloadOrdersCsv() {
    const token = localStorage.getItem('rocks_admin_token');
    const res = await fetch(`${API_BASE}/orders/export/csv`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error('Failed to export orders CSV');
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rocks_shop_orders.csv';
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  }

  // ==================== CUSTOMER REVIEWS ====================
  static async getReviews(params?: { status?: string; productId?: string; search?: string }): Promise<{
    reviews: DbReview[];
    total: number;
    pendingCount: number;
    publishedCount: number;
    hiddenCount: number;
    reviewApprovalRequired: boolean;
  }> {
    const q = new URLSearchParams();
    if (params?.status && params.status !== 'all') q.set('status', params.status);
    if (params?.productId && params.productId !== 'all') q.set('productId', params.productId);
    if (params?.search && params.search.trim()) q.set('search', params.search.trim());

    const res = await fetch(`${API_BASE}/reviews/admin/all?${q.toString()}`, {
      headers: getAuthHeaders(),
    });
    const data = await parseJsonOrRedirect(res);
    if (!res.ok || data.success === false) {
      throw new Error(data.error || 'Failed to load reviews');
    }
    return data;
  }

  static async getPendingReviewsCount(): Promise<{
    pendingCount: number;
    reviewApprovalRequired: boolean;
  }> {
    const res = await fetch(`${API_BASE}/reviews/admin/pending-count`, {
      headers: getAuthHeaders(),
    });
    const data = await parseJsonOrRedirect(res);
    if (!res.ok || data.success === false) {
      throw new Error(data.error || 'Failed to load pending review count');
    }
    return {
      pendingCount: typeof data.pendingCount === 'number' ? data.pendingCount : 0,
      reviewApprovalRequired: data.reviewApprovalRequired !== false,
    };
  }

  static async updateReviewStatus(
    id: string,
    status: ReviewStatus
  ): Promise<{
    review: DbReview;
    averageRating: number;
    reviewCount: number;
  }> {
    const res = await fetch(`${API_BASE}/reviews/admin/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status }),
    });
    const data = await parseJsonOrRedirect(res);
    if (!res.ok || data.success === false) {
      throw new Error(data.error || 'Failed to update review status');
    }
    return data;
  }

  static async deleteReview(id: string): Promise<{
    deleted: boolean;
    productId?: string;
    averageRating: number;
    reviewCount: number;
  }> {
    const res = await fetch(`${API_BASE}/reviews/admin/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    const data = await parseJsonOrRedirect(res);
    if (!res.ok || data.success === false) {
      throw new Error(data.error || 'Failed to delete review');
    }
    return data;
  }

  static async updateReviewApprovalSetting(reviewApprovalRequired: boolean): Promise<{
    reviewApprovalRequired: boolean;
    settings: DbStoreSettings;
  }> {
    const res = await fetch(`${API_BASE}/reviews/admin/approval-setting`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ reviewApprovalRequired }),
    });
    const data = await parseJsonOrRedirect(res);
    if (!res.ok || data.success === false) {
      throw new Error(data.error || 'Failed to update review approval setting');
    }
    return data;
  }

  static async createReviewAsAdmin(payload: {
    productId: string;
    rating: number;
    name: string;
    comment: string;
    phoneOrOrderNumber?: string;
    status?: ReviewStatus;
    createdAt?: string;
  }): Promise<{
    success: boolean;
    review: DbReview;
    averageRating: number;
    reviewCount: number;
    productStats?: {
      averageRating: number;
      reviewCount: number;
    };
  }> {
    const res = await fetch(`${API_BASE}/reviews/admin/create`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await parseJsonOrRedirect(res);
    if (!res.ok || data.success === false) {
      throw new Error(data.error || 'Failed to create review');
    }
    return data;
  }
}

