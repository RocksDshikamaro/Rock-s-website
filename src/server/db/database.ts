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
  DbProductImage,
  DbProductVariant,
  DbReview,
  DbSheetImportHistoryItem,
  DbStoreSettings,
  DbHomepageSettings,
  EnrichedCategory,
  HeroStatConfig,
  ResolvedFeaturedHeroCard,
  ResolvedHomepageData,
  ReviewStatus,
} from './types';
import { FirestoreSyncService, isTestEnvironment } from '../services/firestoreSyncService';
import {
  isValidHexColor,
  normalizeColorImagesMap,
  normalizeExistingImageUrl,
  productHasBase64Images,
  resolveMostCommonHexForColor,
  suggestColorHex,
} from '../../utils/colorUtils';

export function deriveOptionsFromVariants(
  variants: DbProductVariant[],
  existingColorsRaw?: any,
  existingSizesRaw?: any
): {
  availableSizes: string[];
  availableColors: { name: string; nameBn?: string; hex: string }[];
  needsManualHexColors: string[];
} {
  const existingSizes: string[] = Array.isArray(existingSizesRaw)
    ? existingSizesRaw
        .filter((s: any) => typeof s === 'string' && s.trim())
        .map((s: string) => s.trim())
    : [];

  const needsManualHexSet = new Set<string>();

  const existingColors: { name: string; nameBn?: string; hex: string }[] = Array.isArray(
    existingColorsRaw
  )
    ? existingColorsRaw
        .filter((c: any) => c !== null && c !== undefined)
        .map((c: any) => {
          const name =
            typeof c === 'string'
              ? c.trim() || 'Standard'
              : typeof c?.name === 'string' && c.name.trim()
              ? c.name.trim()
              : 'Standard';
          const rawHex = typeof c === 'object' && typeof c?.hex === 'string' ? c.hex.trim() : undefined;
          const resolved = resolveMostCommonHexForColor(name, [rawHex], rawHex);
          if (resolved.needsManualHex) {
            needsManualHexSet.add(name);
          }
          return {
            name,
            ...(typeof c === 'object' && typeof c?.nameBn === 'string' && c.nameBn.trim()
              ? { nameBn: c.nameBn.trim() }
              : {}),
            hex: resolved.hex,
          };
        })
    : [];

  const activeVariants = Array.isArray(variants)
    ? variants.filter((v) => v && typeof v === 'object' && v.active !== false)
    : [];
  const sourceVariants =
    activeVariants.length > 0
      ? activeVariants
      : Array.isArray(variants)
      ? variants.filter((v) => v && typeof v === 'object')
      : [];

  if (sourceVariants.length === 0) {
    return {
      availableSizes: existingSizes,
      availableColors: existingColors,
      needsManualHexColors: Array.from(needsManualHexSet),
    };
  }

  const seenSizes = new Set<string>();
  const derivedSizes: string[] = [];
  for (const v of sourceVariants) {
    const sz = typeof v.size === 'string' ? v.size.trim() : '';
    if (sz && !seenSizes.has(sz)) {
      seenSizes.add(sz);
      derivedSizes.push(sz);
    }
  }

  // Group variants by lowercase color name to resolve the most common valid hex
  // and synchronize that unified hex back onto all variant rows of that color
  const colorGroups = new Map<
    string,
    { canonicalName: string; rawHexes: (string | undefined)[]; variantsRef: DbProductVariant[] }
  >();

  for (const v of Array.isArray(variants) ? variants : []) {
    if (!v || typeof v !== 'object') continue;
    const colName = typeof v.color === 'string' && v.color.trim() ? v.color.trim() : 'Standard';
    const key = colName.toLowerCase();
    const rawHex = typeof (v as any)._rawColorHex === 'string'
      ? (v as any)._rawColorHex
      : typeof v.colorHex === 'string' && v.colorHex.trim()
      ? v.colorHex.trim()
      : undefined;

    if (!colorGroups.has(key)) {
      colorGroups.set(key, {
        canonicalName: colName,
        rawHexes: [rawHex],
        variantsRef: [v],
      });
    } else {
      const grp = colorGroups.get(key)!;
      grp.rawHexes.push(rawHex);
      grp.variantsRef.push(v);
    }
  }

  const seenColorKeys = new Set<string>();
  const derivedColors: { name: string; nameBn?: string; hex: string }[] = [];
  const manualHexColors: string[] = [];

  for (const v of sourceVariants) {
    const colName = typeof v.color === 'string' && v.color.trim() ? v.color.trim() : 'Standard';
    const key = colName.toLowerCase();
    if (!seenColorKeys.has(key)) {
      seenColorKeys.add(key);
      const grp = colorGroups.get(key);
      const existingMatch = existingColors.find((ec) => ec.name.toLowerCase() === key);
      const resolved = resolveMostCommonHexForColor(
        colName,
        grp ? grp.rawHexes : [v.colorHex],
        existingMatch?.hex
      );

      // Apply the resolved unified hex to ALL variant rows of this color so rows never disagree
      if (grp) {
        for (const variantRow of grp.variantsRef) {
          variantRow.colorHex = resolved.hex;
          delete (variantRow as any)._rawColorHex;
        }
      }

      if (resolved.needsManualHex) {
        manualHexColors.push(colName);
      }

      derivedColors.push({
        name: colName,
        ...(existingMatch?.nameBn ? { nameBn: existingMatch.nameBn } : {}),
        hex: resolved.hex,
      });
    }
  }

  // Also ensure any inactive-only color groups have their variant rows unified
  for (const [key, grp] of colorGroups.entries()) {
    if (!seenColorKeys.has(key)) {
      const existingMatch = existingColors.find((ec) => ec.name.toLowerCase() === key);
      const resolved = resolveMostCommonHexForColor(
        grp.canonicalName,
        grp.rawHexes,
        existingMatch?.hex
      );
      for (const variantRow of grp.variantsRef) {
        variantRow.colorHex = resolved.hex;
        delete (variantRow as any)._rawColorHex;
      }
    }
  }

  return {
    availableSizes: derivedSizes.length > 0 ? derivedSizes : existingSizes,
    availableColors: derivedColors.length > 0 ? derivedColors : existingColors,
    needsManualHexColors: manualHexColors,
  };
}

