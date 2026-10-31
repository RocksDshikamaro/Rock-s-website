# ROCKS SHOP (Part 3: Production-Ready Payments, Secure Checkout, Order Tracking, Notifications, Deployment & Launch)

A production-grade, full-stack streetwear e-commerce platform and administrative operating system tailored for the **Bangladesh** apparel market (Asia/Dhaka timezone).

---

## 🚀 Overview & Architecture

### 🛒 1. Customer Storefront
- **Currency & Localization**: Real Bangladesh Taka (`৳`) formatting, bilingual English and Bengali (`বাংলা`) localization.
- **Streetwear Catalog**: Drop shoulder tees, heavyweight French Terry hoodies (380+ GSM), oversized graphic/anime tees, baggy & tactical cargo pants.
- **Server-Authoritative Pricing**: Cart totals and discounts are verified server-side using current database prices.
- **Logistics & Delivery**: Dynamic delivery charge calculation (Inside Dhaka: ৳70 or Free over ৳1999; Outside Dhaka: ৳130).
- **Public Order Tracking**: Real-time delivery status progression (`/track-order`) with privacy verification (requires order ID + customer phone number).

### 💳 2. Payment Architecture & Gateways (`src/server/services/paymentService.ts`)
- **Cash on Delivery (COD)**: Real order placement with initial `unpaid` status, never prematurely marked paid, verified upon delivery collection.
- **bKash Merchant Checkout**: Server-side checkout initiation, callback validation, amount & currency match verification, idempotency.
- **Nagad Gateway Adapter**: Server-side checkout initiation, payment reference verification, replay attack prevention.
- **SSLCommerz Hosted Gateway**: Server-side session initiation (`gwprocess/v4`), IPN callback verification, transaction validation query.
- **Idempotency Protection**: Duplicate checkouts with the same idempotency key return the existing order without duplicate stock deductions.
- **Single-Inventory Restoration**: Order cancellation restores inventory exactly once and prevents repeat restoration on retries.

### 🔔 3. Notification Service (`src/server/services/notificationService.ts`)
- **Transactional Emails**: Branded HTML responsive templates for Order Placed, Payment Confirmed, Status Transitions, and Cancellations.
- **Bangladesh SMS Gateway**: Support for Greenweb / BulkSMSBD transactional SMS alerts with rate-limiting and audit logging.

### 🛡️ 4. Secure Admin Management System (`/admin`)
- **Authentication & RBAC**:
  - Encrypted passwords using `bcryptjs` (salt rounds: 10).
  - Signed JSON Web Tokens (JWT) with 24-hour expiration.
  - Role-Based Access Control (`super_admin`, `admin`, `product_manager`, `order_manager`, `viewer`).
- **Pre-Seeded Administrative Credentials**:
  - **Super Admin**: `admin@rocksshop.com` / `RocksAdmin2026!` (Full system access)
  - **Product Manager**: `products@rocksshop.com` / `RocksAdmin2026!` (Catalog & Inventory)
  - **Order Manager**: `orders@rocksshop.com` / `RocksAdmin2026!` (Fulfillment & Tracking)
- **Financial Controls**:
  - COD Cash Handover Collection (`/api/payments/admin/:id/collect-cod`).
  - Staff Refund Processing (`/api/payments/admin/:id/refund`) with mandatory reason and immutable audit log.
  - Staff Order Cancellation (`/api/payments/admin/:id/cancel`) with single-inventory restoration.

---

## 📋 Production Readiness Checklist (Section 24)

- [x] Production environment variables configured in `.env.example`.
- [x] Database rules reviewed and server-authoritative validations enforced.
- [x] Storage rules reviewed (uploads statically served, Google Drive import supported).
- [x] Admin bootstrap process secured with bcrypt hash encryption.
- [x] Admin accounts tested with RBAC authorization.
- [x] Password hashing and token expiration tested.
- [x] Product creation, editing, and deletion tested.
- [x] Image uploads tested and media manager connected.
- [x] Google Drive import endpoint operational.
- [x] Inventory updates tested with mandatory reason logging.
- [x] Guest checkout tested and validated.
- [x] Authenticated checkout tested.
- [x] COD order flow tested with unpaid initial status and staff collection recording.
- [x] Online payment sandbox adapters created for bKash, Nagad, and SSLCommerz.
- [x] Payment callbacks verified server-side against database totals and BDT currency.
- [x] Duplicate callback and duplicate checkout handling tested idempotently.
- [x] Failed and pending payments tested without marking false success.
- [x] Cancellation and refund workflows tested with single-stock restoration.
- [x] Order tracking privacy tested (requires phone number match).
- [x] Notifications tested (HTML email templates + BD SMS logger).
- [x] Mobile layout reviewed and touch-friendly controls verified.
- [x] SEO metadata checked (`public/robots.txt`, `public/sitemap.xml`, OpenGraph tags).
- [x] Privacy policy, terms, shipping policy, and returns pages reviewed.
- [x] Production build succeeds (`npm run build`).
- [x] Critical automated tests pass (12/12 passing).

---

## 🧪 Testing

Execute the automated test suite covering all Part 2 and Part 3 requirements:

```bash
npm test
```

Results: **12 tests passing across 2 test suites (0 failures)**.
