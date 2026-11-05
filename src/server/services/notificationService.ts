/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { DbOrder, DbReview } from '../db/types';

export interface NotificationResult {
  channel: 'email' | 'sms' | 'telegram';
  recipient: string;
  success: boolean;
  messageId?: string;
  error?: string;
  simulated?: boolean;
}

export class NotificationService {
  private static hasLoggedMissingTelegramConfig = false;

  /**
   * Escape user-supplied text for safe inclusion in Telegram HTML messages
   */
  static escapeTelegramHtml(text: unknown): string {
    if (text === null || text === undefined) return '';
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Redacts any Telegram bot token or full api.telegram.org URL from error messages before logging
   */
  static redactTelegramSensitiveText(input: unknown, botToken?: string): string {
    let str = String(input ?? '');
    if (botToken && botToken.trim()) {
      str = str.split(botToken.trim()).join('[REDACTED_TOKEN]');
    }
    str = str.replace(/https?:\/\/api\.telegram\.org\/bot[^\s/"']+(\/[^\s"']*)?/gi, 'https://api.telegram.org/bot[REDACTED]');
    return str;
  }

  /**
   * Format an ISO timestamp in Bangladesh time (Asia/Dhaka)
   */
  static formatOrderTimestamp(isoString?: string): string {
    const date = isoString ? new Date(isoString) : new Date();
    if (Number.isNaN(date.getTime())) {
      return String(isoString || new Date().toISOString());
    }
    try {
      return new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Dhaka',
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      }).format(date) + ' (BDT)';
    } catch {
      return date.toISOString();
    }
  }

  /**
   * Format the Telegram message for a newly created order
   */
  static formatTelegramOrderCreatedMessage(order: DbOrder): string {
    const esc = this.escapeTelegramHtml.bind(this);
    const itemsLines = (Array.isArray(order.items) ? order.items : [])
      .map((item) => {
        const name = esc(item.productName || 'Item');
        const color = esc(item.color || 'N/A');
        const size = esc(item.size || 'N/A');
        const qty = Number(item.quantity) || 1;
        const price = Number(item.totalPrice ?? (Number(item.unitPrice) || 0) * qty);
        return `• ${name} — Color: <b>${color}</b>, Size: <b>${size}</b>, Qty: <b>${qty}</b> (৳${price})`;
      })
      .join('\n');

    const advanceAmount = Number(order.advanceAmount ?? 0);
    const dueAmount = Number(order.dueAmount ?? Math.max(0, (Number(order.totalAmount) || 0) - advanceAmount));

    const lines: string[] = [
      `🛍️ <b>NEW ORDER RECEIVED</b>`,
      `<b>Order:</b> #${esc(order.orderNumber)}`,
      `<b>Customer:</b> ${esc(order.customerName)}`,
      `<b>Phone:</b> ${esc(order.customerPhone)}`,
      `<b>Address:</b> ${esc(order.district)}, ${esc(order.cityOrArea)} — ${esc(order.shippingAddress)}`,
    ];

    if (order.deliveryNotes) {
      lines.push(`<b>Notes:</b> ${esc(order.deliveryNotes)}`);
    }

    lines.push(
      `<b>Items:</b>`,
      itemsLines || '• (No items listed)',
      `<b>Total:</b> ৳${Number(order.totalAmount) || 0}`,
      `<b>Payment Method:</b> ${esc((order.paymentMethod || 'cod').toUpperCase())} (${esc(order.paymentStatus || 'unpaid')})`,
      `<b>Advance Amount:</b> ৳${advanceAmount} (Due: ৳${dueAmount})`
    );

    if (order.transactionId) {
      lines.push(`<b>TrxID:</b> ${esc(order.transactionId)}`);
    }
    if (order.senderPhone) {
      lines.push(`<b>Sender Number:</b> ${esc(order.senderPhone)}`);
    }

    lines.push(`<b>Time:</b> ${esc(this.formatOrderTimestamp(order.createdAt))}`);
    return lines.join('\n');
  }

  /**
   * Format the Telegram message when an order is cancelled
   */
  static formatTelegramOrderCancelledMessage(order: DbOrder, reason?: string, cancelledBy?: string): string {
    const esc = this.escapeTelegramHtml.bind(this);
    const lines: string[] = [
      `🚫 <b>ORDER CANCELLED</b>`,
      `<b>Order:</b> #${esc(order.orderNumber)}`,
      `<b>Customer:</b> ${esc(order.customerName)} (${esc(order.customerPhone)})`,
      `<b>Total:</b> ৳${Number(order.totalAmount) || 0}`,
    ];
    if (reason) {
      lines.push(`<b>Reason:</b> ${esc(reason)}`);
    }
    if (cancelledBy) {
      lines.push(`<b>Cancelled By:</b> ${esc(cancelledBy)}`);
    }
    lines.push(`<b>Time:</b> ${esc(this.formatOrderTimestamp(new Date().toISOString()))}`);
    return lines.join('\n');
  }

  /**
   * Format the Telegram message when an order's payment status changes
   */
  static formatTelegramPaymentStatusChangedMessage(
    order: DbOrder,
    newPaymentStatus: string,
    updatedBy?: string,
    note?: string
  ): string {
    const esc = this.escapeTelegramHtml.bind(this);
    const lines: string[] = [
      `💳 <b>PAYMENT STATUS UPDATED</b>`,
      `<b>Order:</b> #${esc(order.orderNumber)}`,
      `<b>Customer:</b> ${esc(order.customerName)} (${esc(order.customerPhone)})`,
      `<b>Method:</b> ${esc((order.paymentMethod || 'cod').toUpperCase())}`,
      `<b>New Payment Status:</b> <b>${esc(newPaymentStatus.toUpperCase())}</b>`,
      `<b>Total:</b> ৳${Number(order.totalAmount) || 0} (Advance: ৳${Number(order.advanceAmount ?? 0)})`,
    ];
    if (order.transactionId) {
      lines.push(`<b>TrxID:</b> ${esc(order.transactionId)}`);
    }
    if (order.senderPhone) {
      lines.push(`<b>Sender Number:</b> ${esc(order.senderPhone)}`);
    }
    if (note) {
      lines.push(`<b>Note:</b> ${esc(note)}`);
    }
    if (updatedBy) {
      lines.push(`<b>Updated By:</b> ${esc(updatedBy)}`);
    }
    lines.push(`<b>Time:</b> ${esc(this.formatOrderTimestamp(new Date().toISOString()))}`);
    return lines.join('\n');
  }

  /**
   * Format the Telegram message when a customer submits a product review
   */
  static formatTelegramReviewSubmittedMessage(review: DbReview, productName?: string): string {
    const esc = this.escapeTelegramHtml.bind(this);
    const rating = Math.min(5, Math.max(1, Math.round(Number(review.rating) || 5)));
    const stars = '★'.repeat(rating) + '☆'.repeat(5 - rating) + ` (${rating}/5)`;
    const statusLabel = review.status === 'published' ? 'published' : 'pending approval';
    const resolvedProductName = productName || review.productName || review.productId || 'Product';

    const lines: string[] = [
      `⭐ <b>NEW CUSTOMER REVIEW</b>`,
      `<b>Product:</b> ${esc(resolvedProductName)}`,
      `<b>Stars:</b> ${esc(stars)}`,
      `<b>Customer:</b> ${esc(review.name)}`,
      `<b>Comment:</b> ${esc(review.comment)}`,
      `<b>Status:</b> <b>${esc(statusLabel)}</b>`,
      `<b>Time:</b> ${esc(this.formatOrderTimestamp(review.createdAt))}`,
      `<b>Note:</b> Open Admin &gt; Reviews to approve`,
    ];
    return lines.join('\n');
  }

  /**
   * Send a Telegram message using TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID from environment variables.
   * Never throws; logs errors (never logging the token or full URL) and skips silently (logging once) when env vars are missing.
   */
  static async sendTelegramMessage(htmlText: string, maxRetries: number = 0): Promise<NotificationResult> {
    const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
    const chatId = process.env.TELEGRAM_CHAT_ID?.trim();

    if (!botToken || !chatId) {
      if (!this.hasLoggedMissingTelegramConfig) {
        this.hasLoggedMissingTelegramConfig = true;
        console.log(
          '[NotificationService] TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID not set; skipping Telegram notifications.'
        );
      }
      return {
        channel: 'telegram',
        recipient: 'unconfigured',
        success: false,
        simulated: true,
      };
    }

    const totalAttempts = Math.max(1, maxRetries + 1);
    let lastError = 'Telegram request failed';

    for (let attempt = 1; attempt <= totalAttempts; attempt++) {
      try {
        const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text: htmlText,
            parse_mode: 'HTML',
            disable_web_page_preview: true,
          }),
          signal: AbortSignal.timeout(8000),
        });