export function normalizeProduct(raw: any, idx: number = 0): DbProduct {
  const target: any = raw && typeof raw === 'object' ? raw : {};
  const now = new Date().toISOString();

  const rawId =
    typeof target.id === 'string' && target.id.trim()
      ? target.id.trim()
      : `prod-${target.slug || idx}-${Date.now()}`;

  const name =
    typeof target.name === 'string' && target.name.trim()
      ? target.name.trim()
      : typeof target.title === 'string' && target.title.trim()
      ? target.title.trim()
      : 'Untitled Product';

  const rawSlug =
    typeof target.slug === 'string' && target.slug.trim()
      ? target.slug.trim()
      : name
          .toLowerCase()
          .replace(/[^a-z0-9\s-]/g, '')
          .replace(/\s+/g, '-')
          .replace(/-+/g, '-')
          .replace(/(^-|-$)/g, '');
  const slug = rawSlug || `product-${rawId.replace(/^prod-/, '')}`;

  const sku =
    typeof target.sku === 'string' && target.sku.trim()
      ? target.sku.trim()
      : `RCK-${rawId.replace(/^prod-/, '').slice(-6).toUpperCase() || idx}`;

  if (Array.isArray(target.images)) {
    for (let i = target.images.length - 1; i >= 0; i--) {
      const img = target.images[i];
      if (!img) {
        target.images.splice(i, 1);
      } else if (typeof img === 'string') {
        const cleanUrl = normalizeExistingImageUrl(img);
        if (!cleanUrl) {
          target.images.splice(i, 1);
        } else {
          target.images[i] = {
            id: `img-${rawId}-${i}`,
            url: cleanUrl,
            alt: name,
            isPrimary: i === 0,
          };
        }
      } else if (typeof img === 'object') {
        const cleanUrl = normalizeExistingImageUrl(typeof img.url === 'string' ? img.url : '');
        if (!cleanUrl) {
          target.images.splice(i, 1);
        } else {
          img.id = typeof img.id === 'string' && img.id ? img.id : `img-${rawId}-${i}`;
          img.url = cleanUrl;
          img.alt = typeof img.alt === 'string' && img.alt ? img.alt : name;
          img.isPrimary = Boolean(img.isPrimary ?? i === 0);
          if (typeof img.colorName === 'string' && img.colorName.trim()) {
            img.colorName = img.colorName.trim();
          }
        }
      }
    }
  } else {
    target.images = [];
  }

  if (Array.isArray(target.variants)) {
    for (let vIdx = target.variants.length - 1; vIdx >= 0; vIdx--) {
      const v = target.variants[vIdx];
      if (!v || typeof v !== 'object') {
        target.variants.splice(vIdx, 1);
        continue;
      }
      v.variantId =
        typeof v.variantId === 'string' && v.variantId.trim()
          ? v.variantId.trim()
          : typeof v.id === 'string' && v.id.trim()
          ? v.id.trim()
          : `v-${rawId}-${vIdx}`;
      v.productId =
        typeof v.productId === 'string' && v.productId.trim() ? v.productId.trim() : rawId;
      v.size = typeof v.size === 'string' && v.size.trim() ? v.size.trim() : 'M';
      v.color = typeof v.color === 'string' && v.color.trim() ? v.color.trim() : 'Standard';
      // Preserve raw colorHex (even if empty/missing) so deriveOptionsFromVariants can detect missing vs valid hexes
      const rawHex = typeof v.colorHex === 'string' && isValidHexColor(v.colorHex) ? v.colorHex.trim() : '';
      (v as any)._rawColorHex = rawHex;
      v.colorHex = rawHex;
      v.sku =
        typeof v.sku === 'string' && v.sku.trim() ? v.sku.trim() : `${sku}-${v.size}-${vIdx}`;
      if (
        v.priceOverride !== undefined &&
        v.priceOverride !== null &&
        !isNaN(Number(v.priceOverride))
      ) {
        v.priceOverride = Number(v.priceOverride);
      }
      v.stock =
        typeof v.stock === 'number' && !isNaN(v.stock)
          ? Math.max(0, v.stock)
          : Math.max(0, parseInt(String(v.stock ?? 0), 10) || 0);
      v.reservedQuantity =
        typeof v.reservedQuantity === 'number' && !isNaN(v.reservedQuantity)
          ? Math.max(0, v.reservedQuantity)
          : 0;
      v.active = v.active !== false;
    }
  } else {
    target.variants = [];
  }

  const variants: DbProductVariant[] = target.variants;
  const images: DbProductImage[] = target.images;

  const { availableSizes, availableColors, needsManualHexColors } = deriveOptionsFromVariants(
    variants,
    Array.isArray(target.availableColors) ? target.availableColors : target.colors,
    Array.isArray(target.availableSizes) ? target.availableSizes : target.sizes
  );

  const colorImages = normalizeColorImagesMap(
    target.colorImages,
    images,
    availableColors.map((c) => c.name),
    true // Keep existing base64 images intact on load/read
  );

  // Flag products whose title explicitly starts with a known non-black color (e.g. "Pink fkoyr")
  // while their only variant color was left at the default template "Onyx Black" (#111827)
  const firstTitleWord = name.split(/\s+/)[0] || '';
  const titleColorHex = suggestColorHex(firstTitleWord);
  if (
    titleColorHex &&
    titleColorHex !== '#111827' &&
    titleColorHex !== '#0F172A' &&
    availableColors.length === 1 &&
    availableColors[0].name.toLowerCase() === 'onyx black' &&
    availableColors[0].hex.toUpperCase() === '#111827' &&
    !needsManualHexColors.includes('Onyx Black')
  ) {
    needsManualHexColors.push('Onyx Black');
  }

  const tags: string[] = Array.isArray(target.tags)
    ? target.tags
        .filter((t: any) => typeof t === 'string' && t.trim())
        .map((t: string) => t.trim())
    : [];

  const basePrice =
    typeof target.basePrice === 'number' && !isNaN(target.basePrice)
      ? Math.max(0, target.basePrice)
      : typeof target.price === 'number' && !isNaN(target.price)
      ? Math.max(0, target.price)
      : Math.max(0, Number(target.basePrice ?? target.price ?? 0) || 0);

  const activeVariants = variants.filter((v) => v && v.active !== false);
  const totalStock =
    activeVariants.length > 0
      ? activeVariants.reduce((acc, v) => acc + (v.stock || 0), 0)
      : variants.length > 0
      ? variants.reduce((acc, v) => acc + (v.stock || 0), 0)
      : typeof target.totalStock === 'number' && !isNaN(target.totalStock)
      ? Math.max(0, target.totalStock)
      : Math.max(0, Number(target.stock ?? 0) || 0);

  const rawStatus = typeof target.status === 'string' ? target.status.toLowerCase().trim() : 'active';
  const status: 'draft' | 'active' | 'archived' =
    rawStatus === 'draft' || rawStatus === 'archived' || rawStatus === 'active'
      ? rawStatus
      : 'active';

  const categoryId =
    typeof target.categoryId === 'string' && target.categoryId.trim()
      ? target.categoryId.trim()
      : typeof target.category === 'string' && target.category.trim()
      ? target.category.trim().startsWith('cat-')
        ? target.category.trim()
        : `cat-${target.category.trim()}`
      : 'cat-drop-shoulder';

  const categoryName =
    typeof target.categoryName === 'string' && target.categoryName.trim()
      ? target.categoryName.trim()
      : 'Drop Shoulder T-Shirts';

  const cleanThumb = normalizeExistingImageUrl(target.thumbnail);
  const cleanLegacyImg = normalizeExistingImageUrl(target.image);
  const thumbnail = cleanThumb || images[0]?.url || cleanLegacyImg || '';

  target.id = rawId;
  target.name = name;
  target.nameBn = typeof target.nameBn === 'string' ? target.nameBn : '';
  target.slug = slug;
  target.shortDescription = typeof target.shortDescription === 'string' ? target.shortDescription : '';
  target.description = typeof target.description === 'string' ? target.description : '';
  target.descriptionBn = typeof target.descriptionBn === 'string' ? target.descriptionBn : '';
  target.categoryId = categoryId;
  target.categoryName = categoryName;
  target.brand = typeof target.brand === 'string' && target.brand.trim() ? target.brand.trim() : "ROCK'S";
  target.sku = sku;
  target.basePrice = basePrice;
  if (
    target.compareAtPrice !== undefined &&
    target.compareAtPrice !== null &&
    !isNaN(Number(target.compareAtPrice))
  ) {
    target.compareAtPrice = Number(target.compareAtPrice);
  }
  if (
    target.costPrice !== undefined &&
    target.costPrice !== null &&
    !isNaN(Number(target.costPrice))
  ) {
    target.costPrice = Number(target.costPrice);
  }
  target.currency = 'BDT';
  target.images = images;
  target.colorImages = colorImages;
  target.thumbnail = thumbnail;
  target.availableSizes = availableSizes;
  target.sizes = availableSizes;
  target.availableColors = availableColors;
  target.colors = availableColors;
  if (needsManualHexColors.length > 0) {
    target.needsManualHexColors = needsManualHexColors;
  } else {
    delete target.needsManualHexColors;
  }
  if (productHasBase64Images(target)) {
    target.needsImageMigration = true;
  } else {
    delete target.needsImageMigration;
  }
  target.variants = variants;
  target.totalStock = totalStock;
  target.lowStockThreshold =
    typeof target.lowStockThreshold === 'number' && !isNaN(target.lowStockThreshold)
      ? Math.max(0, target.lowStockThreshold)
      : 5;
  target.tags = tags;
  target.featured = Boolean(target.featured);
  target.bestseller = Boolean(target.bestseller ?? target.isBestSeller);
  target.newArrival =
    target.newArrival !== undefined ? Boolean(target.newArrival) : Boolean(target.isNewArrival);
  target.status = status;
  target.advanceAmount =
    typeof target.advanceAmount === 'number' && !isNaN(target.advanceAmount)
      ? Math.max(0, target.advanceAmount)
      : Math.max(0, Number(target.advanceAmount) || 0);
  target.rating =
    typeof target.rating === 'number' && !isNaN(target.rating) && target.rating > 0
      ? Number(target.rating.toFixed(1))
      : 0;
  target.reviewCount =
    typeof target.reviewCount === 'number' && !isNaN(target.reviewCount) && target.reviewCount > 0
      ? Math.max(0, Math.floor(target.reviewCount))
      : 0;
  if (target.reviewCount === 0) {
    target.rating = 0;
  }
  target.fabric = typeof target.fabric === 'string' ? target.fabric : '100% Combed Compact Cotton';
  target.gsm =
    target.gsm !== undefined && target.gsm !== null && !isNaN(Number(target.gsm))
      ? Number(target.gsm)
      : 240;
  target.fitType =
    typeof target.fitType === 'string' && target.fitType.trim() ? target.fitType : 'Drop Shoulder';
  target.seoTitle = typeof target.seoTitle === 'string' ? target.seoTitle : '';
  target.seoDescription = typeof target.seoDescription === 'string' ? target.seoDescription : '';
  target.createdAt = typeof target.createdAt === 'string' && target.createdAt ? target.createdAt : now;
  target.updatedAt = typeof target.updatedAt === 'string' && target.updatedAt ? target.updatedAt : now;

  return target as DbProduct;
}

/**
 * Checks whether normalizing a product would remove or shorten ANY existing image data
 * (`images`, `thumbnail`, or `colorImages`).
 * Startup normalization must NEVER write to Firestore if this returns `unsafe: true`.
 */
