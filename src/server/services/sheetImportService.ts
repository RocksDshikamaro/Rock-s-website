/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { db } from '../db/database';
import { DbProduct, DbProductImage, DbProductVariant } from '../db/types';

export interface RawSheetRow {
  product_id?: string;
  product_name?: string;
  slug?: string;
  description?: string;
  category?: string;
  subcategory?: string;
  product_type?: string;
  brand?: string;
  price?: string | number;
  sale_price?: string | number;
  cost_price?: string | number;
  sku?: string;
  stock_quantity?: string | number;
  stock_status?: string;
  sizes?: string;
  colors?: string;
  material?: string;
  fit?: string;
  weight?: string | number;
  tags?: string;
  featured?: string | boolean;
  new_arrival?: string | boolean;
  status?: string;
  main_image?: string;
  image_2?: string;
  image_3?: string;
  image_4?: string;
  image_5?: string;
  front_mockup?: string;
  back_mockup?: string;
  sleeve_mockup?: string;
  seo_title?: string;
  seo_description?: string;
  [key: string]: any;
}

export type RowValidationStatus =
  | 'ready'
  | 'update_existing'
  | 'missing_required'
  | 'invalid_price'
  | 'duplicate_in_sheet'
  | 'warning';

export interface AnalyzedSheetRow {
  rowNumber: number;
  rawData: RawSheetRow;
  product: Partial<DbProduct> & {
    sku: string;
    name: string;
    basePrice: number;
    compareAtPrice?: number;
    costPrice?: number;
    categoryId: string;
    categoryName: string;
    sizes: string[];
    colors: { name: string; hex: string }[];
    variants: DbProductVariant[];
    images: DbProductImage[];
    mockups?: { front?: string; back?: string; sleeve?: string };
  };
  validationStatus: RowValidationStatus;
  validationMessages: string[];
  autoChanges: string[];
  isExcluded?: boolean;
}

export interface SheetParseResult {
  success: boolean;
  spreadsheetId?: string;
  sheetName?: string;
  totalRows: number;
  readyCount: number;
  updateCount: number;
  warningCount: number;
  errorCount: number;
  rows: AnalyzedSheetRow[];
  error?: string;
}

