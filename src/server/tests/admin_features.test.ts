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
import { NotificationService } from '../services/notificationService';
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
      customerName: 'Showrav Islam',
      customerPhone: '01812345678',
      customerEmail: 'showrav@example.com',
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
    assert.equal(row.customer_name, 'Showrav Islam');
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

  // Test 7: Telegram Order Notification Formatting & Special Character Escaping
  test('7. Formats Telegram order messages with all required fields and escapes HTML characters', async () => {
    const mockOrder: DbOrder = {
      id: 'ord-tg-test-01',
      orderNumber: 'RCK-TG-9001',
      customerName: 'Showrav <script>&"Islam"',
      customerPhone: '01711223344',
      customerEmail: 'showrav@example.com',
      shippingAddress: 'Flat #4B & 5A, Road <12>, Banani',
      district: 'Dhaka',
      cityOrArea: 'Banani',
      deliveryNotes: 'Call before <delivery> & leave at gate',
      subtotal: 2900,
      deliveryCharge: 70,
      discountAmount: 0,
      totalAmount: 2970,
      advanceAmount: 200,
      dueAmount: 2770,
      transactionId: 'TRX998877<A>',
      senderPhone: '01799887766',
      currency: 'BDT',
      paymentMethod: 'bkash',
      paymentStatus: 'pending',
      fulfillmentStatus: 'unfulfilled',
      orderStatus: 'pending',
      items: [
        {
          productId: 'p-1',
          productName: 'Itachi Heavy Hoodie & Tee <Limited>',
          productSlug: 'itachi-heavy-hoodie',
          sku: 'RCK-HD01-BLK-XL',
          size: 'XL',
          color: 'Onyx Black',
          unitPrice: 1450,
          quantity: 2,
          totalPrice: 2900,
          imageUrl: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=800',
        },
      ],
      statusHistory: [],
      createdAt: '2026-04-19T12:30:00.000Z',
      updatedAt: '2026-04-19T12:30:00.000Z',
    };

    const msg = NotificationService.formatTelegramOrderCreatedMessage(mockOrder);

    // Required fields check
    assert.ok(msg.includes('#RCK-TG-9001'), 'Includes order number');
    assert.ok(msg.includes('01711223344'), 'Includes customer phone');
    assert.ok(msg.includes('Dhaka, Banani'), 'Includes district and area');
    assert.ok(msg.includes('Onyx Black'), 'Includes item color');
    assert.ok(msg.includes('XL'), 'Includes item size');
    assert.ok(msg.includes('Qty: <b>2</b>'), 'Includes item quantity');
    assert.ok(msg.includes('৳2970'), 'Includes total amount');
    assert.ok(msg.includes('BKASH'), 'Includes payment method');
    assert.ok(msg.includes('৳200'), 'Includes advance amount');
    assert.ok(msg.includes('01799887766'), 'Includes sender phone');
    assert.ok(msg.includes('Time:'), 'Includes timestamp');

    // Special characters must be escaped so customer text cannot break HTML parse_mode
    assert.ok(!msg.includes('<script>'), 'Raw <script> tag must be escaped');
    assert.ok(msg.includes('Showrav &lt;script&gt;&amp;&quot;Islam&quot;'), 'Customer name HTML entities are escaped');
    assert.ok(msg.includes('Flat #4B &amp; 5A, Road &lt;12&gt;, Banani'), 'Shipping address HTML entities are escaped');
    assert.ok(msg.includes('TRX998877&lt;A&gt;'), 'Transaction ID HTML entities are escaped');

    // Cancellation & payment status formatters also include order details and escape characters
    const cancelMsg = NotificationService.formatTelegramOrderCancelledMessage(mockOrder, 'Customer <cancelled> & reordered', 'Admin');
    assert.ok(cancelMsg.includes('ORDER CANCELLED'));
    assert.ok(cancelMsg.includes('#RCK-TG-9001'));
    assert.ok(cancelMsg.includes('Customer &lt;cancelled&gt; &amp; reordered'));

    const paymentMsg = NotificationService.formatTelegramPaymentStatusChangedMessage(mockOrder, 'paid', 'Admin', 'Verified <bKash>');
    assert.ok(paymentMsg.includes('PAYMENT STATUS UPDATED'));
    assert.ok(paymentMsg.includes('PAID'));
    assert.ok(paymentMsg.includes('Verified &lt;bKash&gt;'));

    // When TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID are missing, sendTelegramOrderCreated skips silently without throwing
    const prevToken = process.env.TELEGRAM_BOT_TOKEN;
    const prevChat = process.env.TELEGRAM_CHAT_ID;
    delete process.env.TELEGRAM_BOT_TOKEN;
    delete process.env.TELEGRAM_CHAT_ID;
    try {
      const sendRes = await NotificationService.sendTelegramOrderCreated(mockOrder);
      assert.equal(sendRes.success, false);
      assert.equal(sendRes.simulated, true);
    } finally {
      if (prevToken !== undefined) process.env.TELEGRAM_BOT_TOKEN = prevToken;
      if (prevChat !== undefined) process.env.TELEGRAM_CHAT_ID = prevChat;
    }
  });
});