export function wouldRemoveOrShortenImageData(
  rawProduct: any,
  normalizedProduct: DbProduct
): { unsafe: boolean; reasons: string[] } {
  const reasons: string[] = [];
  const rawImages = Array.isArray(rawProduct?.images) ? rawProduct.images.filter(Boolean) : [];
  const normImages = Array.isArray(normalizedProduct?.images) ? normalizedProduct.images : [];

  if (normImages.length < rawImages.length) {
    reasons.push(`images count reduced (${rawImages.length} -> ${normImages.length})`);
  }

  for (let i = 0; i < rawImages.length; i++) {
    const rawUrl = String(
      typeof rawImages[i] === 'string' ? rawImages[i] : rawImages[i]?.url || ''
    ).trim();
    const normUrl = String(normImages[i]?.url || '').trim();
    if (rawUrl && (!normUrl || normUrl.length < rawUrl.length)) {
      reasons.push(
        `image[${i}] URL removed or shortened (len ${rawUrl.length} -> ${normUrl.length})`
      );
    }
  }

  const rawThumb = String(rawProduct?.thumbnail || '').trim();
  const normThumb = String(normalizedProduct?.thumbnail || '').trim();
  if (rawThumb && (!normThumb || normThumb.length < rawThumb.length)) {
    reasons.push(`thumbnail removed or shortened (len ${rawThumb.length} -> ${normThumb.length})`);
  }

  if (rawProduct?.colorImages && typeof rawProduct.colorImages === 'object') {
    const normColorImgs = normalizedProduct?.colorImages || {};
    for (const [colKey, rawUrls] of Object.entries(rawProduct.colorImages)) {
      const rawArr = Array.isArray(rawUrls)
        ? rawUrls
        : typeof rawUrls === 'string'
        ? [rawUrls]
        : [];
      const matchingKey = Object.keys(normColorImgs).find(
        (k) => k.toLowerCase() === colKey.toLowerCase()
      );
      const normArr = matchingKey ? normColorImgs[matchingKey] || [] : [];
      if (normArr.length < rawArr.length) {
        reasons.push(
          `colorImages["${colKey}"] count reduced (${rawArr.length} -> ${normArr.length})`
        );
      }
      for (let j = 0; j < rawArr.length; j++) {
        const rU = String(typeof rawArr[j] === 'string' ? rawArr[j] : (rawArr[j] as any)?.url || '').trim();
        const nU = String(normArr[j] || '').trim();
        if (rU && (!nU || nU.length < rU.length)) {
          reasons.push(
            `colorImages["${colKey}"][${j}] shortened (len ${rU.length} -> ${nU.length})`
          );
        }
      }
    }
  }

  return { unsafe: reasons.length > 0, reasons };
}

/**
 * Computes human-readable normalization diffs between a raw Firestore product
 * and its normalized counterpart so startup logs exactly what changed.
 */
export function computeProductNormalizationChanges(
  rawProduct: any,
  normalizedProduct: DbProduct
): string[] {
  const changes: string[] = [];
  const fmtColors = (arr: any) =>
    Array.isArray(arr)
      ? arr
          .map((c: any) =>
            typeof c === 'string' ? c : `${c?.name || ''}:${String(c?.hex || '').toUpperCase()}`
          )
          .join('|')
      : '';
  const fmtSizes = (arr: any) => (Array.isArray(arr) ? arr.join('|') : '');

  const rawAvailColors = fmtColors(rawProduct?.availableColors);
  const rawColors = fmtColors(rawProduct?.colors);
  const normAvailColors = fmtColors(normalizedProduct.availableColors);

  if (rawAvailColors !== normAvailColors || rawColors !== normAvailColors) {
    changes.push(`availableColors/colors -> [${normAvailColors}]`);
  }

  const rawAvailSizes = fmtSizes(rawProduct?.availableSizes);
  const rawSizes = fmtSizes(rawProduct?.sizes);
  const normAvailSizes = fmtSizes(normalizedProduct.availableSizes);

  if (rawAvailSizes !== normAvailSizes || rawSizes !== normAvailSizes) {
    changes.push(`availableSizes/sizes -> [${normAvailSizes}]`);
  }

  const rawVarHexes = Array.isArray(rawProduct?.variants)
    ? rawProduct.variants
        .map((v: any) => `${v?.color || ''}:${String(v?.colorHex || '').toUpperCase()}`)
        .join('|')
    : '';
  const normVarHexes = Array.isArray(normalizedProduct.variants)
    ? normalizedProduct.variants
        .map((v) => `${v.color}:${String(v.colorHex || '').toUpperCase()}`)
        .join('|')
    : '';

  if (rawVarHexes !== normVarHexes) {
    changes.push(`variant colorHexes unified`);
  }

  if (Boolean(rawProduct?.needsImageMigration) !== Boolean(normalizedProduct.needsImageMigration)) {
    changes.push(`needsImageMigration: ${Boolean(normalizedProduct.needsImageMigration)}`);
  }

  const rawManual = Array.isArray(rawProduct?.needsManualHexColors)
    ? rawProduct.needsManualHexColors.join('|')
    : '';
  const normManual = Array.isArray(normalizedProduct.needsManualHexColors)
    ? normalizedProduct.needsManualHexColors.join('|')
    : '';
  if (rawManual !== normManual) {
    changes.push(`needsManualHexColors: [${normManual}]`);
  }

  return changes;
}

interface StoreData {
  adminUsers: AdminUser[];
  categories: DbCategory[];
  products: DbProduct[];
  coupons: DbCoupon[];
  storeSettings: DbStoreSettings;
  customers: DbCustomer[];
  orders: DbOrder[];
  reviews: DbReview[];
  auditLogs: DbAuditLog[];
  media: DbMediaItem[];
  payments: DbPaymentRecord[];
  sheetImports: DbSheetImportHistoryItem[];
}

export function getDefaultHomepageSettings(): DbHomepageSettings {
  return {
    featuredCardSource: 'product',
    featuredProductId: '',
    featuredCustomImageUrl: '',
    featuredCustomTitleEn: '',
    featuredCustomTitleBn: '',
    featuredCustomPrice: '',
    featuredCustomLink: '',
    featuredLabelEn: 'FEATURED FIT',
    featuredLabelBn: 'ফিচার্ড ফিট',
    heroStats: [
      {
        id: 'stat-1',
        value: '240-380',
        valueBn: '২৪০-৩৮০',
        label: 'Heavyweight GSM',
        labelBn: 'হেভিওয়েট জিএসএম',
        enabled: true,
      },
      {
        id: 'stat-2',
        value: '24-48h',
        valueBn: '২৪-৪৮ ঘণ্টা',
        label: 'Dhaka Fast Delivery',
        labelBn: 'দ্রুত ঢাকা ডেলিভারি',
        enabled: true,
      },
      {
        id: 'stat-3',
        value: '100%',
        valueBn: '১০০%',
        label: 'Combed Cotton',
        labelBn: 'কম্বড কটন',
        enabled: true,
      },
    ],
    announcementEnabled: true,
    announcementTextEn: "🔥 NEW STREET DROP LIVE! EXPLORE ROCK'S EXCLUSIVE STREETWEAR COLLECTION",
    announcementTextBn: "🔥 নতুন ড্রপ লাইভ! ROCK'S এর এক্সক্লুসিভ স্ট্রিটওয়্যার কালেকশন এখন শপে",
    heroBadgeEn: 'NEW COLLECTION',
    heroBadgeBn: 'নতুন কালেকশন ড্রপ ২০২৬',
    heroHeadingLine1En: 'OWN YOUR',
    heroHeadingLine1Bn: 'তৈরি করো তোমার',
    heroHeadingHighlightEn: 'STREET STYLE.',
    heroHeadingHighlightBn: 'অনন্য স্টাইল',
    heroSubtitleEn:
      'Oversized fits. Bold graphics. Your own identity. Engineered in Dhaka with heavyweight combed cotton and authentic urban drapes.',
    heroSubtitleBn:
      'খাঁটি ওভারসাইজড সিলুয়েট, ড্রপ শোল্ডার কাট এবং প্রিমিয়াম ২৪০-৩৮০ জিএসএম কটন। ঢাকার রাজপথের জন্য তৈরি আপনার নিজস্ব স্বতন্ত্র স্টাইল।',
    heroPrimaryBtnTextEn: 'SHOP COLLECTION',
    heroPrimaryBtnTextBn: 'কালেকশন দেখুন',
    heroPrimaryBtnLink: '/shop',
    heroSecondaryBtnTextEn: 'EXPLORE STYLES',
    heroSecondaryBtnTextBn: 'ড্রপ শোল্ডার টি-শার্ট',
    heroSecondaryBtnLink: '/category/drop-shoulder',
  };
}

const LEGACY_SEED_CATEGORY_STOCK_PHOTOS = new Set([
  'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=800&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1517445312882-bc9910d016b7?w=800&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=800&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=800&auto=format&fit=crop&q=80',
]);

export function toBanglaDigits(num: number): string {
  return String(Math.max(0, Math.floor(num))).replace(/[0-9]/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);
}

export function validateCategoryImageUrl(rawUrl?: unknown): { valid: boolean; url: string; error?: string } {
  if (rawUrl === undefined || rawUrl === null || String(rawUrl).trim() === '') {
    return { valid: true, url: '' };
  }
  const trimmed = String(rawUrl).trim();
  if (/^data:/i.test(trimmed) || trimmed.toLowerCase().includes('base64')) {
    return {
      valid: false,
      url: '',
      error: 'Base64 images are not allowed. Please provide a short https:// image URL (such as Cloudinary).',
    };
  }
  if (!/^https:\/\//i.test(trimmed)) {
    return {
      valid: false,
      url: '',
      error: 'Category card image URL must start with https://',
    };
  }
  if (trimmed.length > 2048) {
    return {
      valid: false,
      url: '',
      error: 'Category card image URL is too long (maximum 2048 characters).',
    };
  }
  return { valid: true, url: trimmed };
}

const CORE_HOME_CATEGORY_SLUGS = new Set([
  'drop-shoulder',
  'hoodies',
  'baggy-pants',
  'plus-oversized',
]);

