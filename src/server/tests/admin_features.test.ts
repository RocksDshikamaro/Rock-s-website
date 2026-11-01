/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { db } from '../db/database';
import { GoogleSheetsOrderSyncService } from '../services/googleSheetsOrderSyncService';
import { HtmlExportService } from '../services/htmlExportService';
import { DbOrder } from '../db/types';

describe('ROCKS SHOP — Admin Password Change, Google Sheets Order Sync & HTML Export Tests', () => {
  // Test 1: Admin Password Change
  test('1. Admin password can be updated and verified with bcrypt', async () => {
    const testAdminId = `adm-pw-test-${Date.now()}`;
    const initialHash = await bcrypt.hash('InitialPass123!', 10);
    (db as any).data.adminUsers.push({
      id: testAdminId,
      name: 'Test Password Admin',
      email: `${testAdminId}@rocksshop.com`,
      role: 'admin',
      passwordHash: initialHash,
      active: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const newRawPassword = 'RocksSecret2026!NewPass';
    const newHash = await bcrypt.hash(newRawPassword, 10);

    const updated = await db.updateAdminPassword(testAdminId, newHash);
    assert.equal(updated, true);

    const reloaded = db.findAdminById(testAdminId);
    assert.ok(reloaded);
    assert.equal(reloaded.passwordHash, newHash);

    const isValid = await bcrypt.compare(newRawPassword, reloaded.passwordHash);
    assert.equal(isValid, true, 'New password matches hash');

    const isOldValid = await bcrypt.compare('WrongPassword123', reloaded.passwordHash);
    assert.equal(isOldValid, false, 'Invalid password is rejected');
  });

  // Test 2: Order Formatting for Google Sheets
  test('2. Order formatter maps DbOrder to complete spreadsheet row structure', () => {
    const mockOrder: DbOrder = {
      id: 'ord-test-sheets-01',
      orderNumber: 'RCK-SHEET-8899',
      customerName: 'Tanvir Hossain',
      customerPhone: '01812345678',
      customerEmail: 'tanvir@example.com',
      shippingAddress: 'House 12, Road 4, Dhanmondi',
      district: 'Dhaka',
      cityOrArea: 'Dhanmondi',
      deliveryNotes: 'Ring doorbell twice',
      subtotal: 2500,
      deliveryCharge: 60,
      discountAmount: 200,
      totalAmount: 2360,
      currency: 'BDT',
      paymentMethod: 'cod',
      paymentStatus: 'unpaid',
      fulfillmentStatus: 'unfulfilled',
      orderStatus: 'pending',
      items: [
        {
          productId: 'p-1',
          productName: 'Tokyo Cyber Kanji Tee',
          productSlug: 'tokyo-cyber-kanji-tee',
          sku: 'RCK-TS01-BLK-L',
          size: 'L',
          color: 'Black',
          unitPrice: 1250,
          quantity: 2,
          totalPrice: 2500,
          imageUrl: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800',
        },
      ],
      statusHistory: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const row = GoogleSheetsOrderSyncService.formatOrderForSheet(mockOrder);

    assert.equal(row.order_number, 'RCK-SHEET-8899');
    assert.equal(row.customer_name, 'Tanvir Hossain');
    assert.equal(row.customer_phone, '01812345678');
    assert.equal(row.total_amount, 2360);
    assert.equal(row.total_items_count, 2);
    assert.ok(row.items_summary.includes('Tokyo Cyber Kanji Tee'));
    assert.ok(row.items_summary.includes('x2'));
    assert.equal(row.skus, 'RCK-TS01-BLK-L');
    assert.equal(row.currency, 'BDT');
  });

  // Test 3: CSV Export Generation for Google Sheets
  test('3. Generates complete CSV representation of customer orders for Google Sheets import', () => {
    const csv = GoogleSheetsOrderSyncService.exportOrdersCsv();
    assert.ok(csv.startsWith('Order Number,Date (Asia/Dhaka)'), 'CSV contains standard header row');
    assert.ok(csv.includes('Customer Name'), 'Contains Customer Name column');
    assert.ok(csv.includes('Total Amount (BDT)'), 'Contains Total Amount column');
  });

  // Test 4: Google Apps Script Webhook Template
  test('4. Generates valid Google Apps Script code for 1-click webhook deployment', () => {
    const script = GoogleSheetsOrderSyncService.getAppsScriptCode();
    assert.ok(script.includes('function doPost(e)'));
    assert.ok(script.includes('SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Orders")'));
    assert.ok(script.includes('sheet.appendRow'));
    assert.ok(script.includes('ContentService.createTextOutput'));
  });

  // Test 5: Full Standalone HTML Webpage Export
  test('5. Generates complete standalone offline HTML archive with embedded styles and products', () => {
    const html = HtmlExportService.generateStorefrontHtml();

    assert.ok(html.startsWith('<!DOCTYPE html>'));
    assert.ok(html.includes('<html lang="en">'));
    assert.ok(html.includes("ROCK'S"));
    assert.ok(html.includes('+8801338329263'));
    assert.ok(html.includes('<style>'));
    assert.ok(html.includes('product-grid'));
    assert.ok(html.includes('rocks-catalog-data'));
    assert.ok(html.includes('filterByCategory'));
    assert.ok(html.includes('applyFilters'));
  });

  // Test 6: Products Catalog and Orders Ledger HTML Exports
  test('6. Generates printable product catalog and customer orders ledger HTML files', () => {
    const catalogHtml = HtmlExportService.generateProductsCatalogHtml();
    assert.ok(catalogHtml.includes("ROCK'S — Products Master Inventory Catalog"));
    assert.ok(catalogHtml.includes('<table'));

    const ordersHtml = HtmlExportService.generateOrdersReportHtml();
    assert.ok(ordersHtml.includes("ROCK'S — Customer Orders Master Ledger"));
    assert.ok(ordersHtml.includes('<table'));
  });
});