export class SheetImportService {
  /**
   * Convert Google Drive share links into direct image URLs
   */
  static normalizeImageUrl(url: string | undefined): string | undefined {
    if (!url || typeof url !== 'string') return undefined;
    const trimmed = url.trim();
    if (!trimmed) return undefined;

    // Google Drive share link converter
    // https://drive.google.com/file/d/FILE_ID/view...
    // https://drive.google.com/open?id=FILE_ID
    // https://drive.google.com/uc?id=FILE_ID
    const driveMatch =
      trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) ||
      trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);

    if (driveMatch && driveMatch[1]) {
      const fileId = driveMatch[1];
      // Google usercontent direct image CDN link
      return `https://lh3.googleusercontent.com/d/${fileId}`;
    }

    return trimmed;
  }

  /**
   * Parse spreadsheet URL into CSV export link
   */
  static parseSpreadsheetUrl(url: string, overrideGid?: string): {
    spreadsheetId: string;
    gid: string;
    csvExportUrl: string;
  } {
    const trimmed = url.trim();

    // Check if it's already a direct CSV export or raw CSV URL
    if (trimmed.endsWith('.csv') || trimmed.includes('/export?format=csv')) {
      return {
        spreadsheetId: 'custom-csv',
        gid: overrideGid || '0',
        csvExportUrl: trimmed,
      };
    }

    // Match Google Spreadsheet ID
    const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    if (!match || !match[1]) {
      throw new Error(
        'Invalid Google Sheets URL. Expected format: https://docs.google.com/spreadsheets/d/SPREADSHEET_ID/edit'
      );
    }

    const spreadsheetId = match[1];

    // Extract gid if present
    let gid = overrideGid || '0';
    const gidMatch = trimmed.match(/[#&?]gid=([0-9]+)/);
    if (gidMatch && gidMatch[1] && !overrideGid) {
      gid = gidMatch[1];
    }

    const csvExportUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=csv&gid=${gid}`;
    return { spreadsheetId, gid, csvExportUrl };
  }

  /**
   * Split standard CSV line taking quotes into account
   */
  static parseCsv(csvText: string): Record<string, string>[] {
    const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) return [];

    // Simple quote-aware CSV line splitter
    const splitCsvLine = (line: string): string[] => {
      const result: string[] = [];
      let current = '';
      let inQuotes = false;

      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
          if (inQuotes && line[i + 1] === '"') {
            current += '"';
            i++;
          } else {
            inQuotes = !inQuotes;
          }
        } else if (char === ',' && !inQuotes) {
          result.push(current.trim());
          current = '';
        } else {
          current += char;
        }
      }
      result.push(current.trim());
      return result;
    };

    const headerLine = lines[0];
    const rawHeaders = splitCsvLine(headerLine);
    const headers = rawHeaders.map((h) =>
      h.toLowerCase().replace(/[\s-]+/g, '_').replace(/[^a-z0-9_]/g, '')
    );

    const rows: Record<string, string>[] = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = splitCsvLine(lines[i]);
      if (cols.length === 0 || cols.every((c) => !c)) continue;

      const rowObj: Record<string, string> = {};
      headers.forEach((h, idx) => {
        rowObj[h] = cols[idx] !== undefined ? cols[idx] : '';
      });
      rows.push(rowObj);
    }

    return rows;
  }

  /**
   * Category auto-detection and mapping
   */
  static mapCategory(catInput?: string, productName?: string, tags?: string): { id: string; name: string } {
    const categories = db.getCategories();
    const text = `${catInput || ''} ${productName || ''} ${tags || ''}`.toLowerCase();

    // 1. Direct slug or name match
    if (catInput) {
      const cleanInput = catInput.toLowerCase().trim();
      const direct = categories.find(
        (c) =>
          c.slug.toLowerCase() === cleanInput ||
          c.id.toLowerCase() === cleanInput ||
          c.name.toLowerCase() === cleanInput ||
          cleanInput.includes(c.name.toLowerCase())
      );
      if (direct) return { id: direct.id, name: direct.name };
    }

    // 2. Keyword heuristic matching
    if (text.includes('2x') || text.includes('3x') || text.includes('4x') || text.includes('5x') || text.includes('10x') || text.includes('plus size') || text.includes('big fit') || text.includes('plus-oversized')) {
      return { id: 'cat-plus-oversized', name: 'Big Fits & Oversized (2X - 10X)' };
    }
    if (text.includes('anime') || text.includes('kanji') || text.includes('cyber') || text.includes('tokyo') || text.includes('naruto')) {
      return { id: 'cat-anime-streetwear', name: 'Anime Graphic Drops' };
    }
    if (text.includes('hoodie') || text.includes('sweatshirt') || text.includes('fleece') || text.includes('winter') || text.includes('terry')) {
      return { id: 'cat-hoodies', name: 'Hoodies & Sweatshirts' };
    }
    if (text.includes('cargo') || text.includes('baggy') || text.includes('pant') || text.includes('trouser') || text.includes('denim')) {
      return { id: 'cat-baggy-pants', name: 'Baggy & Cargo Pants' };
    }

    // Default to Drop Shoulder T-Shirts
    return { id: 'cat-drop-shoulder', name: 'Drop Shoulder T-Shirts' };
  }

  /**
   * Streetwear color mapping with hex codes
   */
  static mapColors(colorInput?: string): { name: string; hex: string }[] {
    const colorMap: Record<string, string> = {
      black: '#111827',
      'onyx black': '#111827',
      'pure black': '#0F172A',
      'deep pitch black': '#0F172A',
      'stealth black': '#111827',
      'abyss black': '#090D16',
      'washed black': '#1C1917',
      'faded black': '#1F2937',
      'midnight charcoal': '#1E293B',
      'dark slate': '#1E293B',
      'slate mineral': '#334155',
      charcoal: '#334155',
      white: '#FFFFFF',
      'pure white': '#F8FAFC',
      'off white': '#F8FAFC',
      'off-white': '#F5F5F4',
      orange: '#FF8A32',
      'clay orange': '#FF8A32',
      'sky blue': '#38BDF8',
      'sky frost': '#38BDF8',
      'sky electric': '#38BDF8',
      'electric sky': '#38BDF8',
      'sky blue accent': '#38BDF8',
      'sky mineral wash': '#38BDF8',
      blue: '#2563EB',
      navy: '#1E3A8A',
      'stonewashed indigo': '#1E3A8A',
      grey: '#6B7280',
      gray: '#6B7280',
      'graphite grey': '#374151',
      'vintage acid grey': '#4B5563',
      'washed grey': '#4B5563',
      'washed olive': '#4B5563',
      'military olive': '#3F4F38',
      olive: '#4B5320',
      green: '#15803D',
      beige: '#D4B996',
      sand: '#E2D9C8',
      brown: '#78350F',
      red: '#DC2626',
      maroon: '#831843',
      purple: '#7E22CE',
    };

    if (!colorInput || !colorInput.trim()) {
      return [{ name: 'Onyx Black', hex: '#111827' }];
    }

    const items = colorInput
      .split(/[,/|]/)
      .map((c) => c.trim())
      .filter(Boolean);

    if (items.length === 0) {
      return [{ name: 'Onyx Black', hex: '#111827' }];
    }

    return items.map((rawCol) => {
      const hexMatch = rawCol.match(/(#[0-9a-fA-F]{3,6})/);
      const colName = rawCol.replace(/(#[0-9a-fA-F]{3,6})/, '').replace(/[()]/g, '').trim() || rawCol.trim();
      const lower = colName.toLowerCase();
      const hex = hexMatch ? hexMatch[1] : colorMap[lower] || '#111827';
      return { name: colName, hex };
    });
  }

  /**
   * Sizes parsing with streetwear defaults
   */
  static mapSizes(sizeInput?: string): string[] {
    if (!sizeInput || !sizeInput.trim()) {
      return ['S', 'M', 'L', 'XL', 'XXL'];
    }

    const items = sizeInput
      .split(/[,/|]/)
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);

    return items.length > 0 ? items : ['M', 'L', 'XL'];
  }

  /**
   * Slug generation
   */
  static generateSlug(name: string, sku?: string): string {
    const base = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    if (sku) {
      const cleanSku = sku.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      return `${base || 'product'}-${cleanSku}`;
    }
    return `${base || 'product'}-${Date.now().toString().slice(-6)}`;
  }

  /**
   * Analyzes, normalizes, and validates each spreadsheet row
   */
  static analyzeRow(row: RawSheetRow, rowNumber: number, seenSkus: Set<string>): AnalyzedSheetRow {
    const autoChanges: string[] = [];
    const validationMessages: string[] = [];

    // 1. Product Name
    const rawName = (row.product_name || row.name || row.title || '').trim();
    if (!rawName) {
      validationMessages.push('Product name is missing (Required).');
    }

    // 2. Pricing & Currency
    const cleanPrice = (val: any): number => {
      if (typeof val === 'number') return val;
      if (!val) return 0;
      const cleaned = String(val).replace(/[^0-9.]/g, '');
      return parseFloat(cleaned) || 0;
    };

    const price = cleanPrice(row.price || row.regular_price || row.base_price);
    const salePrice = cleanPrice(row.sale_price || row.compare_at_price);
    const costPrice = cleanPrice(row.cost_price || row.cost) || Math.round(price * 0.45);

    if (price <= 0) {
      validationMessages.push('Valid positive price in BDT is required.');
    }

    if (salePrice > 0 && salePrice >= price) {
      autoChanges.push('Adjusted compareAtPrice to be higher than selling price.');
    }

    // 3. SKU Validation
    let sku = (row.sku || '').trim().toUpperCase();
    if (!sku) {
      sku = `RCK-AUTO-${Math.floor(100000 + Math.random() * 900000)}`;
      autoChanges.push(`Generated missing SKU: ${sku}`);
    }

    const existingProduct = db.getProductBySku(sku);
    let isUpdate = false;
    if (existingProduct) {
      isUpdate = true;
    }

    if (seenSkus.has(sku)) {
      validationMessages.push(`Duplicate SKU "${sku}" found multiple times in this spreadsheet.`);
    } else {
      seenSkus.add(sku);
    }

    // 4. Slug
    let slug = (row.slug || '').trim().toLowerCase();
    if (!slug) {
      slug = this.generateSlug(rawName, sku);
      autoChanges.push(`Auto-generated SEO slug: /product/${slug}`);
    }

    // 5. Category Assignment
    const rawCat = row.category || row.cat || row.subcategory;
    const category = this.mapCategory(rawCat, rawName, row.tags);
    if (!rawCat) {
      autoChanges.push(`Auto-assigned category: "${category.name}" based on product title/tags.`);
    }

    // 6. Sizes & Colors
    const sizes = this.mapSizes(row.sizes || row.size);
    const colors = this.mapColors(row.colors || row.color);

    // 7. Stock Quantity & Status
    const totalStock = cleanPrice(row.stock_quantity || row.stock || 25);
    const rawStatus = (row.stock_status || '').toLowerCase().trim();
    const stockStatus = rawStatus === 'out_of_stock' || totalStock === 0 ? 'out_of_stock' : totalStock <= 5 ? 'low_stock' : 'in_stock';

    // 8. Variants Matrix
    const stockPerVariant = Math.max(1, Math.floor(totalStock / Math.max(1, sizes.length * colors.length)));
    const variants: DbProductVariant[] = [];
    sizes.forEach((s) => {
      colors.forEach((c) => {
        variants.push({
          variantId: `v-${sku.toLowerCase()}-${s.toLowerCase()}-${c.name.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
          productId: row.product_id || '',
          size: s,
          color: c.name,
          colorHex: c.hex,
          sku: `${sku}-${s}-${c.name.slice(0, 3).toUpperCase()}`,
          stock: stockPerVariant,
          reservedQuantity: 0,
          active: true,
        });
      });
    });

    // 9. Images & Mockups
    const mainImageUrl = this.normalizeImageUrl(row.main_image || row.image || row.thumbnail);
    const images: DbProductImage[] = [];

    if (mainImageUrl) {
      images.push({
        id: `img-${Date.now()}-main`,
        url: mainImageUrl,
        alt: rawName || 'Streetwear Fit',
        isPrimary: true,
        sortOrder: 1,
      });
    }

    [row.image_2, row.image_3, row.image_4, row.image_5].forEach((imgUrl, i) => {
      const norm = this.normalizeImageUrl(imgUrl);
      if (norm) {
        images.push({
          id: `img-${Date.now()}-${i + 2}`,
          url: norm,
          alt: `${rawName} Detail ${i + 2}`,
          sortOrder: i + 2,
        });
      }
    });

    if (images.length === 0) {
      // Default fallback streetwear mock
      images.push({
        id: `img-default-${rowNumber}`,
        url: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=800&auto=format&fit=crop&q=80',
        alt: rawName || 'Streetwear Apparel',
        isPrimary: true,
      });
      autoChanges.push('Added fallback streetwear mockup image (no valid image URL provided).');
    }

    const mockups = {
      front: this.normalizeImageUrl(row.front_mockup),
      back: this.normalizeImageUrl(row.back_mockup),
      sleeve: this.normalizeImageUrl(row.sleeve_mockup),
    };

    // 10. Tags & SEO
    const tags = (row.tags || '')
      .split(/[,/|]/)
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);
    if (!tags.includes('streetwear')) tags.push('streetwear');
    if (!tags.includes('bangladesh')) tags.push('bangladesh');

    const seoTitle = (row.seo_title || '').trim() || `${rawName} | ROCK'S Urban Streetwear BD`;
    const seoDescription =
      (row.seo_description || '').trim() ||
      `${rawName} - Premium Bangladeshi streetwear with heavyweight fabric, oversized drop shoulder fit, and breathable cotton. Order online across Bangladesh with Cash on Delivery.`;

    // 11. Determine Validation Status
    let validationStatus: RowValidationStatus = 'ready';
    if (validationMessages.length > 0) {
      if (validationMessages.some((m) => m.toLowerCase().includes('price'))) {
        validationStatus = 'invalid_price';
      } else if (validationMessages.some((m) => m.includes('Duplicate'))) {
        validationStatus = 'duplicate_in_sheet';
      } else if (validationMessages.some((m) => m.includes('required') || m.includes('name'))) {
        validationStatus = 'missing_required';
      } else {
        validationStatus = 'warning';
      }
    } else if (isUpdate) {
      validationStatus = 'update_existing';
    } else if (autoChanges.length > 0) {
      validationStatus = 'ready';
    }

    const productPayload: AnalyzedSheetRow['product'] = {
      id: row.product_id || (existingProduct ? existingProduct.id : undefined),
      name: rawName,
      nameBn: row.name_bn || rawName,
      slug,
      description: row.description || `${rawName} crafted from premium heavy combed cotton with relaxed urban drape.`,
      descriptionBn: row.description_bn || `${rawName} - প্রিমিয়াম স্ট্রিটওয়্যার হেভিওয়েট কটনে তৈরি।`,
      categoryId: category.id,
      categoryName: category.name,
      brand: row.brand || "ROCK'S",
      sku,
      basePrice: price,
      compareAtPrice: salePrice > price ? salePrice : undefined,
      costPrice,
      currency: 'BDT',
      images,
      thumbnail: images[0]?.url || 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=800',
      sizes: Array.from(new Set(variants.map((v) => v.size))),
      availableSizes: Array.from(new Set(variants.map((v) => v.size))),
      colors: Array.from(new Set(variants.map((v) => v.color))).map((colName) => ({
        name: colName,
        hex: variants.find((v) => v.color === colName)?.colorHex || '#111827',
      })),
      availableColors: Array.from(new Set(variants.map((v) => v.color))).map((colName) => ({
        name: colName,
        hex: variants.find((v) => v.color === colName)?.colorHex || '#111827',
      })),
      variants,
      totalStock: stockStatus === 'out_of_stock' ? 0 : variants.reduce((acc, v) => acc + v.stock, 0),
      lowStockThreshold: 5,
      tags,
      featured: String(row.featured).toLowerCase() === 'true' || row.featured === true,
      bestseller: false,
      newArrival: String(row.new_arrival).toLowerCase() === 'true' || row.new_arrival === true,
      status: (row.status === 'draft' ? 'draft' : 'active') as 'draft' | 'active',
      fabric: row.material || '240 GSM Combed Cotton',
      gsm: cleanPrice(row.weight) || 240,
      fitType: row.fit || 'Drop Shoulder / Oversized',
      seoTitle,
      seoDescription,
      mockups,
    };

    return {
      rowNumber,
      rawData: row,
      product: productPayload,
      validationStatus,
      validationMessages,
      autoChanges,
      isExcluded: false,
    };
  }

  /**
   * Fetch from Google Sheets or parse CSV text
   */
  static async fetchAndAnalyzeSheet(params: {
    spreadsheetUrl?: string;
    gid?: string;
    csvText?: string;
  }): Promise<SheetParseResult> {
    try {
      let csvContent = params.csvText || '';
      let spreadsheetId: string | undefined;

      if (!csvContent && params.spreadsheetUrl) {
        const parsed = this.parseSpreadsheetUrl(params.spreadsheetUrl, params.gid);
        spreadsheetId = parsed.spreadsheetId;

        // Fetch Google Sheet export
        const res = await fetch(parsed.csvExportUrl, {
          headers: {
            'User-Agent': 'ROCKS-SHOP-ProductImporter/1.0',
          },
        });

        if (!res.ok) {
          throw new Error(
            `Unable to download Google Sheet. HTTP status ${res.status}. Ensure the Google Sheet is shared with "Anyone with the link can view".`
          );
        }

        csvContent = await res.text();
      }

      if (!csvContent.trim()) {
        throw new Error('Spreadsheet content is empty or could not be read.');
      }

      const rawRows = this.parseCsv(csvContent);
      if (rawRows.length === 0) {
        throw new Error('No valid data rows found in spreadsheet.');
      }

      const seenSkus = new Set<string>();
      const analyzedRows: AnalyzedSheetRow[] = rawRows.map((r, idx) =>
        this.analyzeRow(r, idx + 2, seenSkus)
      );

      let readyCount = 0;
      let updateCount = 0;
      let warningCount = 0;
      let errorCount = 0;

      analyzedRows.forEach((r) => {
        if (r.validationStatus === 'ready') readyCount++;
        else if (r.validationStatus === 'update_existing') updateCount++;
        else if (r.validationStatus === 'warning') warningCount++;
        else errorCount++;
      });

      return {
        success: true,
        spreadsheetId,
        totalRows: analyzedRows.length,
        readyCount,
        updateCount,
        warningCount,
        errorCount,
        rows: analyzedRows,
      };
    } catch (err: any) {
      return {
        success: false,
        totalRows: 0,
        readyCount: 0,
        updateCount: 0,
        warningCount: 0,
        errorCount: 0,
        rows: [],
        error: err.message || 'Failed to parse Google Sheet.',
      };
    }
  }

  /**
   * Execute batch import into database
   */
  static executeImport(params: {
    rows: AnalyzedSheetRow[];
    importPolicy: 'skip_duplicates' | 'update_existing' | 'import_all';
    defaultStatus: 'draft' | 'active';
    adminName: string;
    spreadsheetUrl?: string;
  }): {
    success: boolean;
    importedCount: number;
    updatedCount: number;
    skippedCount: number;
    errorsCount: number;
    log: string[];
  } {
    const log: string[] = [];
    let importedCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    let errorsCount = 0;

    for (const item of params.rows) {
      if (item.isExcluded) {
        skippedCount++;
        log.push(`Row ${item.rowNumber} (${item.product.name}): Excluded by user.`);
        continue;
      }

      if (item.validationStatus === 'missing_required' || item.validationStatus === 'invalid_price') {
        errorsCount++;
        log.push(`Row ${item.rowNumber} (${item.product.name}): Skipped due to validation error.`);
        continue;
      }

      const existing = db.getProductBySku(item.product.sku);

      if (existing) {
        if (params.importPolicy === 'skip_duplicates') {
          skippedCount++;
          log.push(`Row ${item.rowNumber} (SKU: ${item.product.sku}): Skipped (Duplicate SKU).`);
          continue;
        } else if (params.importPolicy === 'update_existing') {
          db.upsertProductBySku({
            ...item.product,
            status: item.product.status || params.defaultStatus,
          });
          updatedCount++;
          log.push(`Row ${item.rowNumber} (SKU: ${item.product.sku}): Updated existing product.`);
          continue;
        }
      }

      // Create new
      db.upsertProductBySku({
        ...item.product,
        sku: item.product.sku,
        name: item.product.name,
        status: item.product.status || params.defaultStatus,
      });
      importedCount++;
      log.push(`Row ${item.rowNumber} (SKU: ${item.product.sku}): Successfully imported.`);
    }

    // Record import history
    const historyItem = {
      id: `import-${Date.now()}`,
      spreadsheetUrl: params.spreadsheetUrl || 'Manual CSV / Direct Paste',
      sheetName: 'Products',
      importedAt: new Date().toISOString(),
      importedBy: params.adminName,
      adminName: params.adminName,
      totalRows: params.rows.length,
      importedCount,
      updatedCount,
      skippedCount,
      errorsCount,
      status: (errorsCount === 0 ? 'completed' : errorsCount < params.rows.length ? 'partial' : 'failed') as 'completed' | 'partial' | 'failed',
      logSummary: log.slice(0, 50),
      log: log.slice(0, 50),
    };

    db.addSheetImport(historyItem);

    // Audit log
    db.addAuditLog({
      id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      actorId: 'admin',
      actorName: params.adminName,
      actorRole: 'admin',
      action: 'google_sheets_product_import',
      targetType: 'sheet_import',
      targetId: historyItem.id,
      details: {
        totalRows: params.rows.length,
        importedCount,
        updatedCount,
        skippedCount,
        errorsCount,
      },
      timestamp: new Date().toISOString(),
    });

    return {
      success: true,
      importedCount,
      updatedCount,
      skippedCount,
      errorsCount,
      log,
    };
  }

  /**
   * Generates sample CSV template string
   */
  static getSampleCsvTemplate(): string {
    const headers = [
      'product_id',
      'product_name',
      'slug',
      'description',
      'category',
      'subcategory',
      'product_type',
      'brand',
      'price',
      'sale_price',
      'cost_price',
      'sku',
      'stock_quantity',
      'stock_status',
      'sizes',
      'colors',
      'material',
      'fit',
      'weight',
      'tags',
      'featured',
      'new_arrival',
      'status',
      'main_image',
      'image_2',
      'image_3',
      'image_4',
      'image_5',
      'front_mockup',
      'back_mockup',
      'sleeve_mockup',
      'seo_title',
      'seo_description',
    ].join(',');

    const sampleRow1 = [
      '',
      '"Tokyo Cyber Kanji Heavyweight Tee"',
      '"tokyo-cyber-kanji-tee"',
      '"Heavyweight 240 GSM drop shoulder tee featuring high-density cyber kanji screenprint."',
      '"Anime Graphic Drops"',
      '"Drop Shoulder"',
      '"T-Shirt"',
      '"ROCK\'S"',
      '1350',
      '1650',
      '620',
      '"RCK-CK01-BLK"',
      '45',
      '"in_stock"',
      '"S, M, L, XL, XXL"',
      '"Onyx Black, Clay Orange"',
      '"240 GSM Combed Cotton"',
      '"Drop Shoulder"',
      '240',
      '"anime, cyber, streetwear, cotton, dhaka"',
      'TRUE',
      'TRUE',
      '"active"',
      '"https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=800"',
      '"https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=800"',
      '',
      '',
      '',
      '"https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=800"',
      '',
      '',
      '"Tokyo Cyber Kanji Tee | ROCK\'S Bangladesh"',
      '"Shop original Tokyo Cyber Kanji Drop Shoulder Streetwear Tee in Bangladesh."',
    ].join(',');

    const sampleRow2 = [
      '',
      '"Acid Wash Baggy Utility Cargo Pants"',
      '"acid-wash-baggy-cargo-pants"',
      '"Heavyweight utility cargo pants with 6 tactical bellows pockets and elasticized ankle toggles."',
      '"Baggy & Cargo Pants"',
      '"Cargos"',
      '"Pants"',
      '"ROCK\'S"',
      '2150',
      '2650',
      '950',
      '"RCK-CG02-OLV"',
      '30',
      '"in_stock"',
      '"M, L, XL"',
      '"Olive, Washed Grey"',
      '"320 GSM Cotton Twill"',
      '"Baggy / Relaxed"',
      '320',
      '"cargo, baggy, tactical, pants, streetwear"',
      'TRUE',
      'FALSE',
      '"active"',
      '"https://images.unsplash.com/photo-1517445312882-bc9910d016b7?w=800"',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '"Acid Wash Baggy Cargo Pants | ROCK\'S"',
      '"Heavyweight relaxed streetwear cargo pants with tactical utility pockets."',
    ].join(',');

    const sampleRow3 = [
      '',
      '"Neon Ghost Oversized French Terry Hoodie"',
      '"neon-ghost-oversized-hoodie"',
      '"380 GSM ultra-dense French Terry winter hoodie with thermal fleece hood and kangaroo pouch."',
      '"Hoodies & Sweatshirts"',
      '"Winter Drops"',
      '"Hoodie"',
      '"ROCK\'S"',
      '2450',
      '2950',
      '1100',
      '"RCK-HD03-BLK"',
      '25',
      '"in_stock"',
      '"M, L, XL, XXL"',
      '"Onyx Black"',
      '"380 GSM French Terry Cotton"',
      '"Oversized Winter Fit"',
      '380',
      '"hoodie, winter, streetwear, heavyweight, terry"',
      'TRUE',
      'TRUE',
      '"active"',
      '"https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800"',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '"Neon Ghost Oversized Hoodie | ROCK\'S"',
      '"Premium 380 GSM heavyweight French Terry streetwear hoodie in Dhaka."',
    ].join(',');

    return [headers, sampleRow1, sampleRow2, sampleRow3].join('\n');
  }
}