export function normalizeCategory(raw: Partial<DbCategory>, idx: number = 0): DbCategory {
  const now = new Date().toISOString();
  const rawImage = typeof raw?.image === 'string' ? raw.image.trim() : '';
  // Strip legacy default stock photos from unmigrated seed categories so they use real product image fallback
  const isUnmigratedLegacyStock =
    raw?.showOnHomePage === undefined && LEGACY_SEED_CATEGORY_STOCK_PHOTOS.has(rawImage);
  const cleanImage = isUnmigratedLegacyStock ? '' : rawImage;

  const cleanName = typeof raw?.name === 'string' && raw.name.trim() ? raw.name.trim() : `Category ${idx + 1}`;
  const cleanSlug =
    typeof raw?.slug === 'string' && raw.slug.trim()
      ? raw.slug
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '')
      : cleanName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');

  const isCoreHome = CORE_HOME_CATEGORY_SLUGS.has(cleanSlug);
  const isLegacySecondary =
    cleanSlug === 'anime-streetwear' || cleanSlug === 'oversized-tees';

  const showOnHomePage =
    typeof raw?.showOnHomePage === 'boolean'
      ? raw.showOnHomePage
      : isLegacySecondary
      ? false
      : true;

  const showWhenEmpty =
    typeof raw?.showWhenEmpty === 'boolean'
      ? raw.showWhenEmpty
      : isCoreHome;

  return {
    id: typeof raw?.id === 'string' && raw.id.trim() ? raw.id.trim() : `cat-${cleanSlug || idx + 1}`,
    name: cleanName,
    nameBn: typeof raw?.nameBn === 'string' ? raw.nameBn.trim() : '',
    slug: cleanSlug || `category-${idx + 1}`,
    description: typeof raw?.description === 'string' ? raw.description.trim() : '',
    descriptionBn: typeof raw?.descriptionBn === 'string' ? raw.descriptionBn.trim() : '',
    image: cleanImage,
    displayOrder:
      typeof raw?.displayOrder === 'number' && !isNaN(raw.displayOrder) ? raw.displayOrder : idx + 1,
    active: raw?.active !== false,
    showOnHomePage,
    showWhenEmpty,
    customBadgeText: typeof raw?.customBadgeText === 'string' ? raw.customBadgeText.trim() : '',
    customBadgeTextBn: typeof raw?.customBadgeTextBn === 'string' ? raw.customBadgeTextBn.trim() : '',
    createdAt: typeof raw?.createdAt === 'string' && raw.createdAt ? raw.createdAt : now,
    updatedAt: typeof raw?.updatedAt === 'string' && raw.updatedAt ? raw.updatedAt : now,
  };
}

class RocksDatabase {
  private dataDir: string;
  private filePath: string;
  private data: StoreData;
  private isLoaded: boolean = false;
  private hydrationPromise: Promise<void> | null = null;
  private readonly inMemoryOnly: boolean;

  constructor() {
    this.inMemoryOnly = isTestEnvironment();
    this.dataDir = path.resolve(process.cwd(), 'data');
    this.filePath = path.join(this.dataDir, 'rocks_store.json');
    this.data = getInitialSeedData();
    this.init();
  }

  public isInMemoryTestMode(): boolean {
    return this.inMemoryOnly;
  }

  private init() {
    if (this.inMemoryOnly) {
      this.data = getInitialSeedData();
      if (!Array.isArray(this.data.reviews)) {
        this.data.reviews = [];
      }
      this.data.products = this.data.products.map((p, idx) => normalizeProduct(p, idx));
      this.recalculateAllProductReviewStats(false);
      this.isLoaded = true;
      return;
    }

    try {
      if (!fs.existsSync(this.dataDir)) {
        fs.mkdirSync(this.dataDir, { recursive: true });
      }

      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf-8');
        this.data = JSON.parse(raw);
        let updated = false;
        if (Array.isArray(this.data.products)) {
          this.data.products = this.data.products
            .filter(Boolean)
            .map((p, idx) => normalizeProduct(p, idx));
          updated = true;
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
        if (!Array.isArray(this.data.reviews)) {
          this.data.reviews = [];
          updated = true;
        }
        if (this.data.reviews.length === 0) {
          const sampleReviews = getInitialSeedData().reviews;
          if (sampleReviews.length > 0) {
            this.data.reviews = sampleReviews;
            updated = true;
          }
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
          if (this.data.storeSettings.reviewApprovalRequired === undefined) {
            this.data.storeSettings.reviewApprovalRequired = true;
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

        // In preview and local development, ensure a default admin exists if no admin accounts exist yet
        if (!this.inMemoryOnly && process.env.NODE_ENV !== 'production' && this.data.adminUsers.length === 0) {
          const defaultHash = bcrypt.hashSync('admin123', 10);
          this.data.adminUsers.unshift({
            id: 'admin-preview-01',
            email: 'admin@rocksshop.com',
            passwordHash: defaultHash,
            name: "ROCK'S Admin",
            role: 'super_admin',
            active: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
          updated = true;
        }
        if (!Array.isArray(this.data.categories)) {
          this.data.categories = getInitialSeedData().categories.map((c, idx) => normalizeCategory(c, idx));
          updated = true;
        } else {
          this.data.categories = this.data.categories
            .filter(Boolean)
            .map((c, idx) => normalizeCategory(c, idx));
        }
        if (!Array.isArray(this.data.products)) {
          this.data.products = getInitialSeedData().products.map((p, idx) => normalizeProduct(p, idx));
          updated = true;
        }
        if (!Array.isArray(this.data.coupons)) {
          this.data.coupons = getInitialSeedData().coupons;
          updated = true;
        }

        this.recalculateAllProductReviewStats(false);
        if (updated) this.saveSync();
        this.isLoaded = true;
      } else {
        this.data = getInitialSeedData();
        if (!Array.isArray(this.data.reviews)) {
          this.data.reviews = [];
        }
        this.data.products = this.data.products.map((p, idx) => normalizeProduct(p, idx));
        this.recalculateAllProductReviewStats(false);
        this.saveSync();
        this.isLoaded = true;
      }
    } catch (err) {
      console.error('Database initialization error, using memory seed:', err);
      this.data = getInitialSeedData();
      if (!Array.isArray(this.data.reviews)) {
        this.data.reviews = [];
      }
      this.data.products = this.data.products.map((p, idx) => normalizeProduct(p, idx));
      this.recalculateAllProductReviewStats(false);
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

        // 2. Products: load from Firestore if non-empty, normalize every product in memory,
        //    and NEVER write back to Firestore if normalization would remove or shorten any existing image data.
        //    Log what startup normalization changes.
        if (cloud.products.length > 0) {
          const normalizedList: DbProduct[] = [];
          const safeProductsToWrite: DbProduct[] = [];

          for (let idx = 0; idx < cloud.products.length; idx++) {
            const rawProd = cloud.products[idx];
            if (!rawProd) continue;
            const cloned = JSON.parse(JSON.stringify(rawProd));
            const normProd = normalizeProduct(cloned, idx);

            const imgGuard = wouldRemoveOrShortenImageData(rawProd, normProd);
            if (imgGuard.unsafe) {
              console.warn(
                `[ROCKS SHOP] Startup normalization guard: Refusing to write product "${rawProd.id}" ("${rawProd.name}") to Firestore because it would remove or shorten existing image data: ${imgGuard.reasons.join('; ')}`
              );
              // Keep raw image fields untouched in memory as well
              normProd.images = Array.isArray(rawProd.images) ? rawProd.images : normProd.images;
              normProd.thumbnail = rawProd.thumbnail || normProd.thumbnail;
              if (rawProd.colorImages) {
                normProd.colorImages = rawProd.colorImages;
              }
              normalizedList.push(normProd);
              continue;
            }

            const diffChanges = computeProductNormalizationChanges(rawProd, normProd);
            if (diffChanges.length > 0) {
              console.log(
                `[ROCKS SHOP] Startup normalization for "${normProd.id}" ("${normProd.name}"): ${diffChanges.join('; ')}`
              );
              safeProductsToWrite.push(normProd);
            }

            normalizedList.push(normProd);
          }

          this.data.products = normalizedList;
          if (safeProductsToWrite.length > 0) {
            await FirestoreSyncService.syncAllProducts(safeProductsToWrite);
          }
        } else if (this.data.products.length > 0) {
          this.data.products = this.data.products
            .filter(Boolean)
            .map((p, idx) => normalizeProduct(p, idx));
          await FirestoreSyncService.syncAllProducts(this.data.products);
        }

        // 3. Categories: load from Firestore if non-empty; only seed if Firestore is empty
        if (cloud.categories.length > 0) {
          const isUnmigratedCloudCats = cloud.categories.every(
            (c) => (c as any).showOnHomePage === undefined
          );
          let rawCategories = [...cloud.categories];
          if (
            isUnmigratedCloudCats &&
            !rawCategories.some((c) => c.id === 'cat-plus-oversized' || c.slug === 'plus-oversized')
          ) {
            const seedPlusCat = getInitialSeedData().categories.find(
              (c) => c.id === 'cat-plus-oversized'
            );
            if (seedPlusCat) {
              rawCategories.push(seedPlusCat);
            }
          }
          this.data.categories = rawCategories
            .map((c, idx) => normalizeCategory(c, idx))
            .sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99));
          if (isUnmigratedCloudCats) {
            await FirestoreSyncService.syncAllCategories(this.data.categories);
          }
        } else if (this.data.categories.length > 0) {
          this.data.categories = this.data.categories.map((c, idx) => normalizeCategory(c, idx));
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
            reviewApprovalRequired:
              cloud.storeSettings.reviewApprovalRequired !== undefined
                ? Boolean(cloud.storeSettings.reviewApprovalRequired)
                : this.data.storeSettings?.reviewApprovalRequired ?? true,
          };
        } else if (this.data.storeSettings) {
          if (this.data.storeSettings.reviewApprovalRequired === undefined) {
            this.data.storeSettings.reviewApprovalRequired = true;
          }
          await FirestoreSyncService.syncStoreSettings(this.data.storeSettings);
        }

        // 6b. Reviews: load from Firestore if non-empty; otherwise sync any local reviews
        if (Array.isArray(cloud.reviews) && cloud.reviews.length > 0) {
          this.data.reviews = cloud.reviews.sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        } else if (Array.isArray(this.data.reviews) && this.data.reviews.length > 0) {
          await FirestoreSyncService.syncAllReviews(this.data.reviews);
        }

        // Recompute product ratings and counts strictly from published reviews
        this.recalculateAllProductReviewStats(true);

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
      } else if (!this.inMemoryOnly && process.env.NODE_ENV !== 'production' && this.data.adminUsers.length === 0) {
        const devEmail = 'admin@rocksshop.com';
        const devPass = 'admin123';
        const now = new Date().toISOString();
        const passwordHash = await bcrypt.hash(devPass, 10);
        const devAdmin: AdminUser = {
          id: 'admin-preview-01',
          email: devEmail,
          passwordHash,
          name: "ROCK'S Admin",
          role: 'super_admin',
          active: true,
          createdAt: now,
          updatedAt: now,
        };
        this.data.adminUsers.unshift(devAdmin);
        if (cloud.connected) {
          await FirestoreSyncService.syncAdminUser(devAdmin);
        }
      }

      this.saveSync();
    } catch (err) {
      console.error('Firestore startup hydration error:', err);
    }
  }

