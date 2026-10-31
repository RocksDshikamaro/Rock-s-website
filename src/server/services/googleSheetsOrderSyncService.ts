/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { db } from '../db/database';
import { DbOrder } from '../db/types';

export interface FormattedOrderSheetRow {
  order_id: string;
  order_number: string;
  date: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  shipping_address: string;
  district: string;
  city_or_area: string;
  delivery_notes: string;
  subtotal: number;
  delivery_charge: number;
  discount_amount: number;
  total_amount: number;
  advance_amount?: number;
  due_amount?: number;
  transaction_id?: string;
  sender_phone?: string;
  currency: string;
  payment_method: string;
  payment_status: string;
  order_status: string;
  total_items_count: number;
  items_summary: string;
  skus: string;
}

export class GoogleSheetsOrderSyncService {
  /**
   * Format a DbOrder into a clean spreadsheet record
   */
  static formatOrderForSheet(order: DbOrder): FormattedOrderSheetRow {
    const totalItems = order.items.reduce((sum, item) => sum + item.quantity, 0);
    const itemsSummary = order.items
      .map(
        (i) =>
          `${i.productName} [${i.size || 'M'}, ${i.color || 'Standard'}] x${i.quantity} (@৳${i.unitPrice})`
      )
      .join('; ');
    const skus = order.items.map((i) => i.sku).filter(Boolean).join(', ');

    const dateFormatted = new Date(order.createdAt).toLocaleString('en-BD', {
      timeZone: 'Asia/Dhaka',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    return {
      order_id: order.id,
      order_number: order.orderNumber,
      date: dateFormatted,
      customer_name: order.customerName,
      customer_phone: order.customerPhone,
      customer_email: order.customerEmail || '',
      shipping_address: order.shippingAddress,
      district: order.district,
      city_or_area: order.cityOrArea,
      delivery_notes: order.deliveryNotes || '',
      subtotal: order.subtotal,
      delivery_charge: order.deliveryCharge,
      discount_amount: order.discountAmount || 0,
      total_amount: order.totalAmount,
      advance_amount: order.advanceAmount ?? Math.round(order.totalAmount * 0.25),
      due_amount: order.dueAmount ?? (order.totalAmount - (order.advanceAmount ?? Math.round(order.totalAmount * 0.25))),
      transaction_id: order.transactionId || '',
      sender_phone: order.senderPhone || '',
      currency: 'BDT',
      payment_method: order.paymentMethod.toUpperCase(),
      payment_status: order.paymentStatus.toUpperCase(),
      order_status: order.orderStatus.toUpperCase(),
      total_items_count: totalItems,
      items_summary: itemsSummary,
      skus,
    };
  }

  /**
   * Automatically send order to the configured Google Sheet Webhook
   */
  static async syncOrder(order: DbOrder): Promise<{ success: boolean; message: string }> {
    try {
      const settings = db.getSettings() as any;
      const isEnabled = settings.googleSheetsOrderSyncEnabled ?? false;
      const webhookUrl = settings.googleSheetsOrderWebhookUrl?.trim();

      if (!isEnabled || !webhookUrl) {
        return {
          success: false,
          message: 'Google Sheets order sync is not configured or disabled in settings.',
        };
      }

      const row = this.formatOrderForSheet(order);

      // Send to Google Apps Script Web App / Webhook endpoint
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'ROCKS-SHOP-OrderSync/1.0',
        },
        body: JSON.stringify({
          action: 'new_order',
          order: row,
          timestamp: new Date().toISOString(),
        }),
      });

      if (!response.ok) {
        throw new Error(`Google Sheet Webhook returned HTTP ${response.status}`);
      }

      // Record last sync timestamp
      const now = new Date().toISOString();
      db.updateSettings(
        {
          googleSheetsLastOrderSyncAt: now,
        } as any,
        'Order Sync System'
      );

      // Record audit log
      db.addAuditLog({
        id: `audit-${Date.now()}`,
        actorId: 'system',
        actorName: 'Google Sheets Order Sync',
        actorRole: 'admin',
        action: 'google_sheets_order_synced',
        targetType: 'order',
        targetId: order.id,
        details: { orderNumber: order.orderNumber, webhookUrl },
        timestamp: now,
      });

      return {
        success: true,
        message: `Order #${order.orderNumber} successfully appended to Google Sheet.`,
      };
    } catch (err: any) {
      console.error('[Google Sheet Order Sync Error]:', err.message);
      return {
        success: false,
        message: err.message || 'Failed to sync order to Google Sheet.',
      };
    }
  }

  /**
   * Test Webhook connectivity by sending a test order row
   */
  static async testWebhook(webhookUrl: string): Promise<{ success: boolean; message: string }> {
    try {
      if (!webhookUrl || !webhookUrl.startsWith('http')) {
        return { success: false, message: 'Please provide a valid HTTP/HTTPS Webhook URL.' };
      }

      const samplePayload = {
        action: 'test_connection',
        order: {
          order_id: 'TEST-ORDER-001',
          order_number: 'RCK-TEST-SAMPLE',
          date: new Date().toLocaleString('en-BD', { timeZone: 'Asia/Dhaka' }),
          customer_name: 'ROCKS Test Customer',
          customer_phone: '01700000000',
          customer_email: 'test@rocksshop.com',
          shipping_address: 'House 42, Road 11, Banani',
          district: 'Dhaka',
          city_or_area: 'Banani',
          delivery_notes: 'Test order from Admin Panel Settings',
          subtotal: 1250,
          delivery_charge: 60,
          discount_amount: 0,
          total_amount: 1310,
          currency: 'BDT',
          payment_method: 'COD',
          payment_status: 'UNPAID',
          order_status: 'PENDING',
          total_items_count: 1,
          items_summary: 'Tokyo Cyber Kanji Tee [L, Black] x1 (@৳1250)',
          skus: 'RCK-TS01-BLK-L',
        },
        timestamp: new Date().toISOString(),
      };

      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'ROCKS-SHOP-WebhookTester/1.0',
        },
        body: JSON.stringify(samplePayload),
      });

      if (!res.ok) {
        return {
          success: false,
          message: `Webhook test failed with HTTP ${res.status}. Make sure the Google Apps Script is published as a Web App with access set to "Anyone".`,
        };
      }

      return {
        success: true,
        message: 'Google Sheet Webhook connection successful! Test order was received by the sheet.',
      };
    } catch (err: any) {
      return {
        success: false,
        message: `Connection error: ${err.message || 'Unable to reach Google Sheet Webhook.'}`,
      };
    }
  }

  /**
   * Sync all existing orders from the database to Google Sheet
   */
  static async syncAllOrders(webhookUrl?: string): Promise<{
    success: boolean;
    syncedCount: number;
    failedCount: number;
    message: string;
  }> {
    const settings = db.getSettings() as any;
    const targetUrl = webhookUrl || settings.googleSheetsOrderWebhookUrl;

    if (!targetUrl) {
      return {
        success: false,
        syncedCount: 0,
        failedCount: 0,
        message: 'No Google Sheet Webhook URL configured.',
      };
    }

    const { orders } = db.getOrders({ limit: 1000 });
    let syncedCount = 0;
    let failedCount = 0;

    for (const order of orders) {
      const res = await this.syncOrder(order);
      if (res.success) {
        syncedCount++;
      } else {
        failedCount++;
      }
    }

    return {
      success: true,
      syncedCount,
      failedCount,
      message: `Completed batch sync: ${syncedCount} orders synced, ${failedCount} failed.`,
    };
  }

  /**
   * Generates a complete CSV formatted string of all orders in the database
   */
  static exportOrdersCsv(): string {
    const { orders } = db.getOrders({ limit: 2000 });

    const headers = [
      'Order Number',
      'Date (Asia/Dhaka)',
      'Customer Name',
      'Phone Number',
      'Email',
      'Shipping Address',
      'District',
      'City / Area',
      'Items Ordered',
      'Total Items',
      'Subtotal (BDT)',
      'Delivery Charge (BDT)',
      'Discount (BDT)',
      'Total Amount (BDT)',
      'Advance Paid (BDT)',
      'Due at Delivery (BDT)',
      'Transaction ID (TrxID)',
      'Sender Phone',
      'Payment Method',
      'Payment Status',
      'Order Status',
      'SKUs',
      'Notes',
    ];

    const escapeCsv = (val: any) => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = orders.map((order) => {
      const formatted = this.formatOrderForSheet(order);
      return [
        escapeCsv(formatted.order_number),
        escapeCsv(formatted.date),
        escapeCsv(formatted.customer_name),
        escapeCsv(formatted.customer_phone),
        escapeCsv(formatted.customer_email),
        escapeCsv(formatted.shipping_address),
        escapeCsv(formatted.district),
        escapeCsv(formatted.city_or_area),
        escapeCsv(formatted.items_summary),
        escapeCsv(formatted.total_items_count),
        escapeCsv(formatted.subtotal),
        escapeCsv(formatted.delivery_charge),
        escapeCsv(formatted.discount_amount),
        escapeCsv(formatted.total_amount),
        escapeCsv(formatted.advance_amount ?? ''),
        escapeCsv(formatted.due_amount ?? ''),
        escapeCsv(formatted.transaction_id ?? ''),
        escapeCsv(formatted.sender_phone ?? ''),
        escapeCsv(formatted.payment_method),
        escapeCsv(formatted.payment_status),
        escapeCsv(formatted.order_status),
        escapeCsv(formatted.skus),
        escapeCsv(formatted.delivery_notes),
      ].join(',');
    });

    return [headers.join(','), ...rows].join('\n');
  }

  /**
   * Returns copy-paste ready Google Apps Script code for the admin
   */
  static getAppsScriptCode(): string {
    return `/**
 * ROCKS SHOP — Google Sheets Order Auto-Receiver
 * 
 * Instructions:
 * 1. Open your Google Sheet.
 * 2. Click Extensions > Apps Script.
 * 3. Replace all existing code with this script.
 * 4. Click Save, then click "Deploy" > "New deployment".
 * 5. Select type: "Web app".
 * 6. Execute as: "Me", Who has access: "Anyone".
 * 7. Click Deploy, copy the Web App URL, and paste it into ROCKS SHOP Admin Settings!
 */

function doPost(e) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Orders");
    if (!sheet) {
      sheet = SpreadsheetApp.getActiveSpreadsheet().insertSheet("Orders");
    }

    // Initialize headers if sheet is empty
    if (sheet.getLastRow() === 0) {
      var headers = [
        "Order Number", "Date (BST)", "Customer Name", "Phone Number",
        "Email", "Shipping Address", "District", "City / Area",
        "Items Summary", "Total Items", "Subtotal (BDT)", "Delivery Fee (BDT)",
        "Discount (BDT)", "Total Amount (BDT)", "Payment Method", "Payment Status",
        "Order Status", "SKUs", "Delivery Notes"
      ];
      sheet.appendRow(headers);
      var headerRange = sheet.getRange(1, 1, 1, headers.length);
      headerRange.setBackground("#172033");
      headerRange.setFontColor("#FFFFFF");
      headerRange.setFontWeight("bold");
      sheet.setFrozenRows(1);
    }

    var data = JSON.parse(e.postData.contents);
    var o = data.order;

    if (!o) {
      return ContentService.createTextOutput(JSON.stringify({ success: false, error: "No order payload received" }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // Append new order row
    sheet.appendRow([
      o.order_number,
      o.date,
      o.customer_name,
      o.customer_phone,
      o.customer_email || "",
      o.shipping_address,
      o.district,
      o.city_or_area,
      o.items_summary,
      o.total_items_count,
      o.subtotal,
      o.delivery_charge,
      o.discount_amount || 0,
      o.total_amount,
      o.payment_method,
      o.payment_status,
      o.order_status,
      o.skus,
      o.delivery_notes || ""
    ]);

    return ContentService.createTextOutput(JSON.stringify({ success: true, message: "Order logged successfully" }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ success: false, error: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet(e) {
  return ContentService.createTextOutput("ROCKS SHOP Order Receiver Webhook is active and healthy!");
}
`;
  }
}
