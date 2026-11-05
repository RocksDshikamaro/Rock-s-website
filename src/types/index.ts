/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Language = 'bn' | 'en';

export interface ProductImage {
  id: string;
  url: string;
  alt: string;
  isPrimary?: boolean;
  sortOrder?: number;
  colorName?: string;
}

export interface ProductMeasurement {
  size: string;
  chestInches?: number;
  bodyLengthInches?: number;
  shoulderWidthInches?: number;
  sleeveLengthInches?: number;
  waistInches?: string | number;
  hipInches?: number;
  thighInches?: number;
  lengthInches?: number;
  riseInches?: number;
}

export interface ProductVariant {
  id: string;
  size: string;
  color: string;
  colorHex: string;
  stock: number;
  sku: string;
}

export type ProductCategorySlug = 
  | 'drop-shoulder'
  | 'oversized-tees'
  | 'graphic-tees'
  | 'anime-streetwear'
  | 'hoodies'
  | 'oversized-hoodies'
  | 'baggy-pants'
  | 'cargo-pants'
  | 'wide-leg-pants'
  | 'limited-edition'
  | 'plus-oversized';

export interface Product {
  id: string;
  sku: string;
  name: string;
  nameBn?: string;
  slug: string;
  description: string;
  descriptionBn?: string;
  category: ProductCategorySlug | string;
  categoryName: string;
  categoryNameBn: string;
  price: number;
  originalPrice?: number;
  fabric: string;
  fabricBn?: string;
  gsm?: number;
  fitType: 'Oversized' | 'Drop Shoulder' | 'Baggy / Relaxed' | 'Wide Leg' | 'Boxy Regular' | string;
  fitTypeBn?: string;
  images: ProductImage[];
  colorImages?: Record<string, string[]>;
  colors: { name: string; nameBn?: string; hex: string }[];
  needsManualHexColors?: string[];
  needsImageMigration?: boolean;
  sizes: string[];
  variants: ProductVariant[];
  measurements?: ProductMeasurement[];
  isNewArrival?: boolean;
  isBestSeller?: boolean;
  isSale?: boolean;
  isLimitedEdition?: boolean;
  advanceAmount?: number;
  tags: string[];
  careInstructions?: string[];
  careInstructionsBn?: string[];
  rating?: number;
  reviewCount?: number;
}

export interface Category {
  id: string;
  slug: ProductCategorySlug | string;
  name: string;
  nameBn: string;
  description: string;
  descriptionBn: string;
  imageUrl: string;
  resolvedImageUrl?: string;
  firstProductImageUrl?: string;
  itemCount: number;
  activeProductCount?: number;
  badgeTextEn?: string | null;
  badgeTextBn?: string | null;
  customBadgeText?: string;
  customBadgeTextBn?: string;
  showOnHomePage?: boolean;
  showWhenEmpty?: boolean;
  visibleOnHomePage?: boolean;
  displayOrder?: number;
  active?: boolean;
}

export interface Collection {
  id: string;
  slug: string;
  name: string;
  nameBn: string;
  tagline: string;
  taglineBn: string;
  imageUrl: string;
  badge?: string;
}

export interface CartItem {
  id: string; // unique item hash e.g. `${productId}-${size}-${color}`
  productId: string;
  productName: string;
  productSlug: string;
  imageUrl: string;
  price: number;
  originalPrice?: number;
  advanceAmount?: number;
  size: string;
  color: string;
  colorHex: string;
  sku: string;
  quantity: number;
  maxStock: number;
}

export interface CustomerAddress {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  district: string;
  city: string;
  addressLine: string;
  deliveryInstructions?: string;
  isDefault?: boolean;
}

export interface OrderItem {
  productId: string;
  productName: string;
  size: string;
  color: string;
  price: number;
  quantity: number;
  imageUrl: string;
}

export interface OrderSummary {
  orderId: string;
  trackingNumber: string;
  createdAt: string;
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'out_for_delivery' | 'delivered' | 'cancelled';
  statusBn: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  shippingAddress: CustomerAddress;
  paymentMethod: 'cod' | 'bkash' | 'nagad' | 'upay' | 'sslcommerz';
  advanceAmount?: number;
  dueAmount?: number;
  transactionId?: string;
  senderPhone?: string;
  paymentType?: 'advance_25' | 'advance_50' | 'full_payment' | 'standard_cod' | 'custom_advance';
  estimatedDelivery: string;
}

export interface ProductReview {
  id: string;
  productId: string;
  name: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface SizeGuideSpec {
  categorySlug: string;
  title: string;
  titleBn: string;
  description: string;
  descriptionBn: string;
  columns: { key: string; label: string; labelBn: string; unit: string }[];
  rows: Record<string, string | number>[];
  tips: string[];
  tipsBn: string[];
}