  /**
   * Atomic file save using temp file + rename
   * Disabled in test mode so automated tests stay 100% in-memory.
   */
  private saveSync() {
    if (this.inMemoryOnly) return;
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
    let list = (Array.isArray(this.data.products) ? this.data.products : [])
      .filter(Boolean)
      .map((p, idx) => this.withPublishedReviewStats(normalizeProduct(p, idx)));

    // For public storefront, treat missing status or 'active' as active
    if (params?.isPublicStore) {
      list = list.filter((p) => !p.status || String(p.status).toLowerCase() === 'active');
    } else if (params?.status && params.status !== 'all') {
      list = list.filter((p) => (p.status || 'active') === params.status);
    }

    if (params?.category && params.category !== 'all') {
      const catNorm = String(params.category).toLowerCase().replace(/^cat-/, '').trim();
      list = list.filter((p) => {
        const pCatId = String(p.categoryId || '').toLowerCase().replace(/^cat-/, '').trim();
        const pCatName = String(p.categoryName || '').toLowerCase();
        const pSlug = String(p.slug || '').toLowerCase();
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
      list = list.filter((p) => {
        const idStr = String(p.id || '').toLowerCase();
        const nameStr = String(p.name || '').toLowerCase();
        const skuStr = String(p.sku || '').toLowerCase();
        const slugStr = String(p.slug || '').toLowerCase();
        const nameBnStr = String(p.nameBn || '');
        const tags = Array.isArray(p.tags) ? p.tags : [];
        return (
          idStr === q ||
          idStr.includes(q) ||
          nameStr.includes(q) ||
          skuStr.includes(q) ||
          slugStr.includes(q) ||
          (nameBnStr && nameBnStr.includes(q)) ||
          tags.some((t) => typeof t === 'string' && t.toLowerCase().includes(q))
        );
      });
    }

    if (params?.featured) list = list.filter((p) => Boolean(p.featured));
    if (params?.bestseller) list = list.filter((p) => Boolean(p.bestseller));
    if (params?.newArrival) list = list.filter((p) => Boolean(p.newArrival));

    // Sorting
    if (params?.sort === 'price-asc') list.sort((a, b) => (a.basePrice || 0) - (b.basePrice || 0));
    else if (params?.sort === 'price-desc') list.sort((a, b) => (b.basePrice || 0) - (a.basePrice || 0));
    else if (params?.sort === 'name') list.sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
    else if (params?.sort === 'stock-asc') list.sort((a, b) => (a.totalStock || 0) - (b.totalStock || 0));
    else list.sort((a, b) => (new Date(b.createdAt || 0).getTime() || 0) - (new Date(a.createdAt || 0).getTime() || 0));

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
        p &&
        (p.id === clean ||
          p.id === decoded ||
          p.id?.toLowerCase() === lower ||
          p.id?.toLowerCase() === decodedLower ||
          (p.slug && (p.slug === clean || p.slug === decoded || p.slug.toLowerCase() === lower || p.slug.toLowerCase() === decodedLower)) ||
          (p.sku && (p.sku.toLowerCase() === lower || p.sku.toLowerCase() === decodedLower)) ||
          (p.name && (p.name.toLowerCase() === lower || p.name.toLowerCase() === decodedLower)) ||
          (p.nameBn && (p.nameBn.trim() === clean || p.nameBn.trim() === decoded)))
    );

    if (found) return this.withPublishedReviewStats(normalizeProduct(found));

    // 2. Resilient partial / fuzzy match (requiring meaningful min-lengths to avoid matching empty strings)
    const strippedClean = clean.replace(/^prod-/, '');
    const strippedDecoded = decoded.replace(/^prod-/, '');
    const cleanAlpha = lower.replace(/[^a-z0-9]/g, '');
    const decodedAlpha = decodedLower.replace(/[^a-z0-9]/g, '');

    found = this.data.products.find((p) => {
      if (!p) return false;
      const pId = String(p.id || '').replace(/^prod-/, '');
      const pSlug = String(p.slug || '').toLowerCase();
      const pName = String(p.name || '').toLowerCase();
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

    return found ? this.withPublishedReviewStats(normalizeProduct(found)) : undefined;
  }

  public getProductById(id: string): DbProduct | undefined {
    if (!id) return undefined;
    const clean = id.trim();
    const lower = clean.toLowerCase();
    const idx = this.data.products.findIndex((p) => p && (p.id === clean || p.id?.toLowerCase() === lower));
    if (idx === -1) return undefined;
    this.data.products[idx] = this.withPublishedReviewStats(normalizeProduct(this.data.products[idx], idx));
    return this.data.products[idx];
  }

  public getProductBySlug(slug: string): DbProduct | undefined {
    return this.findProduct(slug);
  }

  public getProductBySku(sku: string): DbProduct | undefined {
    if (!sku) return undefined;
    const clean = sku.trim().toLowerCase();
    const idx = this.data.products.findIndex((p) => p?.sku && p.sku.toLowerCase() === clean);
    if (idx === -1) return undefined;
    this.data.products[idx] = normalizeProduct(this.data.products[idx], idx);
    return this.data.products[idx];
  }

  public createProduct(product: DbProduct): DbProduct {
    const normalized = normalizeProduct(product);
    this.data.products.unshift(normalized);
    this.saveSync();
    FirestoreSyncService.syncProduct(normalized).catch(() => {});
    return normalized;
  }

  public updateProduct(id: string, updates: Partial<DbProduct>): DbProduct | null {
    const idx = this.data.products.findIndex((p) => p && p.id === id);
    if (idx === -1) return null;

    const current = normalizeProduct(this.data.products[idx], idx);

    // Recalculate totalStock if variants changed
    let totalStock = updates.totalStock ?? current.totalStock;
    if (Array.isArray(updates.variants) && updates.variants.length > 0) {
      totalStock = updates.variants.reduce((acc, v) => acc + (Number(v?.stock) || 0), 0);
    }

    const merged = normalizeProduct(
      {
        ...current,
        ...updates,
        id: current.id,
        totalStock,
        updatedAt: new Date().toISOString(),
      },
      idx
    );

    this.data.products[idx] = merged;
    this.saveSync();
    FirestoreSyncService.syncProduct(merged).catch(() => {});
    return merged;
  }

  public deleteProduct(id: string): boolean {
    const initialLen = this.data.products.length;
    this.data.products = this.data.products.filter((p) => p && p.id !== id);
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

    const variants = Array.isArray(product.variants) ? product.variants : [];
    const variant = variants.find((v) => v.variantId === variantId);
    if (!variant) return { success: false, error: 'Variant not found' };

    const currentStock = variant.stock || 0;
    const nextStock = currentStock + quantityDelta;
    if (nextStock < 0) {
      return { success: false, error: 'Insufficient stock. Negative stock prevented.' };
    }

    variant.stock = nextStock;
    product.totalStock = variants.reduce((acc, v) => acc + (v.stock || 0), 0);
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
  public productMatchesCategory(p: DbProduct, cat: DbCategory): boolean {
    if (!p || !cat) return false;
    const catIdLower = String(cat.id || '').toLowerCase().trim();
    const catSlugNorm = String(cat.slug || '').toLowerCase().replace(/^cat-/, '').trim();
    const catNameLower = String(cat.name || '').toLowerCase().trim();

    const pCatIdLower = String(p.categoryId || '').toLowerCase().trim();
    const pCatIdNorm = pCatIdLower.replace(/^cat-/, '').trim();
    const pCatNameLower = String(p.categoryName || '').toLowerCase().trim();

    return Boolean(
      (catIdLower && pCatIdLower === catIdLower) ||
        (catSlugNorm && pCatIdNorm === catSlugNorm) ||
        (catNameLower && pCatNameLower === catNameLower)
    );
  }

  public getActiveProductsForCategory(cat: DbCategory): DbProduct[] {
    const allProducts = Array.isArray(this.data.products) ? this.data.products : [];
    return allProducts
      .filter((p) => p && (!p.status || String(p.status).toLowerCase() === 'active') && this.productMatchesCategory(p, cat))
      .map((p, idx) => normalizeProduct(p, idx));
  }

  public enrichCategory(rawCat: DbCategory, idx: number = 0): EnrichedCategory {
    const cat = normalizeCategory(rawCat, idx);
    const activeProducts = this.getActiveProductsForCategory(cat);
    const activeProductCount = activeProducts.length;

    let firstProductImageUrl = '';
    for (const prod of activeProducts) {
      const primaryFromList = Array.isArray(prod.images)
        ? prod.images.find((img) => img && img.isPrimary && img.url)?.url ||
          prod.images.find((img) => img && img.url)?.url
        : '';
      const candidate = String(primaryFromList || prod.thumbnail || '').trim();
      if (candidate) {
        firstProductImageUrl = candidate;
        break;
      }
    }

    const ownImage = (cat.image || '').trim();
    const resolvedImageUrl = ownImage || firstProductImageUrl || '';

    const customEn = (cat.customBadgeText ?? '').trim();
    const customBn = (cat.customBadgeTextBn ?? '').trim();
    const isBadgeNone = customEn.toLowerCase() === 'none' || customBn.toLowerCase() === 'none';

    let badgeTextEn: string | null;
    let badgeTextBn: string | null;

    if (isBadgeNone) {
      badgeTextEn = null;
      badgeTextBn = null;
    } else if (customEn || customBn) {
      badgeTextEn = customEn || customBn;
      badgeTextBn = customBn || customEn;
    } else {
      badgeTextEn = `${activeProductCount} ${activeProductCount === 1 ? 'Product' : 'Products'}`;
      badgeTextBn = `${toBanglaDigits(activeProductCount)}টি পণ্য`;
    }

    const showOnHomePage = cat.showOnHomePage !== false;
    const showWhenEmpty = cat.showWhenEmpty === true;
    const visibleOnHomePage =
      cat.active !== false && showOnHomePage && (activeProductCount > 0 || showWhenEmpty);

    return {
      ...cat,
      showOnHomePage,
      showWhenEmpty,
      activeProductCount,
      firstProductImageUrl,
      resolvedImageUrl,
      badgeTextEn,
      badgeTextBn,
      visibleOnHomePage,
    };
  }

  public getCategories(): EnrichedCategory[] {
    return [...this.data.categories]
      .map((c, idx) => this.enrichCategory(c, idx))
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }

  public getHomeCategories(): EnrichedCategory[] {
    return this.getCategories().filter((c) => c.visibleOnHomePage);
  }

  public getCategoryById(id: string): EnrichedCategory | undefined {
    const idx = this.data.categories.findIndex((c) => c.id === id);
    if (idx === -1) return undefined;
    return this.enrichCategory(this.data.categories[idx], idx);
  }

  public getCategoryBySlug(slug: string): EnrichedCategory | undefined {
    const clean = String(slug || '').toLowerCase().trim();
    const idx = this.data.categories.findIndex((c) => String(c.slug || '').toLowerCase().trim() === clean);
    if (idx === -1) return undefined;
    return this.enrichCategory(this.data.categories[idx], idx);
  }

  public createCategory(cat: DbCategory): EnrichedCategory {
    const imgCheck = validateCategoryImageUrl(cat.image);
    if (!imgCheck.valid) {
      throw new Error(imgCheck.error || 'Invalid category image URL');
    }
    const normalized = normalizeCategory(
      {
        ...cat,
        image: imgCheck.url,
      },
      this.data.categories.length
    );
    this.data.categories.push(normalized);
    this.saveSync();
    FirestoreSyncService.syncCategory(normalized).catch(() => {});
    return this.enrichCategory(normalized, this.data.categories.length - 1);
  }

  public updateCategory(id: string, updates: Partial<DbCategory>): EnrichedCategory | null {
    const idx = this.data.categories.findIndex((c) => c.id === id);
    if (idx === -1) return null;

    if (updates.image !== undefined) {
      const imgCheck = validateCategoryImageUrl(updates.image);
      if (!imgCheck.valid) {
        throw new Error(imgCheck.error || 'Invalid category image URL');
      }
      updates.image = imgCheck.url;
    }

    const current = normalizeCategory(this.data.categories[idx], idx);
    const merged = normalizeCategory(
      {
        ...current,
        ...updates,
        id: current.id,
        updatedAt: new Date().toISOString(),
      },
      idx
    );

    this.data.categories[idx] = merged;
    this.saveSync();
    FirestoreSyncService.syncCategory(merged).catch(() => {});
    return this.enrichCategory(merged, idx);
  }

  public reorderCategories(orderedIds: string[]): EnrichedCategory[] {
    if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
      return this.getCategories();
    }

    const now = new Date().toISOString();
    const currentSorted = [...this.data.categories].sort((a, b) => a.displayOrder - b.displayOrder);
    const idRank = new Map<string, number>();
    orderedIds.forEach((id, i) => {
      if (typeof id === 'string' && id.trim()) {
        idRank.set(id.trim(), i + 1);
      }
    });

    let nextFallbackOrder = orderedIds.length + 1;
    this.data.categories = currentSorted.map((cat, idx) => {
      const assignedOrder = idRank.get(cat.id) ?? nextFallbackOrder++;
      return normalizeCategory(
        {
          ...cat,
          displayOrder: assignedOrder,
          updatedAt: now,
        },
        idx
      );
    });

    this.saveSync();
    FirestoreSyncService.syncAllCategories(this.data.categories).catch(() => {});
    return this.getCategories();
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
      const variants = Array.isArray(product.variants) ? product.variants : [];

      const variant =
        variants.find(
          (v) =>
            (v.size || '').toLowerCase().trim() === itemSize &&
            ((v.color || '').toLowerCase().trim() === itemColor || !itemColor || itemColor === 'standard')
        ) ||
        variants.find((v) => (v.size || '').toLowerCase().trim() === itemSize) ||
        variants[0];

      if (!variant) {
        if ((product.totalStock || 0) < item.quantity) {
          return { success: false, error: `Insufficient stock for ${item.productName || product.name}.` };
        }
      } else if (variant.stock < item.quantity) {
        if ((product.totalStock || 0) >= item.quantity) {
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
      const variants = Array.isArray(product.variants) ? product.variants : [];

      const variant =
        variants.find(
          (v) =>
            (v.size || '').toLowerCase().trim() === itemSize &&
            ((v.color || '').toLowerCase().trim() === itemColor || !itemColor || itemColor === 'standard')
        ) ||
        variants.find((v) => (v.size || '').toLowerCase().trim() === itemSize) ||
        variants[0];

      if (variant) {
        variant.stock = Math.max(0, variant.stock - item.quantity);
      }
      product.totalStock =
        variants.length > 0
          ? variants.reduce((acc, v) => acc + (v.stock || 0), 0)
          : Math.max(0, (product.totalStock || 0) - item.quantity);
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
          const variants = Array.isArray(product.variants) ? product.variants : [];
          const variant =
            variants.find((v) => v.size === item.size && v.color === item.color) ||
            variants.find((v) => v.size === item.size);
          if (variant) {
            variant.stock += item.quantity;
            product.totalStock = variants.reduce((acc, v) => acc + (v.stock || 0), 0);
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

  // ==================== STORE SETTINGS & HOMEPAGE ====================
  public getSettings(): DbStoreSettings {
    return {
      ...this.data.storeSettings,
      reviewApprovalRequired: this.getReviewApprovalRequired(),
      homepage: this.getHomepageSettings(),
    };
  }

  public getHomepageSettings(): DbHomepageSettings {
    const raw = this.data.storeSettings?.homepage;
    const defaults = getDefaultHomepageSettings();
    if (!raw) return defaults;
    return {
      ...defaults,
      ...raw,
      heroStats:
        Array.isArray(raw.heroStats) && raw.heroStats.length > 0
          ? raw.heroStats
          : defaults.heroStats,
    };
  }

  public getResolvedHomepageData(): ResolvedHomepageData {
    const settings = this.getHomepageSettings();
    const defaults = getDefaultHomepageSettings();

    let featuredCard: ResolvedFeaturedHeroCard;

    if (settings.featuredCardSource === 'custom') {
      featuredCard = {
        source: 'custom',
        name: settings.featuredCustomTitleEn || "ROCK'S Heavyweight Streetwear",
        nameBn:
          settings.featuredCustomTitleBn ||
          settings.featuredCustomTitleEn ||
          "রকস হেভিওয়েট স্ট্রিটওয়্যার",
        priceText: settings.featuredCustomPrice || '৳ ১,২৯০',
        imageUrl: settings.featuredCustomImageUrl || '',
        link: settings.featuredCustomLink || '/shop',
        labelEn: settings.featuredLabelEn || 'FEATURED FIT',
        labelBn: settings.featuredLabelBn || 'ফিচার্ড ফিট',
      };
    } else {
      // Pick a product mode
      let targetProduct: DbProduct | null = null;
      if (settings.featuredProductId) {
        targetProduct = this.getProductById(settings.featuredProductId) || null;
        if (targetProduct && targetProduct.status !== 'active') {
          targetProduct = null;
        }
      }

      // Safe fallback if product was deleted or none was selected:
      // Default to the first featured real product (or first active product in store)
      if (!targetProduct) {
        const activeProds = (this.data.products || []).filter((p) => p && p.status === 'active');
        targetProduct =
          activeProds.find((p) => p.featured) ||
          activeProds.find((p) => p.bestseller) ||
          activeProds[0] ||
          null;
      }

      if (targetProduct) {
        const primaryImg =
          (Array.isArray(targetProduct.images) &&
            targetProduct.images.find((img) => img && img.isPrimary)?.url) ||
          targetProduct.images?.[0]?.url ||
          targetProduct.thumbnail ||
          '';

        featuredCard = {
          source: 'product',
          productId: targetProduct.id,
          productSlug: targetProduct.slug,
          name: targetProduct.name,
          nameBn: targetProduct.nameBn || targetProduct.name,
          price: targetProduct.basePrice,
          priceText: `৳ ${targetProduct.basePrice.toLocaleString('en-IN')}`,
          imageUrl: primaryImg,
          link: `/product/${targetProduct.slug}`,
          labelEn: settings.featuredLabelEn || 'FEATURED FIT',
          labelBn: settings.featuredLabelBn || 'ফিচার্ড ফিট',
        };
      } else {
        // Safe fallback if no products exist in the store
        featuredCard = {
          source: 'product',
          name: "ROCK'S Heavyweight Streetwear",
          nameBn: "রকস হেভিওয়েট স্ট্রিটওয়্যার",
          priceText: '৳ ১,২৯০',
          imageUrl: '',
          link: '/shop',
          labelEn: settings.featuredLabelEn || 'FEATURED FIT',
          labelBn: settings.featuredLabelBn || 'ফিচার্ড ফিট',
        };
      }
    }

    return {
      featuredCard,
      heroStats: (settings.heroStats || defaults.heroStats).filter(
        (s) => s && s.enabled !== false
      ),
      announcement: {
        enabled: settings.announcementEnabled !== false,
        textEn: settings.announcementTextEn || defaults.announcementTextEn,
        textBn: settings.announcementTextBn || defaults.announcementTextBn,
      },
      heroContent: {
        badgeEn: settings.heroBadgeEn || defaults.heroBadgeEn!,
        badgeBn: settings.heroBadgeBn || defaults.heroBadgeBn!,
        headingLine1En: settings.heroHeadingLine1En || defaults.heroHeadingLine1En!,
        headingLine1Bn: settings.heroHeadingLine1Bn || defaults.heroHeadingLine1Bn!,
        headingHighlightEn: settings.heroHeadingHighlightEn || defaults.heroHeadingHighlightEn!,
        headingHighlightBn: settings.heroHeadingHighlightBn || defaults.heroHeadingHighlightBn!,
        subtitleEn: settings.heroSubtitleEn || defaults.heroSubtitleEn!,
        subtitleBn: settings.heroSubtitleBn || defaults.heroSubtitleBn!,
        primaryBtnTextEn: settings.heroPrimaryBtnTextEn || defaults.heroPrimaryBtnTextEn!,
        primaryBtnTextBn: settings.heroPrimaryBtnTextBn || defaults.heroPrimaryBtnTextBn!,
        primaryBtnLink: settings.heroPrimaryBtnLink || defaults.heroPrimaryBtnLink!,
        secondaryBtnTextEn: settings.heroSecondaryBtnTextEn || defaults.heroSecondaryBtnTextEn!,
        secondaryBtnTextBn: settings.heroSecondaryBtnTextBn || defaults.heroSecondaryBtnTextBn!,
        secondaryBtnLink: settings.heroSecondaryBtnLink || defaults.heroSecondaryBtnLink!,
      },
      settings,
    };
  }

  public updateHomepageSettings(
    updates: Partial<DbHomepageSettings>,
    actorName: string
  ): DbHomepageSettings {
    const current = this.getHomepageSettings();
    const merged: DbHomepageSettings = {
      ...current,
      ...updates,
      heroStats: Array.isArray(updates.heroStats) ? updates.heroStats : current.heroStats,
    };

    // Validation
    if (merged.featuredCardSource === 'custom' && merged.featuredCustomImageUrl) {
      const url = merged.featuredCustomImageUrl.trim();
      if (url.startsWith('data:image') || url.includes('base64,')) {
        throw new Error('Base64 images are not allowed. Please provide a direct HTTPS image URL.');
      }
      if (!url.startsWith('https://')) {
        throw new Error('Image URL must be a valid secure URL starting with https://.');
      }
      merged.featuredCustomImageUrl = url;
    }

    this.updateSettings({ homepage: merged }, actorName);
    return merged;
  }

  public updateSettings(updates: Partial<DbStoreSettings>, actorName: string): DbStoreSettings {
    if (updates.homepage) {
      if (
        updates.homepage.featuredCardSource === 'custom' &&
        updates.homepage.featuredCustomImageUrl
      ) {
        const url = updates.homepage.featuredCustomImageUrl.trim();
        if (url.startsWith('data:image') || url.includes('base64,')) {
          throw new Error('Base64 images are not allowed. Please provide a direct HTTPS image URL.');
        }
        if (!url.startsWith('https://')) {
          throw new Error('Image URL must be a valid secure URL starting with https://.');
        }
      }
    }

    this.data.storeSettings = {
      ...this.data.storeSettings,
      ...updates,
      reviewApprovalRequired:
        updates.reviewApprovalRequired !== undefined
          ? Boolean(updates.reviewApprovalRequired)
          : this.getReviewApprovalRequired(),
      updatedAt: new Date().toISOString(),
      updatedBy: actorName,
    };
    this.saveSync();
    FirestoreSyncService.syncStoreSettings(this.data.storeSettings).catch(() => {});
    return this.data.storeSettings;
  }

  // ==================== CUSTOMER REVIEWS ====================
  public getReviewApprovalRequired(): boolean {
    return this.data.storeSettings?.reviewApprovalRequired !== false;
  }

  public setReviewApprovalRequired(enabled: boolean, actorName: string = 'Admin'): DbStoreSettings {
    return this.updateSettings({ reviewApprovalRequired: Boolean(enabled) }, actorName);
  }

  private computePublishedStatsForProductId(productId: string): {
    averageRating: number;
    reviewCount: number;
  } {
    const reviews = Array.isArray(this.data.reviews) ? this.data.reviews : [];
    const published = reviews.filter(
      (r) =>
        r &&
        r.status === 'published' &&
        String(r.productId).toLowerCase() === String(productId).toLowerCase()
    );
    const reviewCount = published.length;
    if (reviewCount === 0) {
      return { averageRating: 0, reviewCount: 0 };
    }
    const sum = published.reduce(
      (acc, r) => acc + Math.min(5, Math.max(1, Math.round(Number(r.rating) || 0))),
      0
    );
    const averageRating = Number((sum / reviewCount).toFixed(1));
    return { averageRating, reviewCount };
  }

  private withPublishedReviewStats(product: DbProduct): DbProduct {
    const { averageRating, reviewCount } = this.computePublishedStatsForProductId(product.id);
    product.rating = averageRating;
    product.reviewCount = reviewCount;
    return product;
  }

  public recalculateProductReviewStats(
    productId: string,
    syncToCloud: boolean = true
  ): { averageRating: number; reviewCount: number } {
    const { averageRating, reviewCount } = this.computePublishedStatsForProductId(productId);
    const idx = this.data.products.findIndex(
      (p) => p && String(p.id).toLowerCase() === String(productId).toLowerCase()
    );
    if (idx !== -1) {
      const prod = this.data.products[idx];
      prod.rating = averageRating;
      prod.reviewCount = reviewCount;
      prod.updatedAt = new Date().toISOString();
      if (syncToCloud) {
        const guard = wouldRemoveOrShortenImageData(prod, prod);
        if (!guard.unsafe) {
          FirestoreSyncService.syncProduct(prod).catch(() => {});
        }
      }
    }
    return { averageRating, reviewCount };
  }

  public recalculateAllProductReviewStats(syncChangedToCloud: boolean = false): void {
    if (!Array.isArray(this.data.products)) return;
    for (const prod of this.data.products) {
      if (!prod) continue;
      const prevRating = prod.rating || 0;
      const prevCount = prod.reviewCount || 0;
      const { averageRating, reviewCount } = this.computePublishedStatsForProductId(prod.id);
      prod.rating = averageRating;
      prod.reviewCount = reviewCount;
      if (syncChangedToCloud && (prevRating !== averageRating || prevCount !== reviewCount)) {
        const guard = wouldRemoveOrShortenImageData(prod, prod);
        if (!guard.unsafe) {
          FirestoreSyncService.syncProduct(prod).catch(() => {});
        }
      }
    }
  }

  public getPublishedReviewsForProduct(productIdentifier: string): {
    productId: string;
    averageRating: number;
    reviewCount: number;
    reviews: {
      id: string;
      productId: string;
      rating: number;
      name: string;
      comment: string;
      createdAt: string;
    }[];
  } {
    const foundProduct = this.findProduct(productIdentifier);
    const resolvedProductId = foundProduct ? foundProduct.id : String(productIdentifier || '').trim();
    const allReviews = Array.isArray(this.data.reviews) ? this.data.reviews : [];

    const published = allReviews
      .filter(
        (r) =>
          r &&
          r.status === 'published' &&
          String(r.productId).toLowerCase() === resolvedProductId.toLowerCase()
      )
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .map((r) => ({
        id: r.id,
        productId: r.productId,
        rating: Math.min(5, Math.max(1, Math.round(Number(r.rating) || 5))),
        name: r.name,
        comment: r.comment,
        createdAt: r.createdAt,
      }));

    const reviewCount = published.length;
    const averageRating =
      reviewCount > 0
        ? Number((published.reduce((sum, r) => sum + r.rating, 0) / reviewCount).toFixed(1))
        : 0;

    return {
      productId: resolvedProductId,
      averageRating,
      reviewCount,
      reviews: published,
    };
  }

  public hasDuplicateReview(productId: string, name: string, comment: string): boolean {
    const normProductId = String(productId || '').trim().toLowerCase();
    const normName = String(name || '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');
    const normComment = String(comment || '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');

    const allReviews = Array.isArray(this.data.reviews) ? this.data.reviews : [];
    return allReviews.some((r) => {
      if (!r) return false;
      const rProd = String(r.productId || '').trim().toLowerCase();
      const rName = String(r.name || '')
        .trim()
        .toLowerCase()
        .replace(/\s+/g, ' ');
      const rComment = String(r.comment || '')
        .trim()
        .toLowerCase()
        .replace(/\s+/g, ' ');
      return rProd === normProductId && rName === normName && rComment === normComment;
    });
  }

  public createReview(input: {
    productId: string;
    rating: number;
    name: string;
    comment: string;
    phoneOrOrderNumber?: string;
    status?: ReviewStatus;
    createdAt?: string;
    createdByAdmin?: boolean;
    adminActorName?: string;
  }): {
    success: boolean;
    review?: DbReview;
    averageRating?: number;
    reviewCount?: number;
    error?: string;
  } {
    const product = this.findProduct(input.productId);
    if (!product) {
      return { success: false, error: 'Product not found' };
    }

    if (!Array.isArray(this.data.reviews)) {
      this.data.reviews = [];
    }

    const now = new Date().toISOString();
    const approvalRequired = this.getReviewApprovalRequired();
    const initialStatus: ReviewStatus =
      input.status && (input.status === 'published' || input.status === 'pending' || input.status === 'hidden')
        ? input.status
        : approvalRequired
        ? 'pending'
        : 'published';

    const customDate =
      input.createdAt && !isNaN(new Date(input.createdAt).getTime())
        ? new Date(input.createdAt).toISOString()
        : now;

    const review: DbReview = {
      id: `rev-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
      productId: product.id,
      productName: product.name,
      rating: Math.min(5, Math.max(1, Math.round(Number(input.rating)))),
      name: String(input.name).trim(),
      comment: String(input.comment).trim(),
      ...(input.phoneOrOrderNumber && String(input.phoneOrOrderNumber).trim()
        ? { phoneOrOrderNumber: String(input.phoneOrOrderNumber).trim() }
        : {}),
      status: initialStatus,
      createdAt: customDate,
      updatedAt: now,
      ...(input.createdByAdmin ? { createdByAdmin: true } : {}),
      ...(input.adminActorName ? { adminActorName: input.adminActorName } : {}),
    };

    this.data.reviews.unshift(review);
    const stats = this.recalculateProductReviewStats(product.id, true);

    if (input.createdByAdmin) {
      this.addAuditLog({
        id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        actorId: 'admin',
        actorName: input.adminActorName || 'Admin',
        actorRole: 'admin',
        action: 'create_review',
        targetType: 'review',
        targetId: review.id,
        details: {
          productId: product.id,
          productName: product.name,
          rating: review.rating,
          reviewerName: review.name,
          status: review.status,
        },
        timestamp: now,
      });
    }

    this.saveSync();
    FirestoreSyncService.syncReview(review).catch(() => {});

    return {
      success: true,
      review,
      averageRating: stats.averageRating,
      reviewCount: stats.reviewCount,
    };
  }

  public getAdminReviews(params?: {
    status?: string;
    productId?: string;
    search?: string;
  }): {
    reviews: DbReview[];
    total: number;
    pendingCount: number;
    publishedCount: number;
    hiddenCount: number;
    reviewApprovalRequired: boolean;
  } {
    const allReviews = (Array.isArray(this.data.reviews) ? this.data.reviews : [])
      .filter(Boolean)
      .map((r) => {
        const prod = this.getProductById(r.productId);
        return {
          ...r,
          productName: prod?.name || r.productName || r.productId,
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const pendingCount = allReviews.filter((r) => r.status === 'pending').length;
    const publishedCount = allReviews.filter((r) => r.status === 'published').length;
    const hiddenCount = allReviews.filter((r) => r.status === 'hidden').length;

    let filtered = [...allReviews];

    if (params?.status && params.status !== 'all') {
      const targetStatus = params.status.toLowerCase().trim();
      filtered = filtered.filter((r) => r.status === targetStatus);
    }

    if (params?.productId && params.productId !== 'all') {
      const targetProdId = params.productId.toLowerCase().trim();
      filtered = filtered.filter((r) => String(r.productId).toLowerCase() === targetProdId);
    }

    if (params?.search && params.search.trim()) {
      const q = params.search.toLowerCase().trim();
      filtered = filtered.filter(
        (r) =>
          String(r.name || '')
            .toLowerCase()
            .includes(q) ||
          String(r.comment || '')
            .toLowerCase()
            .includes(q) ||
          String(r.productName || '')
            .toLowerCase()
            .includes(q) ||
          String(r.phoneOrOrderNumber || '')
            .toLowerCase()
            .includes(q)
      );
    }

    return {
      reviews: filtered,
      total: filtered.length,
      pendingCount,
      publishedCount,
      hiddenCount,
      reviewApprovalRequired: this.getReviewApprovalRequired(),
    };
  }

  public getPendingReviewsCount(): number {
    const allReviews = Array.isArray(this.data.reviews) ? this.data.reviews : [];
    return allReviews.filter((r) => r && r.status === 'pending').length;
  }

  public getReviewById(id: string): DbReview | undefined {
    if (!id || !Array.isArray(this.data.reviews)) return undefined;
    return this.data.reviews.find((r) => r && r.id === id);
  }

  public updateReviewStatus(
    id: string,
    status: ReviewStatus,
    actorName: string = 'Admin'
  ): {
    review: DbReview;
    averageRating: number;
    reviewCount: number;
  } | null {
    if (!Array.isArray(this.data.reviews)) return null;
    const idx = this.data.reviews.findIndex((r) => r && r.id === id);
    if (idx === -1) return null;

    const prevStatus = this.data.reviews[idx].status;
    this.data.reviews[idx] = {
      ...this.data.reviews[idx],
      status,
      updatedAt: new Date().toISOString(),
    };

    const updated = this.data.reviews[idx];
    const stats = this.recalculateProductReviewStats(updated.productId, true);

    this.addAuditLog({
      id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      actorId: 'admin',
      actorName,
      actorRole: 'admin',
      action: `review_${status}`,
      targetType: 'review',
      targetId: updated.id,
      details: {
        productId: updated.productId,
        productName: updated.productName,
        reviewerName: updated.name,
        rating: updated.rating,
        previousStatus: prevStatus,
        newStatus: status,
        productAverageRating: stats.averageRating,
        productReviewCount: stats.reviewCount,
      },
      timestamp: new Date().toISOString(),
    });

    this.saveSync();
    FirestoreSyncService.syncReview(updated).catch(() => {});

    return {
      review: updated,
      averageRating: stats.averageRating,
      reviewCount: stats.reviewCount,
    };
  }

  public deleteReview(
    id: string,
    actorName: string = 'Admin'
  ): {
    deleted: boolean;
    productId?: string;
    averageRating?: number;
    reviewCount?: number;
  } {
    if (!Array.isArray(this.data.reviews)) return { deleted: false };
    const existing = this.data.reviews.find((r) => r && r.id === id);
    if (!existing) return { deleted: false };

    this.data.reviews = this.data.reviews.filter((r) => r && r.id !== id);
    const stats = this.recalculateProductReviewStats(existing.productId, true);

    this.addAuditLog({
      id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      actorId: 'admin',
      actorName,
      actorRole: 'admin',
      action: 'review_deleted',
      targetType: 'review',
      targetId: existing.id,
      details: {
        productId: existing.productId,
        productName: existing.productName,
        reviewerName: existing.name,
        rating: existing.rating,
        previousStatus: existing.status,
        productAverageRating: stats.averageRating,
        productReviewCount: stats.reviewCount,
      },
      timestamp: new Date().toISOString(),
    });

    this.saveSync();
    FirestoreSyncService.deleteReview(id).catch(() => {});

    return {
      deleted: true,
      productId: existing.productId,
      averageRating: stats.averageRating,
      reviewCount: stats.reviewCount,
    };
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

  public getAuditLogs(limitOrOptions: number | { limit?: number } = 100): DbAuditLog[] {
    const limit = typeof limitOrOptions === 'number' ? limitOrOptions : (limitOrOptions?.limit ?? 100);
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
      const existing = normalizeProduct(this.data.products[existingIndex], existingIndex);
      const updated = normalizeProduct(
        {
          ...existing,
          ...productData,
          id: existing.id, // Preserve original ID
          sku: productData.sku || existing.sku,
          updatedAt: now,
        },
        existingIndex
      );
      this.data.products[existingIndex] = updated;
      this.saveSync();
      FirestoreSyncService.syncProduct(updated).catch(() => {});
      return { action: 'updated', product: updated };
    } else {
      const id = productData.id || `prod-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      const created = normalizeProduct({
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
        images: Array.isArray(productData.images) ? productData.images : [],
        thumbnail: productData.thumbnail || 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=800',
        availableSizes:
          Array.isArray(productData.availableSizes)
            ? productData.availableSizes
            : Array.isArray((productData as any).sizes)
            ? (productData as any).sizes
            : [],
        availableColors:
          Array.isArray(productData.availableColors)
            ? productData.availableColors
            : Array.isArray((productData as any).colors)
            ? (productData as any).colors
            : [],
        variants: Array.isArray(productData.variants)
          ? productData.variants
          : [],
        totalStock: productData.totalStock ?? 0,
        lowStockThreshold: productData.lowStockThreshold || 5,
        tags: Array.isArray(productData.tags) ? productData.tags : ['streetwear'],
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
      });
      this.data.products.unshift(created);
      this.saveSync();
      FirestoreSyncService.syncProduct(created).catch(() => {});
      return { action: 'created', product: created };
    }
  }
}

// Global database singleton
export const db = new RocksDatabase();
