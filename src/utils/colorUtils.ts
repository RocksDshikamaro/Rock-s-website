/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Known color names mapped to accurate hex codes.
 * Used across Storefront, Admin Product Edit form, Sheet Import, and Server Normalization
 * so known colors automatically suggest their real hex and unknown colors never silently default to black.
 */
export const KNOWN_COLOR_HEX_MAP: Record<string, string> = {
  // Blacks & Charcoals
  black: '#111827',
  'onyx black': '#111827',
  'pure black': '#0F172A',
  'deep pitch black': '#0F172A',
  'pitch black': '#0F172A',
  'stealth black': '#111827',
  'abyss black': '#090D16',
  'jet black': '#090D16',
  'matte black': '#18181B',
  'washed black': '#1C1917',
  'faded black': '#1F2937',
  'carbon black': '#1E293B',
  charcoal: '#334155',
  'midnight charcoal': '#1E293B',
  'dark charcoal': '#1E293B',
  'dark slate': '#1E293B',
  slate: '#475569',
  'slate mineral': '#334155',

  // Whites, Creams & Neutrals
  white: '#FFFFFF',
  'pure white': '#F8FAFC',
  'snow white': '#FFFFFF',
  'off white': '#F8FAFC',
  'off-white': '#F5F5F4',
  cream: '#FEF3C7',
  ivory: '#FFFFF0',
  bone: '#E7E5E4',
  ecru: '#F5F5DC',
  pearl: '#F1F5F9',

  // Greys & Silvers
  grey: '#6B7280',
  gray: '#6B7280',
  'light grey': '#D1D5DB',
  'light gray': '#D1D5DB',
  'heather grey': '#9CA3AF',
  'heather gray': '#9CA3AF',
  'ash grey': '#9CA3AF',
  'ash gray': '#9CA3AF',
  silver: '#CBD5E1',
  'dark grey': '#374151',
  'dark gray': '#374151',
  'graphite grey': '#374151',
  'graphite gray': '#374151',
  'vintage acid grey': '#4B5563',
  'washed grey': '#4B5563',
  'washed gray': '#4B5563',
  gunmetal: '#334155',

  // Pinks, Roses & Magentas
  pink: '#EC4899',
  'hot pink': '#DB2777',
  'baby pink': '#F472B6',
  'light pink': '#F9A8D4',
  'pastel pink': '#FBCFE8',
  'blush pink': '#F472B6',
  blush: '#F472B6',
  'dusty pink': '#E11D48',
  'rose pink': '#F43F5E',
  rose: '#F43F5E',
  magenta: '#D946EF',
  fuchsia: '#C026D3',

  // Reds, Maroons & Burgundies
  red: '#DC2626',
  'crimson red': '#B91C1C',
  crimson: '#B91C1C',
  'scarlet red': '#EF4444',
  scarlet: '#EF4444',
  'cherry red': '#BE123C',
  cherry: '#BE123C',
  'blood red': '#991B1B',
  ruby: '#E11D48',
  maroon: '#831843',
  burgundy: '#7F1D1D',
  wine: '#7F1D1D',
  brick: '#9A3412',

  // Oranges, Corals & Rusts
  orange: '#FF8A32',
  'clay orange': '#FF8A32',
  'burnt orange': '#C2410C',
  'neon orange': '#FF6B00',
  'sunset orange': '#FB923C',
  coral: '#FB7185',
  peach: '#FDBA74',
  rust: '#B45309',
  terracotta: '#C2410C',
  amber: '#F59E0B',

  // Yellows & Golds
  yellow: '#EAB308',
  'lemon yellow': '#FACC15',
  mustard: '#CA8A04',
  'mustard yellow': '#CA8A04',
  gold: '#D97706',
  'cyber yellow': '#FACC15',

  // Blues, Navies & Cyans
  blue: '#2563EB',
  'royal blue': '#1D4ED8',
  'cobalt blue': '#1E40AF',
  'electric blue': '#3B82F6',
  navy: '#1E3A8A',
  'navy blue': '#1E3A8A',
  'midnight blue': '#172554',
  'stonewashed indigo': '#1E3A8A',
  indigo: '#3730A3',
  denim: '#1E40AF',
  'sky blue': '#38BDF8',
  'sky frost': '#38BDF8',
  'sky electric': '#38BDF8',
  'electric sky': '#38BDF8',
  'sky blue accent': '#38BDF8',
  'sky mineral wash': '#38BDF8',
  'light blue': '#7DD3FC',
  'baby blue': '#93C5FD',
  'ice blue': '#BAE6FD',
  teal: '#0D9488',
  cyan: '#06B6D4',
  aqua: '#22D3EE',
  turquoise: '#14B8A6',

  // Greens, Olives & Sages
  green: '#15803D',
  'forest green': '#14532D',
  'bottle green': '#064E3B',
  'emerald green': '#10B981',
  emerald: '#10B981',
  'lime green': '#84CC16',
  lime: '#84CC16',
  mint: '#6EE7B7',
  'mint green': '#6EE7B7',
  sage: '#84A98C',
  'sage green': '#84A98C',
  olive: '#4B5320',
  'olive green': '#4B5320',
  'washed olive': '#4B5563',
  'military olive': '#3F4F38',
  'army green': '#3F4F38',
  khaki: '#C3B091',

  // Browns, Tans & Beiges
  beige: '#D4B996',
  sand: '#E2D9C8',
  tan: '#D2B48C',
  camel: '#C19A6B',
  taupe: '#A8A29E',
  brown: '#78350F',
  'dark brown': '#451A03',
  coffee: '#6F4E37',
  chocolate: '#5C3317',
  mocha: '#78350F',
  espresso: '#3E2723',

  // Purples, Lavenders & Violets
  purple: '#7E22CE',
  'royal purple': '#6B21A8',
  'deep purple': '#581C87',
  lavender: '#C084FC',
  lilac: '#D8B4FE',
  violet: '#8B5CF6',
  plum: '#701A75',
};