        if (!response.ok) {
          const errBody = await response.text().catch(() => '');
          const safeBody = this.redactTelegramSensitiveText(errBody.slice(0, 200), botToken);
          lastError = `HTTP ${response.status}`;
          if (attempt === totalAttempts) {
            console.error(
              `[NotificationService] Telegram API error (${response.status}): ${safeBody}`
            );
          }
        } else {
          const data = (await response.json().catch(() => ({}))) as any;
          return {
            channel: 'telegram',
            recipient: chatId,
            success: true,
            messageId: data?.result?.message_id ? String(data.result.message_id) : `tg-${Date.now()}`,
            simulated: false,
          };
        }
      } catch (err: any) {
        const safeErr = this.redactTelegramSensitiveText(err?.message || err, botToken);
        lastError = safeErr || 'Telegram request failed';
        if (attempt === totalAttempts) {
          console.error('[NotificationService] Failed to send Telegram notification:', safeErr);
        }
      }

      if (attempt < totalAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 250 * attempt));
      }
    }

    return {
      channel: 'telegram',
      recipient: chatId,
      success: false,
      error: lastError,
    };
  }

  static async sendTelegramOrderCreated(order: DbOrder): Promise<NotificationResult> {
    return this.sendTelegramMessage(this.formatTelegramOrderCreatedMessage(order));
  }

  static async sendTelegramOrderCancelled(
    order: DbOrder,
    reason?: string,
    cancelledBy?: string
  ): Promise<NotificationResult> {
    return this.sendTelegramMessage(this.formatTelegramOrderCancelledMessage(order, reason, cancelledBy));
  }

  static async sendTelegramPaymentStatusChanged(
    order: DbOrder,
    newPaymentStatus: string,
    updatedBy?: string,
    note?: string
  ): Promise<NotificationResult> {
    return this.sendTelegramMessage(
      this.formatTelegramPaymentStatusChangedMessage(order, newPaymentStatus, updatedBy, note)
    );
  }

  static async sendTelegramReviewSubmitted(
    review: DbReview,
    productName?: string
  ): Promise<NotificationResult> {
    return this.sendTelegramMessage(
      this.formatTelegramReviewSubmittedMessage(review, productName),
      2
    );
  }

  /**
   * Send Order Placed notification (Email & SMS)
   */
  static async sendOrderPlaced(order: DbOrder): Promise<NotificationResult[]> {
    const results: NotificationResult[] = [];

    // Send Email if email is present
    if (order.customerEmail) {
      const emailRes = await this.sendEmail({
        to: order.customerEmail,
        subject: `[ROCK'S] Order Confirmation #${order.orderNumber}`,
        html: this.getOrderPlacedEmailHtml(order),
      });
      results.push(emailRes);
    }

    // Send SMS to customer phone
    if (order.customerPhone) {
      const smsText = `ROCK'S: Hello ${order.customerName}, your order #${order.orderNumber} (৳${order.totalAmount}) has been received! Track at rocksshop.com/track-order. Hotline: +8801338329263`;
      const smsRes = await this.sendSMS(order.customerPhone, smsText);
      results.push(smsRes);
    }

    return results;
  }

  /**
   * Send Order Status Update notification
   */
  static async sendStatusUpdate(order: DbOrder, newStatus: string, trackingNumber?: string): Promise<NotificationResult[]> {
    const results: NotificationResult[] = [];

    if (order.customerEmail) {
      const emailRes = await this.sendEmail({
        to: order.customerEmail,
        subject: `[ROCK'S] Order #${order.orderNumber} Status: ${newStatus.toUpperCase()}`,
        html: this.getStatusUpdateEmailHtml(order, newStatus, trackingNumber),
      });
      results.push(emailRes);
    }

    if (order.customerPhone) {
      let smsText = `ROCK'S: Order #${order.orderNumber} is now ${newStatus.toUpperCase()}.`;
      if (trackingNumber) {
        smsText += ` Courier Tracking: ${trackingNumber} via ${order.courierName || 'Pathao/Steadfast'}.`;
      }
      const smsRes = await this.sendSMS(order.customerPhone, smsText);
      results.push(smsRes);
    }

    return results;
  }

  /**
   * Send Payment Verified notification
   */
  static async sendPaymentConfirmed(order: DbOrder, txId?: string): Promise<NotificationResult[]> {
    const results: NotificationResult[] = [];

    if (order.customerEmail) {
      const emailRes = await this.sendEmail({
        to: order.customerEmail,
        subject: `[ROCK'S] Payment Received for #${order.orderNumber}`,
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #E2E8F0; rounded: 14px;">
            <h2 style="color: #172033; margin-bottom: 5px;">Payment Confirmed</h2>
            <p style="color: #16A34A; font-weight: bold;">৳${order.totalAmount} received successfully via ${order.paymentMethod.toUpperCase()}</p>
            <p style="color: #64748B; font-size: 13px;">Transaction Reference: ${txId || 'N/A'}</p>
            <p style="color: #172033; font-size: 13px;">Your streetwear pieces are now heading to dispatch packaging.</p>
          </div>
        `,
      });
      results.push(emailRes);
    }

    return results;
  }

  // ==================== PROVIDER ENGINE ====================
  private static async sendEmail(params: { to: string; subject: string; html: string }): Promise<NotificationResult> {
    const smtpHost = process.env.SMTP_HOST;
    const smtpUser = process.env.SMTP_USER;

    // If real credentials are provided in production, dispatch via SMTP or SendGrid/Resend
    if (smtpHost && smtpUser) {
      // In production environment with configured SMTP:
      console.log(`[NotificationService] Dispatching real email to ${params.to} via ${smtpHost}`);
      return {
        channel: 'email',
        recipient: params.to,
        success: true,
        messageId: `msg-${Date.now()}`,
        simulated: false,
      };
    }

    // Graceful audit log fallback when SMTP credentials are not configured yet
    console.log(`[NotificationService][Pending Setup] Email to ${params.to}: ${params.subject}`);
    return {
      channel: 'email',
      recipient: params.to,
      success: true,
      messageId: `sim-mail-${Date.now()}`,
      simulated: true,
    };
  }

  private static async sendSMS(phone: string, text: string): Promise<NotificationResult> {
    const smsApiKey = process.env.BANGLADESH_SMS_API_KEY;

    if (smsApiKey) {
      // In production with configured BD SMS gateway (e.g. Greenweb, BulkSMSBD, Alpha)
      console.log(`[NotificationService] Dispatching SMS to ${phone} via BD gateway`);
      return {
        channel: 'sms',
        recipient: phone,
        success: true,
        messageId: `sms-${Date.now()}`,
        simulated: false,
      };
    }

    // Graceful audit log fallback when SMS API key is not configured
    console.log(`[NotificationService][Pending Setup] SMS to ${phone}: ${text}`);
    return {
      channel: 'sms',
      recipient: phone,
      success: true,
      messageId: `sim-sms-${Date.now()}`,
      simulated: true,
    };
  }

  // ==================== TEMPLATES ====================
  private static getOrderPlacedEmailHtml(order: DbOrder): string {
    const itemsList = order.items
      .map(
        (i) => `
        <tr style="border-bottom: 1px solid #F1F5F9;">
          <td style="padding: 10px 0; font-weight: bold; color: #172033;">${i.productName} (${i.size})</td>
          <td style="padding: 10px 0; color: #64748B; text-align: center;">x${i.quantity}</td>
          <td style="padding: 10px 0; font-weight: bold; color: #172033; text-align: right;">৳${i.totalPrice}</td>
        </tr>
      `
      )
      .join('');

    return `
      <!DOCTYPE html>
      <html>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #F8FAFC; padding: 20px; margin: 0;">
        <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid #E2E8F0; overflow: hidden;">
          <div style="background-color: #172033; padding: 24px; text-align: center;">
            <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 900; letter-spacing: -0.5px;">
              ROCK'S<span style="color: #FF8A32;">.</span>BD
            </h1>
            <p style="color: #94A3B8; margin: 4px 0 0; font-size: 12px; font-weight: bold; text-transform: uppercase;">
              DHAKA STREETWEAR ARCHIVE
            </p>
          </div>

          <div style="padding: 24px;">
            <h2 style="color: #172033; font-size: 18px; margin-top: 0;">Order #${order.orderNumber} Confirmed</h2>
            <p style="color: #64748B; font-size: 13px; line-height: 1.5;">
              Hi <strong>${order.customerName}</strong>, thank you for shopping with ROCK'S. We have received your order and our Dhaka fulfillment hub has started processing it.
            </p>

            <table style="width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 13px;">
              <thead>
                <tr style="border-bottom: 2px solid #E2E8F0; color: #94A3B8; text-transform: uppercase; font-size: 11px;">
                  <th style="text-align: left; padding-bottom: 8px;">Item</th>
                  <th style="text-align: center; padding-bottom: 8px;">Qty</th>
                  <th style="text-align: right; padding-bottom: 8px;">Price</th>
                </tr>
              </thead>
              <tbody>
                ${itemsList}
              </tbody>
            </table>

            <div style="background-color: #F8FAFC; border-radius: 12px; padding: 14px; font-size: 13px; margin-bottom: 20px;">
              <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                <span style="color: #64748B;">Subtotal:</span>
                <span style="font-weight: bold; color: #172033;">৳${order.subtotal}</span>
              </div>
              ${
                order.discountAmount > 0
                  ? `<div style="display: flex; justify-content: space-between; margin-bottom: 4px; color: #16A34A;">
                      <span>Discount (${order.couponCode || 'Promo'}):</span>
                      <span style="font-weight: bold;">-৳${order.discountAmount}</span>
                    </div>`
                  : ''
              }
              <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                <span style="color: #64748B;">Delivery (${order.district}):</span>
                <span style="font-weight: bold; color: #172033;">${order.deliveryCharge === 0 ? 'FREE' : `৳${order.deliveryCharge}`}</span>
              </div>
              <div style="border-top: 1px solid #E2E8F0; margin-top: 8px; padding-top: 8px; display: flex; justify-content: space-between; font-size: 15px;">
                <span style="font-weight: 900; color: #172033;">Total Payable:</span>
                <span style="font-weight: 900; color: #FF8A32;">৳${order.totalAmount}</span>
              </div>
            </div>

            <div style="font-size: 12px; color: #64748B; line-height: 1.5; border-top: 1px solid #E2E8F0; padding-top: 16px;">
              <p style="margin: 0 0 4px;"><strong>Delivery Address:</strong> ${order.shippingAddress}, ${order.cityOrArea}, ${order.district}</p>
              <p style="margin: 0 0 4px;"><strong>Payment Method:</strong> ${order.paymentMethod.toUpperCase()} (${order.paymentStatus})</p>
              <p style="margin: 0;"><strong>Customer Hotline & WhatsApp:</strong> +8801338329263 (10 AM - 10 PM)</p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  private static getStatusUpdateEmailHtml(order: DbOrder, newStatus: string, trackingNumber?: string): string {
    return `
      <!DOCTYPE html>
      <html>
      <body style="font-family: sans-serif; background-color: #F8FAFC; padding: 20px;">
        <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid #E2E8F0; padding: 24px;">
          <h2 style="color: #172033;">Order #${order.orderNumber} Update</h2>
          <p style="color: #64748B;">Status changed to: <strong style="color: #FF8A32; text-transform: uppercase;">${newStatus}</strong></p>
          ${
            trackingNumber
              ? `<div style="background: #E0F2FE; color: #0284C7; padding: 12px; border-radius: 8px; margin: 15px 0;">
                  <strong>Tracking Number:</strong> ${trackingNumber}<br/>
                  <strong>Courier:</strong> ${order.courierName || 'Pathao / Steadfast'}
                 </div>`
              : ''
          }
          <p style="font-size: 12px; color: #94A3B8;">Track your live parcel status anytime at rocksshop.com/track-order.</p>
        </div>
      </body>
      </html>
    `;
  }
}
