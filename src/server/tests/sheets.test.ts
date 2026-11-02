/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { db } from '../db/database';
import { SheetImportService } from '../services/sheetImportService';

describe('ROCKS SHOP — Google Sheets Product Import & Auto-Organization Tests', () => {
  // Test 1: URL Parsing
  test('1. Parses Google Sheets URL to extract spreadsheet ID, gid, and CSV export link', () => {
    const url = 'https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit#gid=123456';
    const parsed = SheetImportService.parseSpreadsheetUrl(url);

    assert.equal(parsed.spreadsheetId, '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms');
    assert.equal(parsed.gid, '123456');
    assert.ok(parsed.csvExportUrl.includes('format=csv'));
    assert.ok(parsed.csvExportUrl.includes('gid=123456'));
  });

  // Test 2: Google Drive Image Normalization
  test('2. Converts Google Drive sharing links into usable direct CDN image URLs', () => {
    const driveUrl = 'https://drive.google.com/file/d/1BIyOiBPIdsGF46aKcm_y8rUrpMAw-T8M/view?usp=drivesdk';
    const normalized = SheetImportService.normalizeImageUrl(driveUrl);

    assert.equal(normalized, 'https://lh3.googleusercontent.com/d/1BIyOiBPIdsGF46aKcm_y8rUrpMAw-T8M');

    // Standard URLs should remain unchanged
    const standardUrl = 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800';
    assert.equal(SheetImportService.normalizeImageUrl(standardUrl), standardUrl);
  });

  // Test 3: CSV Parser
  test('3. Accurately parses CSV text handling commas within quotes and multiline rows', () => {
    const csv = `product_name,category,price,sizes\n"Tokyo Cyber Kanji Tee, Limited","Anime & Drops",1250,"S, M, L, XL"`;
    const rows = SheetImportService.parseCsv(csv);

    assert.equal(rows.length, 1);
    assert.equal(rows[0].product_name, 'Tokyo Cyber Kanji Tee, Limited');
    assert.equal(rows[0].category, 'Anime & Drops');
    assert.equal(rows[0].price, '1250');
    assert.equal(rows[0].sizes, 'S, M, L, XL');
  });

  // Test 4: Category & Collection Auto-Organization
  test('4. Auto-assigns appropriate categories and collections based on keywords when missing', () => {
    const animeCat = SheetImportService.mapCategory('', 'Jujutsu Kaisen Oversized Graphic Tee', 'anime, gojo');
    assert.ok(animeCat.name.toLowerCase().includes('anime') || animeCat.name.toLowerCase().includes('graphic'));

    const hoodieCat = SheetImportService.mapCategory('', 'Heavyweight Zip French Terry Hoodie', 'winter, fleece');
    assert.ok(hoodieCat.name.toLowerCase().includes('hoodie') || hoodieCat.name.toLowerCase().includes('winter'));

    const pantsCat = SheetImportService.mapCategory('', 'Tactical Multi-Pocket Baggy Cargo Pants', 'cargos, techwear');
    assert.ok(pantsCat.name.toLowerCase().includes('cargo') || pantsCat.name.toLowerCase().includes('baggy') || pantsCat.name.toLowerCase().includes('pants'));
  });

  // Test 5: Row Analysis, Matrix Generation & Status Detection
  test('5. Generates full product matrix, colors with hex codes, and validation status', () => {
    const seenSkus = new Set<string>();
    const analyzed = SheetImportService.analyzeRow(
      {
        product_name: 'Cyberpunk Neon Tee',
        price: '1350',
        sku: 'RCK-CYBER-01',
        sizes: 'M, L',
        colors: 'Pitch Black, Bone White',
        main_image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800',
        stock_quantity: '20',
      },
      2,
      seenSkus
    );

    assert.equal(analyzed.validationStatus, 'ready');
    assert.equal(analyzed.product.basePrice, 1350);
    assert.equal(analyzed.product.sizes?.length, 2);
    assert.equal(analyzed.product.colors?.length, 2);
    // 2 sizes * 2 colors = 4 variants
    assert.equal(analyzed.product.variants?.length, 4);
    assert.ok(analyzed.product.slug?.includes('cyberpunk-neon-tee'));
    assert.ok(analyzed.product.seoTitle?.includes('Cyberpunk Neon Tee'));
  });

  // Test 6: Validation catches missing required fields and invalid prices
  test('6. Flags missing product names and invalid price values without crashing', () => {
    const seenSkus = new Set<string>();
    const missingName = SheetImportService.analyzeRow(
      {
        price: '1200',
        main_image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800',
      },
      3,
      seenSkus
    );
    assert.equal(missingName.validationStatus, 'missing_required');

    const invalidPrice = SheetImportService.analyzeRow(
      {
        product_name: 'Test Product',
        price: 'Free / Not Available',
        main_image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800',
      },
      4,
      seenSkus
    );
    assert.equal(invalidPrice.validationStatus, 'invalid_price');
  });

  // Test 7: Batch Import Execution & Database Upsert
  test('7. Batch executes import safely, creates new products, and records import history', () => {
    const testSku = `RCK-TEST-${Date.now()}`;
    const seenSkus = new Set<string>();
    const analyzed = SheetImportService.analyzeRow(
      {
        product_name: 'Test Imported Streetwear Hoodie',
        price: '2490',
        sale_price: '2890',
        sku: testSku,
        category: 'Hoodies & Sweatshirts',
        stock_quantity: '15',
        sizes: 'L, XL',
        colors: 'Black',
        main_image: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800',
      },
      2,
      seenSkus
    );

    const importRes = SheetImportService.executeImport({
      rows: [analyzed],
      importPolicy: 'update_existing',
      defaultStatus: 'active',
      adminName: 'Test Automation',
      spreadsheetUrl: 'https://docs.google.com/spreadsheets/d/test',
    });

    assert.equal(importRes.success, true);
    assert.equal(importRes.importedCount, 1);

    // Verify product is now retrieved from DB
    const saved = db.getProductBySku(testSku);
    assert.ok(saved);
    assert.equal(saved?.name, 'Test Imported Streetwear Hoodie');
    assert.equal(saved?.basePrice, 2490);
    assert.equal(saved?.currency, 'BDT');

    // Verify import history is saved
    const history = db.getSheetImports();
    assert.ok(history.length > 0);
    const latest = history[0];
    assert.equal(latest.adminName, 'Test Automation');

    // Clean up test product from DB and Firestore
    if (saved?.id) {
      db.deleteProduct(saved.id);
    }
  });
});