const KEYWORD_PRIORITY: [string, string][] = [
  ['hot pink', '#DB2777'],
  ['baby pink', '#F472B6'],
  ['light pink', '#F9A8D4'],
  ['rose', '#F43F5E'],
  ['pink', '#EC4899'],
  ['crimson', '#B91C1C'],
  ['scarlet', '#EF4444'],
  ['maroon', '#831843'],
  ['burgundy', '#7F1D1D'],
  ['wine', '#7F1D1D'],
  ['red', '#DC2626'],
  ['clay orange', '#FF8A32'],
  ['burnt orange', '#C2410C'],
  ['coral', '#FB7185'],
  ['peach', '#FDBA74'],
  ['rust', '#B45309'],
  ['orange', '#FF8A32'],
  ['mustard', '#CA8A04'],
  ['gold', '#D97706'],
  ['yellow', '#EAB308'],
  ['off-white', '#F5F5F4'],
  ['off white', '#F8FAFC'],
  ['pure white', '#F8FAFC'],
  ['cream', '#FEF3C7'],
  ['ivory', '#FFFFF0'],
  ['white', '#FFFFFF'],
  ['navy', '#1E3A8A'],
  ['indigo', '#1E3A8A'],
  ['sky', '#38BDF8'],
  ['royal blue', '#1D4ED8'],
  ['baby blue', '#93C5FD'],
  ['light blue', '#7DD3FC'],
  ['teal', '#0D9488'],
  ['cyan', '#06B6D4'],
  ['turquoise', '#14B8A6'],
  ['blue', '#2563EB'],
  ['forest green', '#14532D'],
  ['emerald', '#10B981'],
  ['mint', '#6EE7B7'],
  ['sage', '#84A98C'],
  ['military olive', '#3F4F38'],
  ['washed olive', '#4B5563'],
  ['olive', '#4B5320'],
  ['army', '#3F4F38'],
  ['lime', '#84CC16'],
  ['green', '#15803D'],
  ['khaki', '#C3B091'],
  ['beige', '#D4B996'],
  ['sand', '#E2D9C8'],
  ['tan', '#D2B48C'],
  ['camel', '#C19A6B'],
  ['coffee', '#6F4E37'],
  ['chocolate', '#5C3317'],
  ['mocha', '#78350F'],
  ['brown', '#78350F'],
  ['lavender', '#C084FC'],
  ['lilac', '#D8B4FE'],
  ['violet', '#8B5CF6'],
  ['magenta', '#D946EF'],
  ['plum', '#701A75'],
  ['purple', '#7E22CE'],
  ['midnight charcoal', '#1E293B'],
  ['charcoal', '#334155'],
  ['slate', '#475569'],
  ['light grey', '#D1D5DB'],
  ['light gray', '#D1D5DB'],
  ['dark grey', '#374151'],
  ['dark gray', '#374151'],
  ['acid grey', '#4B5563'],
  ['washed grey', '#4B5563'],
  ['silver', '#CBD5E1'],
  ['grey', '#6B7280'],
  ['gray', '#6B7280'],
  ['pure black', '#0F172A'],
  ['pitch black', '#0F172A'],
  ['washed black', '#1C1917'],
  ['faded black', '#1F2937'],
  ['onyx', '#111827'],
  ['black', '#111827'],
];

