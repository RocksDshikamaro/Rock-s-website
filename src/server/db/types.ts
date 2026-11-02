/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type AdminRole = 'super_admin' | 'admin' | 'product_manager' | 'order_manager' | 'viewer';

export interface AdminUser {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  role: AdminRole;
  active: boolean;
  createdAt: string;
  updatedAt?: string;
  lastLoginAt?: string;
}

export interface DbProductVariant {
  variantId: string;
  productId: string;
  size: string;
  color: string;
  colorHex: string;
  sku: string;
  priceOverride?: number;
  stock: number;
  reservedQuantity: number;
  active: boolean;
}

export interface DbProductImage {
  id: string;
  url: string;
  alt: string;
  isPrimary?: boolean;
  sortOrder?: number;
  storageRef?: string;
  sourceType?: 'upload' | 'google_drive' | 'external';
  driveFileId?: string;
  colorName?: string;
}

export interface DbProduct {
  id: string;
  name: string;
  nameBn?: string;
  slug: string;
  shortDescription?: string;
  description: string;
  descriptionBn?: string;
  categoryId: string;
  categoryName: string;
  brand: string;
  sku: string;
  basePrice: number;
  compareAtPrice?: number;
  costPrice?: number; // Restricted to authorized admin roles!
  currency: 'BDT';
  images: DbProductImage[];
  colorImages?: Record<string, string[]>;
  thumbnail: string;
  availableSizes: string[];
  availableColors: { name: string; nameBn?: string; hex: string }[];
  needsManualHexColors?: string[];
  needsImageMigration?: boolean;
  variants: DbProductVariant[];
  totalStock: number;
  lowStockThreshold: number;
  tags: string[];
  featured: boolean;
  bestseller: boolean;
  newArrival: boolean;
  status: 'draft' | 'active' | 'archived';
  advanceAmount?: number;
  fabric?: string;
  gsm?: number;
  fitType?: string;
  seoTitle?: string;
  seoDescription?: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
}

export interface DbCategory {
  id: string;
  name: string;
  nameBn?: string;
  slug: string;
  description: string;
  descriptionBn?: string;
  image: string;
  displayOrder: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItemSnapshot {
  productId: string;
  productName: string;
  productSlug: string;
  sku: string;
  size: string;
  color: string;
  colorHex?: string;
  unitPrice: number;
  quantity: number;
  totalPrice: number;
  imageUrl: string;
}

export interface OrderStatusHistoryItem {
  status: string;
  note?: string;
  timestamp: string;
  updatedBy: string;
}

export type OrderPaymentStatus = 'unpaid' | 'pending' | 'paid' | 'failed' | 'cancelled' | 'refunded' | 'partially_refunded';
export type OrderFulfillmentStatus = 'unfulfilled' | 'partially_fulfilled' | 'fulfilled';
export type OrderStatus = 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'returned';

export interface DbOrder {
  id: string;
  orderNumber: string;
  customerId?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  shippingAddress: string;
  district: string;
  cityOrArea: string;
  deliveryNotes?: string;
  items: OrderItemSnapshot[];
  subtotal: number;
  discountAmount: number;
  deliveryCharge: number;
  totalAmount: number;
  currency: 'BDT';
  paymentMethod: 'cod' | 'bkash' | 'nagad' | 'upay' | 'sslcommerz';
  paymentStatus: OrderPaymentStatus;
  fulfillmentStatus: OrderFulfillmentStatus;
  orderStatus: OrderStatus;
  advanceAmount?: number;
  dueAmount?: number;
  transactionId?: string;
  senderPhone?: string;
  paymentType?: 'advance_25' | 'advance_50' | 'full_payment' | 'standard_cod' | 'custom_advance';
  customerNotes?: string;
  adminNotes?: string;
  couponCode?: string;
  trackingNumber?: string;
  courierName?: string;
  idempotencyKey?: string;
  stockRestored?: boolean;
  statusHistory: OrderStatusHistoryItem[];
  createdAt: string;
  updatedAt: string;
}

export interface DbCustomer {
  id: string;
  displayName: string;
  phone: string;
  email?: string;
  passwordHash?: string;
  district?: string;
  city?: string;
  addressLine?: string;
  accountCreatedAt: string;
  lastOrderAt?: string;
  totalOrders: number;
  totalSpent: number;
  accountStatus: 'active' | 'suspended';
  adminNotes?: string;
}

export interface DbCoupon {
  id: string;
  code: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minimumOrderAmount: number;
  maximumDiscount?: number;
  startAt: string;
  endAt: string;
  usageLimit?: number;
  perCustomerLimit?: number;
  usageCount: number;
  applicableCategories?: string[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DbStoreSettings {
  storeName: string;
  storeTagline: string;
  hotline: string;
  supportEmail: string;
  studioAddress: string;
  currency: 'BDT';
  defaultLocale: 'bn';
  timezone: 'Asia/Dhaka';
  deliveryChargeInsideDhaka: number;
  deliveryChargeOutsideDhaka: number;
  freeDeliveryThreshold: number;
  announcementTickerBn: string;
  announcementTickerEn: string;
  codEnabled: boolean;
  bkashEnabled: boolean;
  nagadEnabled: boolean;
  sslcommerzEnabled: boolean;
  googleDriveEnabled: boolean;
  socialFacebook?: string;
  googleSheetsSyncEnabled?: boolean;
  googleSheetsSyncUrl?: string;
  googleSheetsSyncIntervalHours?: number;
  googleSheetsLastSyncAt?: string;
  maintenanceMode: boolean;
  updatedAt: string;
  updatedBy?: string;
}

export interface DbAuditLog {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: AdminRole;
  action: string;
  targetType: 'product' | 'category' | 'order' | 'inventory' | 'coupon' | 'settings' | 'auth' | 'media' | 'payment' | 'sheet_import';
  targetId: string;
  details: Record<string, any>;
  timestamp: string;
  ipAddress?: string;
}

export interface DbMediaItem {
  id: string;
  filename: string;
  originalName: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  source: 'upload' | 'google_drive';
  driveFileId?: string;
  createdAt: string;
  usedInProductsCount: number;
}

export interface DbPaymentRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  provider: 'cod' | 'bkash' | 'nagad' | 'upay' | 'sslcommerz';
  providerTransactionId?: string;
  amount: number;
  currency: 'BDT';
  status: OrderPaymentStatus;
  idempotencyKey?: string;
  createdAt: string;
  updatedAt: string;
  verifiedAt?: string;
  failureReasonCode?: string;
  failureReason?: string;
  refundAmount?: number;
  refundReason?: string;
  refundedBy?: string;
  refundedAt?: string;
  metadata?: Record<string, any>;
}

export interface DbSheetImportHistoryItem {
  id: string;
  spreadsheetUrl: string;
  sheetName: string;
  importedAt: string;
  importedBy: string;
  adminName?: string;
  totalRows: number;
  importedCount: number;
  updatedCount: number;
  skippedCount: number;
  errorsCount: number;
  status: 'completed' | 'partial' | 'failed';
  logSummary: string[];
  log?: string[];
}


