/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { db } from '../db/database';

export class HtmlExportService {
  /**
   * Generates a complete standalone offline HTML webpage of the ROCKS SHOP Storefront
   */
  static generateStorefrontHtml(): string {
    const { products } = db.getProducts({ limit: 1000 });
    const categories = db.getCategories();
    const settings = db.getSettings();

    const timestamp = new Date().toLocaleString('en-BD', {
      timeZone: 'Asia/Dhaka',
      dateStyle: 'full',
      timeStyle: 'short',
    });

    const productsJson = JSON.stringify(
      products.map((p) => ({
        id: p.id,
        name: p.name,
        nameBn: p.nameBn,
        category: p.categoryName,
        price: typeof p.basePrice === 'number' ? p.basePrice : Number((p as any).price) || 1250,
        comparePrice: p.compareAtPrice,
        sku: p.sku,
        sizes: p.availableSizes || ['M', 'L', 'XL'],
        colors: p.availableColors?.map((c) => c.name) || ['Black'],
        image: p.thumbnail || p.images[0]?.url,
        stock: p.totalStock,
        status: p.status,
      }))
    );

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ROCK'S — Heavyweight Urban Streetwear Bangladesh (Complete Offline Archive)</title>
  <meta name="description" content="Official offline archive of ROCK'S Bangladesh streetwear products and collections.">
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background-color: #F8FAFC;
      color: #172033;
      line-height: 1.5;
    }
    .top-bar {
      background-color: #0F172A;
      color: #E2E8F0;
      padding: 8px 16px;
      font-size: 12px;
      font-weight: 600;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
    }
    .top-bar .highlight { color: #FF8A32; font-weight: 800; }
    header {
      background: #FFFFFF;
      border-bottom: 1px solid #E2E8F0;
      padding: 16px 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      position: sticky;
      top: 0;
      z-index: 100;
      box-shadow: 0 1px 3px rgba(0,0,0,0.05);
    }
    .logo {
      font-size: 24px;
      font-weight: 900;
      letter-spacing: -0.05em;
      text-transform: uppercase;
      color: #172033;
      text-decoration: none;
    }
    .logo span { color: #FF8A32; }
    .hero {
      background: linear-gradient(135deg, #172033 0%, #0F172A 100%);
      color: #FFFFFF;
      padding: 60px 24px;
      text-align: center;
      position: relative;
      border-bottom: 3px solid #FF8A32;
    }
    .hero h1 {
      font-size: 36px;
      font-weight: 900;
      letter-spacing: -0.03em;
      text-transform: uppercase;
      margin-bottom: 12px;
    }
    .hero p {
      font-size: 15px;
      color: #94A3B8;
      max-width: 600px;
      margin: 0 auto 20px;
    }
    .hero .badge {
      display: inline-block;
      background: rgba(255, 138, 50, 0.2);
      border: 1px solid #FF8A32;
      color: #FF8A32;
      padding: 4px 14px;
      border-radius: 9999px;
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .container {
      max-width: 1280px;
      margin: 0 auto;
      padding: 32px 20px;
    }
    .controls {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 16px;
      margin-bottom: 24px;
      background: #FFFFFF;
      padding: 16px 20px;
      border-radius: 16px;
      border: 1px solid #E2E8F0;
    }
    .search-input {
      padding: 10px 16px;
      border: 1px solid #CBD5E1;
      border-radius: 10px;
      font-size: 13px;
      width: 100%;
      max-width: 320px;
      outline: none;
    }
    .search-input:focus {
      border-color: #FF8A32;
      box-shadow: 0 0 0 3px rgba(255, 138, 50, 0.15);
    }
    .category-pills {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .pill {
      padding: 6px 14px;
      border-radius: 9999px;
      font-size: 12px;
      font-weight: 700;
      border: 1px solid #E2E8F0;
      background: #F8FAFC;
      color: #475569;
      cursor: pointer;
      transition: all 0.15s;
    }
    .pill.active, .pill:hover {
      background: #172033;
      color: #FFFFFF;
      border-color: #172033;
    }
    .product-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: 24px;
    }
    .product-card {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 18px;
      overflow: hidden;
      display: flex;
      flex-col;
      transition: transform 0.2s, box-shadow 0.2s;
    }
    .product-card:hover {
      transform: translateY(-4px);
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.08);
    }
    .img-wrap {
      width: 100%;
      height: 320px;
      background: #F1F5F9;
      position: relative;
      overflow: hidden;
    }
    .img-wrap img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .badge-discount {
      position: absolute;
      top: 12px;
      left: 12px;
      background: #FF8A32;
      color: white;
      font-size: 10px;
      font-weight: 900;
      padding: 3px 8px;
      border-radius: 6px;
      text-transform: uppercase;
    }
    .card-body {
      padding: 16px;
      display: flex;
      flex-direction: column;
      flex: 1;
    }
    .card-category {
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      color: #38BDF8;
      letter-spacing: 0.05em;
      margin-bottom: 4px;
    }
    .card-title {
      font-size: 14px;
      font-weight: 800;
      color: #172033;
      margin-bottom: 8px;
      line-height: 1.3;
    }
    .card-price-row {
      display: flex;
      align-items: baseline;
      gap: 8px;
      margin-bottom: 10px;
    }
    .current-price {
      font-size: 18px;
      font-weight: 900;
      color: #172033;
    }
    .original-price {
      font-size: 12px;
      text-decoration: line-through;
      color: #94A3B8;
    }
    .sizes-row {
      display: flex;
      gap: 4px;
      margin-bottom: 12px;
      flex-wrap: wrap;
    }
    .size-tag {
      font-size: 10px;
      font-weight: 700;
      background: #F1F5F9;
      padding: 2px 6px;
      border-radius: 4px;
      color: #475569;
    }
    .order-btn {
      margin-top: auto;
      display: block;
      width: 100%;
      text-align: center;
      background: #172033;
      color: #FFFFFF;
      font-size: 12px;
      font-weight: 800;
      text-transform: uppercase;
      padding: 10px 16px;
      border-radius: 10px;
      text-decoration: none;
      transition: background 0.15s;
    }
    .order-btn:hover {
      background: #FF8A32;
    }
    footer {
      background: #0F172A;
      color: #94A3B8;
      padding: 40px 24px;
      text-align: center;
      font-size: 12px;
      margin-top: 60px;
      border-top: 1px solid #1E293B;
    }
    footer a { color: #FF8A32; text-decoration: none; }
  </style>
</head>
<body>
  <!-- Top Announcement Bar -->
  <div class="top-bar">
    <div>
      <span>🇧🇩 HOTLINE: <strong class="highlight">${settings.hotline || '01800-76257'}</strong></span>
      <span style="margin: 0 8px;">•</span>
      <span>${settings.announcementTickerEn}</span>
    </div>
    <div>
      <span>Generated: <strong>${timestamp}</strong></span>
    </div>
  </div>

  <!-- Storefront Header -->
  <header>
    <a href="#" class="logo">ROCK'S<span>.</span>BD</a>
    <div style="font-size: 12px; font-weight: 700; color: #64748B;">
      Urban Streetwear Dhaka • Cash on Delivery Bangladesh
    </div>
  </header>

  <!-- Hero Banner -->
  <div class="hero">
    <div class="badge">Offline HTML Archive</div>
    <h1>ROCK'S Heavyweight Streetwear</h1>
    <p>Premium 240+ GSM Combed Cotton, Drop Shoulder silhouettes, and Oversized Anime Graphics. Verified product snapshot.</p>
  </div>

  <!-- Main Storefront Catalog -->
  <div class="container">
    <div class="controls">
      <input type="text" id="searchInput" class="search-input" placeholder="Search ${products.length} products by name or SKU...">
      <div class="category-pills" id="categoryPills">
        <button class="pill active" onclick="filterByCategory('all')">All Products (${products.length})</button>
        ${categories
          .map(
            (c) =>
              `<button class="pill" onclick="filterByCategory('${c.name.replace(/'/g, "\\'")}')">${c.name}</button>`
          )
          .join('')}
      </div>
    </div>

    <!-- Product Grid -->
    <div class="product-grid" id="productGrid">
      ${products
        .map((p) => {
          const price = typeof p.basePrice === 'number' ? p.basePrice : Number((p as any).price) || 1250;
          const comparePrice = typeof p.compareAtPrice === 'number' ? p.compareAtPrice : (p as any).compareAtPrice ? Number((p as any).compareAtPrice) : null;
          const discount =
            comparePrice && comparePrice > price
              ? Math.round(((comparePrice - price) / comparePrice) * 100)
              : null;
          const img = p.thumbnail || (p.images && p.images[0]?.url) || 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800';

          return `
      <div class="product-card" data-category="${p.categoryName || ''}" data-name="${(p.name || '').toLowerCase()}" data-sku="${(p.sku || '').toLowerCase()}">
        <div class="img-wrap">
          <img src="${img}" alt="${p.name}" loading="lazy" onerror="this.src='https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800'">
          ${discount ? `<div class="badge-discount">${discount}% OFF</div>` : ''}
        </div>
        <div class="card-body">
          <div class="card-category">${p.categoryName || 'Streetwear'}</div>
          <h2 class="card-title">${p.name}</h2>
          <div class="card-price-row">
            <span class="current-price">৳${price.toLocaleString('en-BD')}</span>
            ${comparePrice ? `<span class="original-price">৳${comparePrice.toLocaleString('en-BD')}</span>` : ''}
          </div>
          <div class="sizes-row">
            ${(p.availableSizes || ['S', 'M', 'L', 'XL'])
              .map((sz) => `<span class="size-tag">${sz}</span>`)
              .join('')}
          </div>
          <a href="https://wa.me/880180076257?text=Hello+ROCKS,+I+want+to+order:+${encodeURIComponent(p.name)}+[SKU:+${p.sku}]" target="_blank" class="order-btn">
            Order via WhatsApp / Hotline
          </a>
        </div>
      </div>`;
        })
        .join('')}
    </div>
  </div>

  <!-- Footer -->
  <footer>
    <p><strong>ROCK'S BANGLADESH</strong> — Banani 11, Dhaka-1213</p>
    <p style="margin-top: 6px;">Hotline: ${settings.hotline || '01800-76257'} | Email: ${settings.supportEmail}</p>
    <p style="margin-top: 10px; font-size: 11px; color: #64748B;">
      Complete Offline Standalone HTML Document. All product records and assets archived.
    </p>
  </footer>

  <!-- Embedded Catalog JSON Data -->
  <script id="rocks-catalog-data" type="application/json">
    ${productsJson}
  </script>

  <!-- Interactive Search & Filter Client Script -->
  <script>
    let activeCategory = 'all';

    function filterByCategory(cat) {
      activeCategory = cat;
      const pills = document.querySelectorAll('.pill');
      pills.forEach(p => {
        if (p.textContent.includes(cat) || (cat === 'all' && p.textContent.includes('All'))) {
          p.classList.add('active');
        } else {
          p.classList.remove('active');
        }
      });
      applyFilters();
    }

    function applyFilters() {
      const q = document.getElementById('searchInput').value.toLowerCase().trim();
      const cards = document.querySelectorAll('.product-card');

      cards.forEach(card => {
        const name = card.getAttribute('data-name');
        const sku = card.getAttribute('data-sku');
        const cat = card.getAttribute('data-category');

        const matchesQuery = !q || name.includes(q) || sku.includes(q);
        const matchesCategory = activeCategory === 'all' || cat === activeCategory;

        if (matchesQuery && matchesCategory) {
          card.style.display = 'flex';
        } else {
          card.style.display = 'none';
        }
      });
    }

    document.getElementById('searchInput').addEventListener('input', applyFilters);
  </script>
</body>
</html>`;
  }

  /**
   * Generates a clean printable Products Catalog HTML
   */
  static generateProductsCatalogHtml(): string {
    const { products } = db.getProducts({ limit: 1000 });
    const timestamp = new Date().toLocaleString('en-BD');

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>ROCK'S — Products Master Inventory</title>
  <style>
    body { font-family: monospace, sans-serif; padding: 24px; color: #111; font-size: 12px; }
    h1 { font-size: 20px; margin-bottom: 4px; }
    table { width: 100%; border-collapse: collapse; margin-top: 16px; }
    th, td { border: 1px solid #ccc; padding: 8px; text-align: left; }
    th { background: #f0f0f0; }
    .badge { font-weight: bold; color: #d97706; }
    @media print { button { display: none; } }
  </style>
</head>
<body>
  <h1>ROCK'S — Products Master Inventory Catalog</h1>
  <p>Export Date: ${timestamp} | Total Products: ${products.length}</p>
  <button onclick="window.print()" style="margin: 10px 0; padding: 6px 14px; font-weight: bold; cursor: pointer;">Print / Save as PDF</button>
  <table>
    <thead>
      <tr>
        <th>SKU</th>
        <th>Product Name</th>
        <th>Category</th>
        <th>Retail Price (BDT)</th>
        <th>Cost (BDT)</th>
        <th>Sizes</th>
        <th>Total Stock</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>
      ${products
        .map(
          (p) => `
      <tr>
        <td><strong>${p.sku}</strong></td>
        <td>${p.name}</td>
        <td>${p.categoryName}</td>
        <td>৳${typeof p.basePrice === 'number' ? p.basePrice : (p as any).price || 1250}</td>
        <td>৳${p.costPrice || '-'}</td>
        <td>${(p.availableSizes || []).join(', ')}</td>
        <td>${p.totalStock} units</td>
        <td>${p.status.toUpperCase()}</td>
      </tr>`
        )
        .join('')}
    </tbody>
  </table>
</body>
</html>`;
  }

  /**
   * Generates a printable Orders Ledger HTML
   */
  static generateOrdersReportHtml(): string {
    const { orders } = db.getOrders({ limit: 2000 });
    const timestamp = new Date().toLocaleString('en-BD');

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>ROCK'S — Customer Orders Ledger</title>
  <style>
    body { font-family: -apple-system, sans-serif; padding: 24px; color: #1e293b; font-size: 11px; }
    h1 { font-size: 18px; color: #0f172a; margin-bottom: 4px; }
    table { width: 100%; border-collapse: collapse; margin-top: 16px; }
    th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
    th { background: #1e293b; color: #fff; font-size: 10px; text-transform: uppercase; }
    @media print { button { display: none; } }
  </style>
</head>
<body>
  <h1>ROCK'S — Customer Orders Master Ledger</h1>
  <p>Exported: ${timestamp} | Total Orders: ${orders.length}</p>
  <button onclick="window.print()" style="margin: 10px 0; padding: 6px 14px; font-weight: bold; cursor: pointer;">Print / Save as PDF</button>
  <table>
    <thead>
      <tr>
        <th>Order #</th>
        <th>Date</th>
        <th>Customer</th>
        <th>Phone</th>
        <th>Address</th>
        <th>District</th>
        <th>Items</th>
        <th>Total Amount</th>
        <th>Payment</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>
      ${orders
        .map(
          (o) => `
      <tr>
        <td><strong>${o.orderNumber}</strong></td>
        <td>${new Date(o.createdAt).toLocaleDateString('en-BD')}</td>
        <td>${o.customerName}</td>
        <td>${o.customerPhone}</td>
        <td>${o.shippingAddress}</td>
        <td>${o.district}</td>
        <td>${o.items.map((i) => `${i.productName} (${i.size}) x${i.quantity}`).join('; ')}</td>
        <td>৳${o.totalAmount}</td>
        <td>${o.paymentMethod.toUpperCase()} (${o.paymentStatus})</td>
        <td>${o.orderStatus.toUpperCase()}</td>
      </tr>`
        )
        .join('')}
    </tbody>
  </table>
</body>
</html>`;
  }
}