/**
 * Checks whether a string is a valid 3-digit or 6-digit CSS hex color.
 */
export function isValidHexColor(hex?: string | null): boolean {
  if (!hex || typeof hex !== 'string') return false;
  return /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(hex.trim());
}

/**
 * Normalizes a 3-digit or 6-digit hex string to uppercase `#RRGGBB`.
 */
export function normalizeHexColor(hex: string): string {
  const trimmed = hex.trim();
  if (/^#[0-9A-Fa-f]{3}$/.test(trimmed)) {
    const r = trimmed[1];
    const g = trimmed[2];
    const b = trimmed[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return trimmed.toUpperCase();
}

/**
 * Suggests a hex code for a color name if it matches a known color.
 * Returns `null` when the color name does not match any known color —
 * NEVER silently defaults to black (`#111827`).
 */
export function suggestColorHex(colorName?: string | null): string | null {
  if (!colorName || typeof colorName !== 'string') return null;
  const cleaned = colorName
    .toLowerCase()
    .replace(/(#[0-9a-f]{3,6})/gi, '')
    .replace(/[()[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return null;

  if (KNOWN_COLOR_HEX_MAP[cleaned]) {
    return KNOWN_COLOR_HEX_MAP[cleaned];
  }

  for (const [keyword, hex] of KEYWORD_PRIORITY) {
    // Match whole word or phrase boundaries
    const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(?:^|\\b|\\s|-)${escaped}(?:$|\\b|\\s|-)`, 'i');
    if (regex.test(cleaned)) {
      return hex;
    }
  }

  return null;
}

/**
 * Neutral placeholder hex used ONLY when a color is unknown and has no valid hex yet,
 * so the UI never silently claims the color is black (`#111827`).
 */
export const UNKNOWN_COLOR_PLACEHOLDER_HEX = '#94A3B8';

/**
 * Given a color name and the list of `colorHex` values from its variants (plus optional fallback hex),
 * resolves a single unified hex for that color:
 * 1. If variants have valid hexes, picks the MOST COMMON valid hex.
 *    (Special case: if the color name is a known non-black color like "Pink" or "Red",
 *     and some/all variants had the old silent `#111827` black default, non-`#111827` valid hexes
 *     or the known color's suggested hex take precedence.)
 * 2. If no variants have a valid hex, uses `fallbackHex` (if valid) or `suggestColorHex(colorName)`.
 * 3. If still unknown, returns `UNKNOWN_COLOR_PLACEHOLDER_HEX` (`#94A3B8`) and sets `needsManualHex: true`.
 */
export function resolveMostCommonHexForColor(
  colorName: string,
  variantHexes: (string | undefined | null)[],
  fallbackHex?: string | null
): {
  hex: string;
  needsManualHex: boolean;
  hadMixedHexes: boolean;
  hadMissingHex: boolean;
} {
  const suggested = suggestColorHex(colorName);
  const isKnownBlackOrDark =
    suggested === '#111827' ||
    suggested === '#0F172A' ||
    suggested === '#090D16' ||
    suggested === '#18181B' ||
    suggested === '#1C1917' ||
    suggested === '#1F2937';

  let hadMissingHex = false;
  const validHexCounts = new Map<string, number>();

  for (const raw of variantHexes) {
    if (!raw || typeof raw !== 'string' || !isValidHexColor(raw)) {
      hadMissingHex = true;
      continue;
    }
    const norm = normalizeHexColor(raw);
    validHexCounts.set(norm, (validHexCounts.get(norm) || 0) + 1);
  }

  const distinctHexes = Array.from(validHexCounts.keys());
  const hadMixedHexes = distinctHexes.length > 1;

  // If the color name is a known non-black color (e.g., "Pink", "Red", "White")
  // and `#111827` appears alongside another valid hex or alone due to legacy silent black default:
  if (suggested && !isKnownBlackOrDark && validHexCounts.has('#111827')) {
    if (distinctHexes.length > 1) {
      validHexCounts.delete('#111827');
    } else {
      // Only `#111827` was present on a known non-black color name (e.g. "Pink" with `#111827`)
      return {
        hex: suggested,
        needsManualHex: false,
        hadMixedHexes: false,
        hadMissingHex: true,
      };
    }
  }

  // Pick the most common valid hex among the variants
  let bestHex: string | null = null;
  let bestCount = -1;
  for (const [hex, count] of validHexCounts.entries()) {
    if (count > bestCount) {
      bestCount = count;
      bestHex = hex;
    }
  }

  if (bestHex) {
    // Check if an unknown color name only has `#111827` (legacy default)
    const isUnknownWithLegacyBlack =
      !suggested && bestHex === '#111827' && colorName.trim().toLowerCase() !== 'standard';
    return {
      hex: bestHex,
      needsManualHex: isUnknownWithLegacyBlack,
      hadMixedHexes,
      hadMissingHex,
    };
  }

  // Fallback to existing color list hex if valid (and not legacy silent `#111827` on a known non-black color)
  if (fallbackHex && isValidHexColor(fallbackHex)) {
    const normFallback = normalizeHexColor(fallbackHex);
    if (!(suggested && !isKnownBlackOrDark && normFallback === '#111827')) {
      return {
        hex: normFallback,
        needsManualHex: !suggested && normFallback === '#111827',
        hadMixedHexes,
        hadMissingHex: true,
      };
    }
  }

  if (suggested) {
    return {
      hex: suggested,
      needsManualHex: false,
      hadMixedHexes,
      hadMissingHex: true,
    };
  }

  return {
    hex: UNKNOWN_COLOR_PLACEHOLDER_HEX,
    needsManualHex: true,
    hadMixedHexes,
    hadMissingHex: true,
  };
}

/**
 * Returns true if the given string is a `data:` base64 URI.
 */
export function isBase64DataUrl(rawUrl?: string | null): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  return rawUrl.trim().toLowerCase().startsWith('data:');
}

/**
 * Normalizes an image URL when READING or DISPLAYING existing products:
 * - Converts Google Drive share links to direct `lh3.googleusercontent.com` short URLs.
 * - NEVER deletes, strips, or shortens existing `data:image/...` base64 URLs so existing
 *   products keep working on the storefront and in Admin until the user replaces them.
 */
export function normalizeExistingImageUrl(rawUrl?: string | null): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  // Keep existing base64 data URIs intact on read/display
  if (trimmed.toLowerCase().startsWith('data:')) {
    return trimmed;
  }

  // Convert Google Drive share URLs to direct image URLs
  const driveMatch =
    trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) ||
    trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (driveMatch && driveMatch[1] && trimmed.includes('drive.google.com')) {
    return `https://lh3.googleusercontent.com/d/${driveMatch[1]}`;
  }

  return trimmed;
}

/**
 * Validates and sanitizes an image URL for NEW saves / pasting a new URL in Admin:
 * - Converts Google Drive share links into direct CDN image URLs.
 * - Rejects `data:` base64 strings and overly long strings (> 2048 chars).
 */
export function sanitizeShortImageUrl(rawUrl?: string | null): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  // Reject base64 data URIs on new saves
  if (trimmed.toLowerCase().startsWith('data:')) {
    return null;
  }

  // Reject excessively long non-short strings (> 2048 chars)
  if (trimmed.length > 2048) {
    return null;
  }

  // Convert Google Drive share URLs to direct image URLs
  const driveMatch =
    trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) ||
    trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (driveMatch && driveMatch[1] && trimmed.includes('drive.google.com')) {
    return `https://lh3.googleusercontent.com/d/${driveMatch[1]}`;
  }

  return trimmed;
}

/**
 * Checks whether a product object contains any `data:` base64 URLs
 * in `images`, `thumbnail`, `image`, or `colorImages`.
 */
export function productHasBase64Images(product: any): boolean {
  if (!product || typeof product !== 'object') return false;

  if (isBase64DataUrl(product.thumbnail) || isBase64DataUrl(product.image)) {
    return true;
  }

  if (Array.isArray(product.images)) {
    for (const img of product.images) {
      const url = typeof img === 'string' ? img : img?.url;
      if (isBase64DataUrl(url)) {
        return true;
      }
    }
  }

  if (product.colorImages && typeof product.colorImages === 'object') {
    for (const urls of Object.values(product.colorImages)) {
      if (Array.isArray(urls)) {
        for (const u of urls) {
          const url = typeof u === 'string' ? u : (u as any)?.url;
          if (isBase64DataUrl(url)) {
            return true;
          }
        }
      } else if (typeof urls === 'string' && isBase64DataUrl(urls)) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Normalizes `product.colorImages` (and any `colorName` fields on `product.images`)
 * into a clean `{ "<colorName>": [url1, url2, ...] }` map.
 * By default (`allowExistingBase64 = true`), existing base64 images are preserved on load/read.
 * Pass `allowExistingBase64 = false` when sanitizing for new saves.
 */
export function normalizeColorImagesMap(
  rawColorImages: any,
  rawImages?: any[],
  knownColorNames?: string[],
  allowExistingBase64: boolean = true
): Record<string, string[]> {
  const result: Record<string, string[]> = {};

  const resolveCanonicalColorKey = (inputKey: string): string => {
    const trimmed = inputKey.trim();
    if (!trimmed) return '';
    if (Array.isArray(knownColorNames)) {
      const match = knownColorNames.find(
        (name) => typeof name === 'string' && name.trim().toLowerCase() === trimmed.toLowerCase()
      );
      if (match) return match.trim();
    }
    const existingKey = Object.keys(result).find(
      (k) => k.toLowerCase() === trimmed.toLowerCase()
    );
    return existingKey || trimmed;
  };

  const addUrlForColor = (rawColor: string, rawUrl: any) => {
    const canonicalColor = resolveCanonicalColorKey(rawColor);
    if (!canonicalColor) return;
    const urlStr = typeof rawUrl === 'string' ? rawUrl : typeof rawUrl?.url === 'string' ? rawUrl.url : '';
    const cleanUrl = allowExistingBase64
      ? normalizeExistingImageUrl(urlStr)
      : sanitizeShortImageUrl(urlStr);
    if (!cleanUrl) return;
    if (!result[canonicalColor]) {
      result[canonicalColor] = [];
    }
    if (!result[canonicalColor].includes(cleanUrl)) {
      result[canonicalColor].push(cleanUrl);
    }
  };

  if (rawColorImages && typeof rawColorImages === 'object' && !Array.isArray(rawColorImages)) {
    for (const [colorKey, urls] of Object.entries(rawColorImages)) {
      if (Array.isArray(urls)) {
        for (const u of urls) {
          addUrlForColor(colorKey, u);
        }
      } else if (typeof urls === 'string') {
        addUrlForColor(colorKey, urls);
      }
    }
  }

  // Also support images with a `color` or `colorName` property
  if (Array.isArray(rawImages)) {
    for (const img of rawImages) {
      if (img && typeof img === 'object') {
        const imgColor =
          typeof img.colorName === 'string' && img.colorName.trim()
            ? img.colorName.trim()
            : typeof img.color === 'string' && img.color.trim()
            ? img.color.trim()
            : '';
        if (imgColor && typeof img.url === 'string') {
          addUrlForColor(imgColor, img.url);
        }
      }
    }
  }

  return result;
}

/**
 * Returns the gallery images for a given selected color on the storefront.
 * If the selected color has images assigned in `product.colorImages` (or `product.images` with `colorName`),
 * returns those images. Otherwise falls back to `product.images` (default gallery).
 * Preserves existing `data:image` base64 images so storefront products continue to display them until replaced.
 */
export function getImagesForColor(
  product: any,
  colorName?: string | null
): { id: string; url: string; alt: string; isPrimary?: boolean; colorName?: string }[] {
  const prodName = product?.name || 'Product';
  const defaultImagesRaw = Array.isArray(product?.images) ? product.images : [];
  const defaultImages = defaultImagesRaw
    .map((img: any, idx: number) => {
      const rawUrl = typeof img === 'string' ? img : img?.url;
      const cleanUrl = normalizeExistingImageUrl(rawUrl);
      if (!cleanUrl) return null;
      return {
        id: (typeof img === 'object' && img?.id) || `img-default-${idx}`,
        url: cleanUrl,
        alt: (typeof img === 'object' && img?.alt) || prodName,
        isPrimary: typeof img === 'object' ? Boolean(img?.isPrimary ?? idx === 0) : idx === 0,
        ...(typeof img === 'object' && img?.colorName ? { colorName: img.colorName } : {}),
      };
    })
    .filter(Boolean) as { id: string; url: string; alt: string; isPrimary?: boolean; colorName?: string }[];

  const fallbackThumb = normalizeExistingImageUrl(product?.thumbnail);
  const safeDefaultGallery =
    defaultImages.length > 0
      ? defaultImages
      : fallbackThumb
      ? [{ id: 'img-thumb', url: fallbackThumb, alt: prodName, isPrimary: true }]
      : [];

  const targetColor = typeof colorName === 'string' ? colorName.trim() : '';
  if (!targetColor) {
    return safeDefaultGallery;
  }

  const colorMap = normalizeColorImagesMap(product?.colorImages, product?.images, undefined, true);
  const matchingKey = Object.keys(colorMap).find(
    (k) => k.toLowerCase() === targetColor.toLowerCase()
  );

  if (matchingKey && Array.isArray(colorMap[matchingKey]) && colorMap[matchingKey].length > 0) {
    return colorMap[matchingKey].map((url, idx) => ({
      id: `img-col-${matchingKey.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${idx}`,
      url,
      alt: `${prodName} - ${matchingKey}`,
      isPrimary: idx === 0,
      colorName: matchingKey,
    }));
  }

  return safeDefaultGallery;
}

/**
 * Returns the primary (first) image URL for a specific color (or the product's default color when `colorName` is omitted),
 * falling back to the product's default gallery images.
 */
export function getPrimaryImageForColor(product: any, colorName?: string | null): string {
  const effectiveColor =
    typeof colorName === 'string' && colorName.trim()
      ? colorName.trim()
      : product?.availableColors?.[0]?.name ||
        product?.colors?.[0]?.name ||
        product?.variants?.find((v: any) => v && v.active !== false)?.color ||
        '';

  const colorGallery = getImagesForColor(product, effectiveColor);
  if (colorGallery.length > 0) {
    return colorGallery.find((img) => img.isPrimary)?.url || colorGallery[0].url;
  }

  const defaultGallery = getImagesForColor(product, '');
  return defaultGallery.find((img) => img.isPrimary)?.url || defaultGallery[0]?.url || '';
}
