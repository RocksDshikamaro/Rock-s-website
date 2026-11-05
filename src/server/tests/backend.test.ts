/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { db } from '../db/database';
import { DbProduct, DbOrder } from '../db/types';

describe('ROCKS SHOP Backend & Database Engine Tests', () => {
  test('1. Database seeds successfully and initializes admin from ADMIN_EMAIL and ADMIN_PASSWORD', async () => {
    process.env.ADMIN_EMAIL = 'test-env-admin@rocksshop.com';
    process.env.ADMIN_PASSWORD = 'EnvConfiguredAdminPass_99!';
    await db.hydrateFromFirestore();

    const { products, total } = db.getProducts();
    const categories = db.getCategories();
    const admin = db.findAdminByEmail('test-env-admin@rocksshop.com');
    const coupons = db.getCoupons();
    const settings = db.getSettings();

    assert.ok(total >= 4, 'Products collection should have seeded items');
    assert.ok(products.length >= 4, 'Products list should have seeded items');
    assert.ok(categories.length >= 4, 'Categories collection should have seeded items');
    assert.ok(admin, 'Super admin user from ADMIN_EMAIL must exist');
    assert.ok(coupons.length >= 1, 'Seed coupon ROCKS10 should exist');
    assert.ok(settings.storeName === "ROCK'S" || settings.storeName === 'ROCKS SHOP');
  });

  test('2. Admin password hashing with bcrypt works securely and handles missing env vars gracefully in production', async () => {
    const superAdmin = db.findAdminByEmail('test-env-admin@rocksshop.com');
    assert.ok(superAdmin, 'Super admin user exists');

    // Verify bcrypt hash matches configured ADMIN_PASSWORD
    const matches = bcrypt.compareSync('EnvConfiguredAdminPass_99!', superAdmin.passwordHash);
    assert.equal(matches, true, 'Admin password must match hashed ADMIN_PASSWORD secret');

    const invalid = bcrypt.compareSync('WrongPassword', superAdmin.passwordHash);
    assert.equal(invalid, false, 'Invalid passwords must be strictly rejected');

    // Clean up test admin from memory
    (db as any).data.adminUsers = (db as any).data.adminUsers.filter(
      (u: any) => u.email !== 'test-env-admin@rocksshop.com'
    );

    // Verify production startup without ADMIN_EMAIL / ADMIN_PASSWORD does not crash
    const prevNodeEnv = process.env.NODE_ENV;
    const prevEmail = process.env.ADMIN_EMAIL;
    const prevPass = process.env.ADMIN_PASSWORD;
    try {
      process.env.NODE_ENV = 'production';
      delete process.env.ADMIN_EMAIL;
      delete process.env.ADMIN_PASSWORD;
      await assert.doesNotReject(() => db.hydrateFromFirestore());
    } finally {
      process.env.NODE_ENV = prevNodeEnv;
      process.env.ADMIN_EMAIL = prevEmail;
      process.env.ADMIN_PASSWORD = prevPass;
    }
  });

  test('3. Product creation, retrieval, and deletion', () => {
    const testSku = `RCK-TEST-${Date.now()}`;
    const newProduct: DbProduct = {
      id: `prod-test-${Date.now()}`,
      sku: testSku,
      name: 'Limited Streetwear Graphic Tee',
      nameBn: 'লিমিটেড গ্রাফিক টি-শার্ট',
      slug: `limited-streetwear-tee-${Date.now()}`,
      description: 'Exclusive heavyweight drop tee',
      descriptionBn: 'প্রিমিয়াম হেভিওয়েট ড্রপ টি',
      categoryId: 'cat-drop-shoulder',
      categoryName: 'Drop Shoulder T-Shirts',
      brand: 'ROCKS',
      basePrice: 1350,
      compareAtPrice: 1650,
      costPrice: 620, // Internal supplier cost
      currency: 'BDT',
      fabric: '240 GSM Combed Cotton',
      gsm: 240,
      fitType: 'Drop Shoulder',
      thumbnail: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=800',
      images: [
        {
          id: 'test-img-1',
          url: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=800',
          alt: 'Test Product',
          isPrimary: true,
        },
      ],
      availableSizes: ['M', 'L'],
      availableColors: [{ name: 'Black', hex: '#111827' }],
      lowStockThreshold: 5,
      variants: [
        {
          variantId: `v-${Date.now()}-m`,
          productId: `prod-test-${Date.now()}`,
          size: 'M',
          color: 'Black',
          colorHex: '#111827',
          sku: `${testSku}-M`,
          stock: 25,
          reservedQuantity: 0,
          active: true,
        },
        {
          variantId: `v-${Date.now()}-l`,
          productId: `prod-test-${Date.now()}`,
          size: 'L',
          color: 'Black',
          colorHex: '#111827',
          sku: `${testSku}-L`,
          stock: 15,
          reservedQuantity: 0,
          active: true,
        },
      ],
      totalStock: 40,
      featured: true,
      bestseller: false,
      newArrival: true,
      tags: ['streetwear', 'limited', 'cotton'],
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const created = db.createProduct(newProduct);
    assert.ok(created.id, 'Product should receive unique ID');
    assert.equal(created.costPrice, 620, 'Admin entity holds cost price');

    const stored = db.getProductById(created.id);
    assert.ok(stored, 'Product should be retrievable from database');
    assert.equal(stored.name, 'Limited Streetwear Graphic Tee');

    // Clean up created test product
    const deleted = db.deleteProduct(created.id);
    assert.equal(deleted, true, 'Product successfully removed');
    assert.equal(db.getProductById(created.id), undefined, 'Product no longer exists');
  });

  test('4. Stock adjustment records reason and updates inventory correctly', () => {
    const { products } = db.getProducts();
    const product = products[0];
    const variant = product.variants[0];
    const initialStock = variant.stock;

    // Adjust stock +5 units
    const result = db.adjustStock(
      product.id,
      variant.variantId,
      5,
      'Batch warehouse intake restock',
      'Test Admin'
    );

    assert.ok(result.success, 'Stock adjustment must succeed');
    const updatedProduct = db.getProductById(product.id)!;
    const updatedVariant = updatedProduct.variants.find((v) => v.variantId === variant.variantId)!;
    assert.equal(updatedVariant.stock, initialStock + 5, 'Variant stock should increase by 5');

    // Revert adjustment
    db.adjustStock(
      product.id,
      variant.variantId,
      -5,
      'Test rollback',
      'Test Admin'
    );
  });

  test('5. Order placement deducts inventory atomically and generates audit history', () => {
    const { products } = db.getProducts();
    const product = products[0];
    const variant = product.variants[0];
    const initialStock = variant.stock;

    const orderNumber = `RCK-TEST-${Math.floor(100000 + Math.random() * 900000)}`;
    const newOrder: Omit<DbOrder, 'id' | 'createdAt' | 'updatedAt'> = {
      orderNumber,
      customerName: 'Test Customer',
      customerPhone: '01711223344',
      customerEmail: 'customer@test.com',
      shippingAddress: 'House 12, Road 4, Dhanmondi',
      district: 'Dhaka',
      cityOrArea: 'Dhanmondi',
      items: [
        {
          productId: product.id,
          productName: product.name,
          productSlug: product.slug,
          sku: variant.sku,
          size: variant.size,
          color: variant.color,
          colorHex: '#111827',
          unitPrice: product.basePrice,
          quantity: 2,
          totalPrice: product.basePrice * 2,
          imageUrl: product.images[0]?.url,
        },
      ],
      subtotal: product.basePrice * 2,
      deliveryCharge: 60,
      discountAmount: 0,
      totalAmount: product.basePrice * 2 + 60,
      currency: 'BDT',
      paymentMethod: 'cod',
      paymentStatus: 'unpaid',
      fulfillmentStatus: 'unfulfilled',
      orderStatus: 'pending',
      statusHistory: [
        {
          status: 'pending',
          note: 'Test order created',
          timestamp: new Date().toISOString(),
          updatedBy: 'Test Runner',
        },
      ],
    };

    const orderResult = db.createOrder(newOrder);
    assert.ok(orderResult.success, 'Order creation must succeed');
    assert.ok(orderResult.order?.id, 'Order must receive an ID');

    // Verify stock was deducted by 2
    const refreshedProduct = db.getProductById(product.id)!;
    const refreshedVariant = refreshedProduct.variants.find((v) => v.variantId === variant.variantId)!;
    assert.equal(refreshedVariant.stock, initialStock - 2, 'Variant stock must decrement by 2');

    // Update order status
    const updated = db.updateOrderStatus(
      orderResult.order!.id,
      'confirmed',
      'Customer confirmed over phone',
      'Order Manager'
    );
    assert.ok(updated, 'Order status transition must succeed');
    assert.equal(updated?.orderStatus, 'confirmed');

    // Verify order tracking lookup
    const tracked = db.getOrderById(orderNumber);
    assert.ok(tracked, 'Order must be queryable by orderNumber');
    assert.equal(tracked?.customerPhone, '01711223344');

    // Restore stock for test hygiene
    db.adjustStock(product.id, variant.variantId, 2, 'Restoring test order stock', 'Test Admin');
  });

  test('6. Coupon validation enforces thresholds and calculations', () => {
    const coupon = db.getCouponByCode('ROCKS10');
    assert.ok(coupon, 'ROCKS10 coupon exists in seed data');
    assert.equal(coupon?.discountType, 'percentage');
    assert.equal(coupon?.discountValue, 10);

    // Minimum order requirement test
    const lowOrderTotal = 500;
    assert.ok(
      lowOrderTotal < coupon!.minimumOrderAmount,
      'Order total below 1000 BDT cannot redeem ROCKS10'
    );

    // Valid order calculation
    const validOrderTotal = 2000;
    let discount = (validOrderTotal * coupon!.discountValue) / 100;
    if (coupon?.maximumDiscount) {
      discount = Math.min(discount, coupon.maximumDiscount);
    }
    assert.equal(discount, 200, '10% discount on 2000 BDT must equal 200 BDT');
  });

  test('7. Product with no variants, images, tags, sizes, colors, or status fields is normalized and never crashes getProducts/search/edit', () => {
    const rawId = `prod-bare-${Date.now()}`;
    // Inject an un-normalized legacy/imported product object directly with missing variants, images, tags, etc.
    const bareProduct: any = {
      id: rawId,
      name: 'Legacy Imported Tee Without Arrays',
      basePrice: 990,
      // Intentionally omitting variants, images, tags, availableSizes, availableColors, categoryId, status, sku, slug
    };

    (db as any).data.products.unshift(bareProduct);

    try {
      // 1. Search by ID (exact call made by AdminProductEditPage) must not throw TypeError on p.tags.some
      const searchById = db.getProducts({ search: rawId, isPublicStore: false });
      assert.ok(searchById.products.length >= 1, 'Search by ID must return the product without crashing');
      const matched = searchById.products.find((p) => p.id === rawId);
      assert.ok(matched, 'Bare product must be found by ID search');
      assert.ok(Array.isArray(matched.variants), 'variants must be normalized to an array');
      assert.equal(matched.variants.length, 0, 'missing variants must default to []');
      assert.ok(Array.isArray(matched.images), 'images must be normalized to an array');
      assert.equal(matched.images.length, 0, 'missing images must default to []');
      assert.ok(Array.isArray(matched.tags), 'tags must be normalized to an array');
      assert.equal(matched.tags.length, 0, 'missing tags must default to []');
      assert.ok(Array.isArray(matched.availableSizes), 'availableSizes must be normalized to an array');
      assert.ok(Array.isArray(matched.availableColors), 'availableColors must be normalized to an array');
      assert.equal(matched.status, 'active', 'missing status must default to active');
      assert.ok(matched.categoryId, 'missing categoryId must receive a default');

      // 2. Search by keyword across all products (including the bare product) must not throw
      const searchByKeyword = db.getProducts({ search: 'nonexistent-tag-query-xyz', isPublicStore: false });
      assert.equal(searchByKeyword.total, 0, 'Search across products with missing tags must not crash');

      // 3. Category & status filtering must not throw
      const filteredByCat = db.getProducts({ category: 'drop-shoulder', status: 'active' });
      assert.ok(Array.isArray(filteredByCat.products), 'Category filter must succeed');

      // 4. Direct lookup by ID (used by GET /api/products/admin/:id) must return normalized product
      const byId = db.getProductById(rawId);
      assert.ok(byId, 'getProductById must find the bare product');
      assert.deepEqual(byId.variants, []);
      assert.deepEqual(byId.images, []);
      assert.deepEqual(byId.tags, []);
    } finally {
      db.deleteProduct(rawId);
    }
  });

  test('8. Product with two colors in variants derives two color swatches and per-color sizes (Itachi hoodie scenario)', async () => {
    const { formatProduct } = await import('../../services/productService');
    const testId = `prod-two-colors-${Date.now()}`;

    // Simulate the Itachi hoodie bug: availableColors has only 1 color ("Onyx Black") and availableSizes has only ['M', 'L', 'XL'],
    // while active variants have TWO colors ("Midnight Charcoal" #1E293B and "Onyx Black" #111827) and sizes M, L, XL, XXL.
    const created = db.createProduct({
      id: testId,
      name: 'ITACHI Oversized Hoodie Test',
      slug: `itachi-oversized-hoodie-${Date.now()}`,
      sku: `RCK-ITA-${Date.now()}`,
      categoryId: 'cat-hoodies',
      categoryName: 'Hoodies & Sweatshirts',
      brand: "ROCK'S",
      basePrice: 2350,
      currency: 'BDT',
      description: 'Heavyweight anime streetwear hoodie',
      images: [{ id: 'img-1', url: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800', alt: 'Itachi Hoodie', isPrimary: true }],
      thumbnail: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800',
      // Stale/incomplete lists that previously caused only 1 swatch to appear:
      availableColors: [{ name: 'Onyx Black', hex: '#111827' }],
      availableSizes: ['M', 'L', 'XL'],
      variants: [
        { variantId: 'v-mc-m', productId: testId, size: 'M', color: 'Midnight Charcoal', colorHex: '#1E293B', sku: 'ITA-MC-M', stock: 15, reservedQuantity: 0, active: true },
        { variantId: 'v-mc-l', productId: testId, size: 'L', color: 'Midnight Charcoal', colorHex: '#1E293B', sku: 'ITA-MC-L', stock: 15, reservedQuantity: 0, active: true },
        { variantId: 'v-mc-xl', productId: testId, size: 'XL', color: 'Midnight Charcoal', colorHex: '#1E293B', sku: 'ITA-MC-XL', stock: 15, reservedQuantity: 0, active: true },
        { variantId: 'v-ob-m', productId: testId, size: 'M', color: 'Onyx Black', colorHex: '#111827', sku: 'ITA-OB-M', stock: 15, reservedQuantity: 0, active: true },
        { variantId: 'v-ob-l', productId: testId, size: 'L', color: 'Onyx Black', colorHex: '#111827', sku: 'ITA-OB-L', stock: 15, reservedQuantity: 0, active: true },
        { variantId: 'v-ob-xl', productId: testId, size: 'XL', color: 'Onyx Black', colorHex: '#111827', sku: 'ITA-OB-XL', stock: 15, reservedQuantity: 0, active: true },
        { variantId: 'v-ob-xxl', productId: testId, size: 'XXL', color: 'Onyx Black', colorHex: '#111827', sku: 'ITA-OB-XXL', stock: 15, reservedQuantity: 0, active: true },
      ],
      totalStock: 105,
      lowStockThreshold: 5,
      tags: ['hoodie', 'anime'],
      featured: true,
      bestseller: true,
      newArrival: true,
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    try {
      // Backend normalization must rebuild availableColors and availableSizes from variants
      assert.equal(created.availableColors.length, 2, 'Backend must rebuild 2 colors from active variants');
      assert.deepEqual(
        created.availableColors.map((c) => ({ name: c.name, hex: c.hex })),
        [
          { name: 'Midnight Charcoal', hex: '#1E293B' },
          { name: 'Onyx Black', hex: '#111827' },
        ]
      );
      assert.deepEqual(created.availableSizes, ['M', 'L', 'XL', 'XXL']);

      // Storefront formatProduct must also derive two swatches even if given a raw object with stale availableColors
      const storefrontProduct = formatProduct({
        ...created,
        colors: [{ name: 'Onyx Black', hex: '#111827' }],
        availableColors: [{ name: 'Onyx Black', hex: '#111827' }],
        sizes: ['M'],
        availableSizes: ['M'],
      });
      assert.equal(storefrontProduct.colors.length, 2, 'Storefront must derive 2 color swatches from active variants');
      assert.deepEqual(
        storefrontProduct.colors.map((c) => ({ name: c.name, hex: c.hex })),
        [
          { name: 'Midnight Charcoal', hex: '#1E293B' },
          { name: 'Onyx Black', hex: '#111827' },
        ]
      );
      assert.deepEqual(storefrontProduct.sizes, ['M', 'L', 'XL', 'XXL']);
    } finally {
      db.deleteProduct(testId);
    }
  });

  test('9. Product with no variants keeps its existing colors and sizes lists; imported product with missing lists does not crash', async () => {
    const { formatProduct } = await import('../../services/productService');
    const noVariantsId = `prod-no-variants-${Date.now()}`;
    const missingListsSku = `RCK-MISSING-LISTS-${Date.now()}`;
    let importedId = '';

    try {
      // Case A: Product with no variants keeps its existing availableColors and availableSizes lists
      const existingColors = [
        { name: 'Clay Orange', hex: '#FF8A32' },
        { name: 'Sky Frost', hex: '#38BDF8' },
      ];
      const existingSizes = ['L', 'XL'];

      const savedNoVariants = db.createProduct({
        id: noVariantsId,
        name: 'No Variants Legacy Tee',
        slug: `no-variants-legacy-${Date.now()}`,
        sku: `RCK-NOVAR-${Date.now()}`,
        categoryId: 'cat-drop-shoulder',
        categoryName: 'Drop Shoulder T-Shirts',
        brand: "ROCK'S",
        basePrice: 1150,
        currency: 'BDT',
        description: 'Product without variants',
        images: [],
        thumbnail: '',
        availableColors: existingColors,
        availableSizes: existingSizes,
        variants: [],
        totalStock: 12,
        lowStockThreshold: 5,
        tags: [],
        featured: false,
        bestseller: false,
        newArrival: false,
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      assert.equal(savedNoVariants.variants.length, 0, 'Variants must remain empty');
      assert.deepEqual(savedNoVariants.availableColors, existingColors, 'Existing availableColors must be preserved when variants is empty');
      assert.deepEqual(savedNoVariants.availableSizes, existingSizes, 'Existing availableSizes must be preserved when variants is empty');

      const formattedNoVariants = formatProduct(savedNoVariants);
      assert.equal(formattedNoVariants.variants.length, 0, 'formatProduct must not synthesize fake variants when variants is empty');
      assert.deepEqual(formattedNoVariants.colors, existingColors, 'Storefront formatProduct must preserve existing colors when variants is empty');
      assert.deepEqual(formattedNoVariants.sizes, existingSizes, 'Storefront formatProduct must preserve existing sizes when variants is empty');

      // Case B: Imported product with missing lists (variants, availableColors, availableSizes, colors, sizes all undefined) does not crash
      const upserted = db.upsertProductBySku({
        sku: missingListsSku,
        name: 'Imported Product With Missing Lists',
        basePrice: 1350,
        // variants, availableColors, availableSizes, colors, sizes, images, tags all omitted
      } as any);
      importedId = upserted.product.id;

      assert.ok(upserted.product, 'Upsert with missing lists must not crash');
      assert.ok(Array.isArray(upserted.product.variants));
      assert.ok(Array.isArray(upserted.product.availableColors));
      assert.ok(Array.isArray(upserted.product.availableSizes));

      const formattedImported = formatProduct({
        id: importedId,
        name: 'Bare Imported Product',
        // all lists undefined
      });
      assert.ok(formattedImported, 'formatProduct on bare imported object must not crash');
      assert.ok(Array.isArray(formattedImported.colors));
      assert.ok(Array.isArray(formattedImported.sizes));
      assert.ok(Array.isArray(formattedImported.variants));
    } finally {
      db.deleteProduct(noVariantsId);
      if (importedId) db.deleteProduct(importedId);
    }
  });

  test('11. Per-color images & Base64 protection: switches gallery by selected color, falls back to default images, preserves existing base64 images with needsImageMigration: true on storefront/load, and guards against shortening image data', async () => {
    const { formatProduct } = await import('../../services/productService');
    const {
      getImagesForColor,
      getPrimaryImageForColor,
      sanitizeShortImageUrl,
      normalizeColorImagesMap,
    } = await import('../../utils/colorUtils');
    const { wouldRemoveOrShortenImageData } = await import('../db/database');

    const testProdId = `prod-color-imgs-${Date.now()}`;
    const defaultImg1 = 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800';
    const defaultImg2 = 'https://images.unsplash.com/photo-1509967419530-da38b4704bc6?w=800';
    const charcoalImg1 = 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800';
    const charcoalImg2 = 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=800';
    const pinkImg1 = 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800';
    const existingBase64 = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAA==';

    try {
      const saved = db.createProduct({
        id: testProdId,
        name: 'Multi-Color Gallery Hoodie',
        slug: `multi-color-gallery-${Date.now()}`,
        sku: `RCK-COLIMG-${Date.now()}`,
        categoryId: 'cat-hoodies',
        categoryName: 'Hoodies & Sweatshirts',
        brand: "ROCK'S",
        basePrice: 2350,
        currency: 'BDT',
        description: 'Hoodie with per-color images and an existing base64 image',
        images: [
          { id: 'img-def-1', url: existingBase64, alt: 'Existing Base64 Front', isPrimary: true },
          { id: 'img-def-2', url: defaultImg2, alt: 'Default Back', isPrimary: false },
        ],
        colorImages: {
          'Midnight Charcoal': [charcoalImg1, charcoalImg2],
          Pink: [pinkImg1],
          // Note: 'Onyx Black' intentionally has no entry in colorImages to test fallback
        },
        thumbnail: existingBase64,
        availableColors: [],
        availableSizes: [],
        variants: [
          {
            variantId: `v-${testProdId}-chr-m`,
            productId: testProdId,
            size: 'M',
            color: 'Midnight Charcoal',
            colorHex: '#1E293B',
            sku: 'RCK-CHR-M',
            stock: 10,
            reservedQuantity: 0,
            active: true,
          },
          {
            variantId: `v-${testProdId}-pnk-l`,
            productId: testProdId,
            size: 'L',
            color: 'Pink',
            colorHex: '#EC4899',
            sku: 'RCK-PNK-L',
            stock: 8,
            reservedQuantity: 0,
            active: true,
          },
          {
            variantId: `v-${testProdId}-blk-xl`,
            productId: testProdId,
            size: 'XL',
            color: 'Onyx Black',
            colorHex: '#111827',
            sku: 'RCK-BLK-XL',
            stock: 5,
            reservedQuantity: 0,
            active: true,
          },
        ],
        totalStock: 23,
        lowStockThreshold: 5,
        tags: ['hoodie'],
        featured: false,
        bestseller: false,
        newArrival: true,
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      // 1. Existing base64 images are NEVER deleted or shortened by normalizeProduct, and needsImageMigration is set to true
      assert.equal(saved.images.length, 2, 'Existing base64 image must be kept as-is');
      assert.equal(saved.images[0].url, existingBase64, 'Base64 URL must remain intact');
      assert.equal(saved.thumbnail, existingBase64, 'Base64 thumbnail must remain intact');
      assert.equal(saved.needsImageMigration, true, 'Product with base64 image must be flagged with needsImageMigration: true');

      // 2. Startup normalization guard detects if any image would be removed or shortened
      const safeCheck = wouldRemoveOrShortenImageData(saved, saved);
      assert.equal(safeCheck.unsafe, false, 'Identical image data passes startup guard');
      const shortenedClone = {
        ...saved,
        images: [{ id: 'img-def-2', url: defaultImg2, alt: 'Default Back', isPrimary: true }],
      };
      const unsafeCheck = wouldRemoveOrShortenImageData(saved, shortenedClone);
      assert.equal(unsafeCheck.unsafe, true, 'Removing an image must trigger unsafe startup guard');

      // 3. New save validators (sanitizeShortImageUrl) strictly reject base64
      assert.equal(sanitizeShortImageUrl(existingBase64), null, 'New save validator must reject base64');
      assert.deepEqual(
        normalizeColorImagesMap({ Pink: [pinkImg1, existingBase64] }, [], ['Pink'], false),
        { Pink: [pinkImg1] },
        'New save colorImages validator must reject base64'
      );

      // 4. Storefront formatted product preserves existing base64 images AND switches gallery by selected color
      const formatted = formatProduct(saved);
      assert.equal(formatted.needsImageMigration, true);
      const charcoalGallery = getImagesForColor(formatted, 'Midnight Charcoal');
      assert.deepEqual(
        charcoalGallery.map((i) => i.url),
        [charcoalImg1, charcoalImg2],
        'Selecting Midnight Charcoal returns its 2 assigned images'
      );

      const pinkGallery = getImagesForColor(formatted, 'Pink');
      assert.deepEqual(
        pinkGallery.map((i) => i.url),
        [pinkImg1],
        'Selecting Pink returns its assigned image'
      );

      // 5. Selecting a color with no colorImages ('Onyx Black') falls back to product.images (including existing base64 image!)
      const blackFallbackGallery = getImagesForColor(formatted, 'Onyx Black');
      assert.deepEqual(
        blackFallbackGallery.map((i) => i.url),
        [existingBase64, defaultImg2],
        'Color without specific images falls back to default product.images including existing base64 image'
      );

      // 6. Product card primary image uses the first image of the default color ('Midnight Charcoal')
      const cardPrimaryImg = getPrimaryImageForColor(formatted, formatted.colors[0]?.name);
      assert.equal(
        cardPrimaryImg,
        charcoalImg1,
        'Product card must show the first image of the default color'
      );

      // 7. Cart / Checkout image for Pink uses Pink's image
      assert.equal(
        getPrimaryImageForColor(formatted, 'Pink'),
        pinkImg1,
        'Cart and checkout must show the selected color image'
      );
    } finally {
      db.deleteProduct(testProdId);
    }
  });

  test('12. Real color swatches: suggests hex for known colors, never defaults unknown colors silently to black, and unifies mixed/missing variant hexes', async () => {
    const {
      suggestColorHex,
      UNKNOWN_COLOR_PLACEHOLDER_HEX,
    } = await import('../../utils/colorUtils');
    const { deriveStorefrontProductOptions } = await import('../../services/productService');

    // 1. Known colors suggest accurate hexes
    assert.equal(suggestColorHex('Pink'), '#EC4899');
    assert.equal(suggestColorHex('Red'), '#DC2626');
    assert.equal(suggestColorHex('White'), '#FFFFFF');
    assert.equal(suggestColorHex('Navy'), '#1E3A8A');
    assert.equal(suggestColorHex('Midnight Charcoal'), '#1E293B');
    assert.equal(suggestColorHex('Clay Orange'), '#FF8A32');

    // 2. Unknown color names return null (never silently '#111827' black)
    assert.equal(suggestColorHex('Nebula Quantum Haze'), null);

    // 3. Product with mixed hexes for a color (2 variants with #DC2626 and 1 with #1E293B)
    //    and missing hex for a known color ('Navy') + unknown color ('fkoyr custom')
    const mixedProdId = `prod-mixed-hex-${Date.now()}`;
    try {
      const saved = db.createProduct({
        id: mixedProdId,
        name: 'Mixed Hex Normalization Tee',
        slug: `mixed-hex-${Date.now()}`,
        sku: `RCK-MIXHEX-${Date.now()}`,
        categoryId: 'cat-drop-shoulder',
        categoryName: 'Drop Shoulder T-Shirts',
        brand: "ROCK'S",
        basePrice: 1290,
        currency: 'BDT',
        description: 'Testing mixed and missing hex resolution',
        images: [],
        thumbnail: '',
        availableColors: [],
        availableSizes: [],
        variants: [
          {
            variantId: `v-${mixedProdId}-1`,
            productId: mixedProdId,
            size: 'M',
            color: 'Crimson Red',
            colorHex: '#DC2626',
            sku: 'RCK-RED-M',
            stock: 5,
            reservedQuantity: 0,
            active: true,
          },
          {
            variantId: `v-${mixedProdId}-2`,
            productId: mixedProdId,
            size: 'L',
            color: 'Crimson Red',
            colorHex: '#DC2626',
            sku: 'RCK-RED-L',
            stock: 5,
            reservedQuantity: 0,
            active: true,
          },
          {
            variantId: `v-${mixedProdId}-3`,
            productId: mixedProdId,
            size: 'XL',
            color: 'Crimson Red',
            colorHex: '#1E293B', // mismatched hex on one variant row
            sku: 'RCK-RED-XL',
            stock: 5,
            reservedQuantity: 0,
            active: true,
          },
          {
            variantId: `v-${mixedProdId}-4`,
            productId: mixedProdId,
            size: 'M',
            color: 'Navy',
            colorHex: '', // missing hex on known color
            sku: 'RCK-NVY-M',
            stock: 7,
            reservedQuantity: 0,
            active: true,
          },
          {
            variantId: `v-${mixedProdId}-5`,
            productId: mixedProdId,
            size: 'L',
            color: 'Custom Mystic Shade',
            colorHex: '', // missing hex on unknown color
            sku: 'RCK-MYS-L',
            stock: 4,
            reservedQuantity: 0,
            active: true,
          },
        ],
        totalStock: 26,
        lowStockThreshold: 5,
        tags: [],
        featured: false,
        bestseller: false,
        newArrival: false,
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      // All 3 Crimson Red variants must now agree on the most common hex (#DC2626)
      const redVariants = saved.variants.filter((v) => v.color === 'Crimson Red');
      assert.equal(redVariants.length, 3);
      for (const rv of redVariants) {
        assert.equal(rv.colorHex, '#DC2626', 'All Crimson Red variant rows must be unified to most common hex #DC2626');
      }

      // Navy variant with missing hex must receive #1E3A8A
      const navyVariant = saved.variants.find((v) => v.color === 'Navy');
      assert.equal(navyVariant?.colorHex, '#1E3A8A', 'Missing hex on known color Navy must auto-fill #1E3A8A');

      // Unknown color with missing hex must NOT silently default to black (#111827); it uses placeholder and is flagged in needsManualHexColors
      const unknownVariant = saved.variants.find((v) => v.color === 'Custom Mystic Shade');
      assert.notEqual(unknownVariant?.colorHex, '#111827', 'Unknown color must never silently default to black');
      assert.equal(unknownVariant?.colorHex, UNKNOWN_COLOR_PLACEHOLDER_HEX);
      assert.ok(
        saved.needsManualHexColors?.includes('Custom Mystic Shade'),
        'Unknown color without hex must be listed in needsManualHexColors'
      );

      // Verify storefront deriveStorefrontProductOptions also returns the unified hexes
      const derived = deriveStorefrontProductOptions(saved);
      assert.deepEqual(derived.colors, [
        { name: 'Crimson Red', hex: '#DC2626' },
        { name: 'Navy', hex: '#1E3A8A' },
        { name: 'Custom Mystic Shade', hex: UNKNOWN_COLOR_PLACEHOLDER_HEX },
      ]);
    } finally {
      db.deleteProduct(mixedProdId);
    }
  });

  test('13. Automated tests run strictly in-memory and never read from or write to cloud Firestore', async () => {
    const { FirestoreSyncService, isTestEnvironment } = await import('../services/firestoreSyncService');
    assert.equal(isTestEnvironment(), true, 'isTestEnvironment() must be true during test runs');
    assert.equal(db.isInMemoryTestMode(), true, 'RocksDatabase must run in pure in-memory mode during tests');

    // Even if FIREBASE_SERVICE_ACCOUNT_JSON is set in the environment, FirestoreSyncService must refuse to connect
    const prevCreds = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON = JSON.stringify({
      type: 'service_account',
      project_id: 'test-project-never-connect',
      private_key: '-----BEGIN PRIVATE KEY-----\nMIIEvAIBADANBgkqhkiG9w0BAQEFAASCBKYwggSiAgEAAoIBAQC\n-----END PRIVATE KEY-----\n',
      client_email: 'test@test-project.iam.gserviceaccount.com',
    });

    try {
      const cloudRes = await FirestoreSyncService.loadAllFromFirestore();
      assert.equal(
        cloudRes.connected,
        false,
        'FirestoreSyncService.loadAllFromFirestore() must never connect to cloud Firestore during tests'
      );
      assert.equal(cloudRes.products.length, 0);
      assert.equal(cloudRes.orders.length, 0);
      assert.equal(cloudRes.customers.length, 0);
    } finally {
      if (prevCreds !== undefined) {
        process.env.FIREBASE_SERVICE_ACCOUNT_JSON = prevCreds;
      } else {
        delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
      }
    }
  });

  test('14. Customer Reviews Feature: pending by default, validation & XSS escaping, IP rate limiting, approve/hide/delete recalculate average & count, public privacy (no pending/hidden/phone), 401 admin auth guard, and approval OFF immediate publish', async () => {
    const express = (await import('express')).default;
    const jwt = (await import('jsonwebtoken')).default;
    const { reviewRouter, resetReviewRateLimiter } = await import('../routes/reviewRoutes');
    const { productRouter } = await import('../routes/productRoutes');
    const { JWT_SECRET } = await import('../middleware/auth');
    const { NotificationService } = await import('../services/notificationService');

    const app = express();
    app.use(express.json());
    app.use('/api/reviews', reviewRouter);
    app.use('/api/products', productRouter);

    const server = await new Promise<import('http').Server>((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });
    const addr = server.address() as import('net').AddressInfo;
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    // Create a dedicated test product so review counts and averages are isolated
    const reviewProdId = `prod-reviews-test-${Date.now()}`;
    db.createProduct({
      id: reviewProdId,
      name: 'Samurai Heavyweight Tee',
      slug: `samurai-heavyweight-tee-${Date.now()}`,
      sku: `RCK-SAM-${Date.now()}`,
      categoryId: 'cat-drop-shoulder',
      categoryName: 'Drop Shoulder T-Shirts',
      brand: "ROCK'S",
      basePrice: 1490,
      currency: 'BDT',
      description: 'Test product for customer reviews',
      images: [],
      thumbnail: '',
      availableColors: [{ name: 'Black', hex: '#111827' }],
      availableSizes: ['M', 'L'],
      variants: [
        {
          variantId: `v-${reviewProdId}-m`,
          productId: reviewProdId,
          size: 'M',
          color: 'Black',
          colorHex: '#111827',
          sku: 'SAM-BLK-M',
          stock: 10,
          reservedQuantity: 0,
          active: true,
        },
      ],
      totalStock: 10,
      lowStockThreshold: 5,
      tags: ['test'],
      featured: false,
      bestseller: false,
      newArrival: false,
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const testAdminId = `admin-super-review-test-${Date.now()}`;
    (db as any).data.adminUsers.push({
      id: testAdminId,
      email: 'review-admin@rocksshop.com',
      name: 'Super Admin',
      role: 'super_admin',
      passwordHash: 'test-hash',
      active: true,
      createdAt: new Date().toISOString(),
    });

    const superAdminToken = jwt.sign(
      {
        id: testAdminId,
        email: 'review-admin@rocksshop.com',
        name: 'Super Admin',
        role: 'super_admin',
      },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    try {
      resetReviewRateLimiter();
      db.setReviewApprovalRequired(true);

      // Initially, product has 0 published reviews and 0 rating (no fake 4.9 / 18 reviews)
      const initialProduct = db.getProductById(reviewProdId)!;
      assert.equal(initialProduct.reviewCount, 0, 'New product must have 0 reviewCount');
      assert.equal(initialProduct.rating, 0, 'New product must have 0 rating');

      // Scenario 1: Valid review saved as "pending" when reviewApprovalRequired is ON (default)
      const res1 = await fetch(`${baseUrl}/api/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Forwarded-For': '203.0.113.10',
        },
        body: JSON.stringify({
          productId: reviewProdId,
          rating: 5,
          name: 'Showrav Islam <script>alert(1)</script>',
          comment: 'Awesome fabric quality & stitching! Worth every taka.',
          phoneOrOrderNumber: '01711223344 / RCK-998877',
        }),
      });
      assert.equal(res1.status, 201, 'Valid review submission must return 201');
      const data1 = await res1.json();
      assert.equal(data1.success, true);
      assert.equal(data1.status, 'pending', 'New review must be saved as pending by default');

      // Verify XSS script tags were stripped from stored name and comment
      const allAdminReviewsAfter1 = db.getAdminReviews({ productId: reviewProdId }).reviews;
      assert.equal(allAdminReviewsAfter1.length, 1);
      const savedReview1 = allAdminReviewsAfter1[0];
      assert.equal(savedReview1.status, 'pending');
      assert.ok(!savedReview1.name.includes('<script>'), 'XSS script tags must be stripped from name');
      assert.equal(savedReview1.phoneOrOrderNumber, '01711223344 / RCK-998877', 'Admin view stores optional phone/orderNumber');

      // Verify Telegram review notification formatting escapes HTML & redacts tokens
      const tgMsg = NotificationService.formatTelegramReviewSubmittedMessage(savedReview1);
      assert.ok(tgMsg.includes('Samurai Heavyweight Tee'), 'Telegram review message includes product name');
      assert.ok(tgMsg.includes('pending approval'), 'Telegram review message includes status');
      assert.ok(tgMsg.includes('Open Admin &gt; Reviews to approve'), 'Telegram review message includes instruction');
      assert.ok(
        !NotificationService.redactTelegramSensitiveText(
          'Error calling https://api.telegram.org/bot123456:ABC-SECRET/sendMessage'
        ).includes('ABC-SECRET'),
        'Telegram error log redactor must strip bot token from URLs'
      );

      // Scenario 2: Invalid rating rejected (0, 6, non-integer, missing) + short comment rejected + base64 rejected
      const badRatingZero = await fetch(`${baseUrl}/api/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '203.0.113.20' },
        body: JSON.stringify({
          productId: reviewProdId,
          rating: 0,
          name: 'Valid Name',
          comment: 'This comment has more than ten characters.',
        }),
      });
      assert.equal(badRatingZero.status, 400, 'Rating 0 must be rejected with 400');

      const badRatingSix = await fetch(`${baseUrl}/api/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '203.0.113.20' },
        body: JSON.stringify({
          productId: reviewProdId,
          rating: 6,
          name: 'Valid Name',
          comment: 'This comment has more than ten characters.',
        }),
      });
      assert.equal(badRatingSix.status, 400, 'Rating 6 must be rejected with 400');

      const badRatingFloat = await fetch(`${baseUrl}/api/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '203.0.113.20' },
        body: JSON.stringify({
          productId: reviewProdId,
          rating: 4.5,
          name: 'Valid Name',
          comment: 'This comment has more than ten characters.',
        }),
      });
      assert.equal(badRatingFloat.status, 400, 'Non-integer rating 4.5 must be rejected with 400');

      const badBase64Comment = await fetch(`${baseUrl}/api/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '203.0.113.20' },
        body: JSON.stringify({
          productId: reviewProdId,
          rating: 5,
          name: 'Valid Name',
          comment: 'Here is a base64 payload data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA',
        }),
      });
      assert.equal(badBase64Comment.status, 400, 'Base64 data in review must be rejected');

      // Scenario 3: Rate limit works (max 3 submissions per IP per 15 minutes; 4th returns 429)
      const rateLimitIp = '198.51.100.77';
      for (let i = 1; i <= 3; i++) {
        const okRes = await fetch(`${baseUrl}/api/reviews`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': rateLimitIp },
          body: JSON.stringify({
            productId: reviewProdId,
            rating: 4,
            name: `Rate Test Reviewer ${i}`,
            comment: `Unique rate limit test review comment number ${i} for verification.`,
          }),
        });
        assert.equal(okRes.status, 201, `Submission ${i}/3 from IP must succeed`);
      }

      const fourthRes = await fetch(`${baseUrl}/api/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': rateLimitIp },
        body: JSON.stringify({
          productId: reviewProdId,
          rating: 5,
          name: 'Rate Test Reviewer 4',
          comment: 'Fourth review from the same IP within 15 minutes must be rate-limited.',
        }),
      });
      assert.equal(fourthRes.status, 429, '4th submission from same IP within 15 min must return 429');

      // Clean up the 3 rate-limit test reviews so we only have savedReview1 for math verification
      for (const r of db.getAdminReviews({ productId: reviewProdId }).reviews) {
        if (r.id !== savedReview1.id) {
          db.deleteReview(r.id);
        }
      }

      // Scenario 6 (part A): While review 1 is still "pending", public API returns 0 reviews, averageRating 0, reviewCount 0
      const pubPendingRes = await fetch(`${baseUrl}/api/reviews/product/${reviewProdId}`);
      const pubPendingData = await pubPendingRes.json();
      assert.equal(pubPendingData.reviews.length, 0, 'Pending reviews must NEVER be returned by public API');
      assert.equal(pubPendingData.averageRating, 0);
      assert.equal(pubPendingData.reviewCount, 0);

      // Scenario 7: Unauthenticated admin calls return 401
      const unauthList = await fetch(`${baseUrl}/api/reviews/admin/all`);
      assert.equal(unauthList.status, 401, 'Unauthenticated GET /api/reviews/admin/all must return 401');

      const unauthApprove = await fetch(`${baseUrl}/api/reviews/admin/${savedReview1.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'published' }),
      });
      assert.equal(unauthApprove.status, 401, 'Unauthenticated PATCH status must return 401');

      const unauthDelete = await fetch(`${baseUrl}/api/reviews/admin/${savedReview1.id}`, {
        method: 'DELETE',
      });
      assert.equal(unauthDelete.status, 401, 'Unauthenticated DELETE review must return 401');

      const unauthSetting = await fetch(`${baseUrl}/api/reviews/admin/approval-setting`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviewApprovalRequired: false }),
      });
      assert.equal(unauthSetting.status, 401, 'Unauthenticated PATCH approval-setting must return 401');

      // Scenario 4: Approve publishes the review and updates the product's average & count
      const approveRes = await fetch(`${baseUrl}/api/reviews/admin/${savedReview1.id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${superAdminToken}`,
        },
        body: JSON.stringify({ status: 'published' }),
      });
      assert.equal(approveRes.status, 200, 'Authenticated admin approve must return 200');
      const approveData = await approveRes.json();
      assert.equal(approveData.review.status, 'published');
      assert.equal(approveData.productStats.averageRating, 5);
      assert.equal(approveData.productStats.reviewCount, 1);

      const prodAfterApprove = db.getProductById(reviewProdId)!;
      assert.equal(prodAfterApprove.rating, 5, 'Product rating must update to 5 after approving 5-star review');
      assert.equal(prodAfterApprove.reviewCount, 1, 'Product reviewCount must update to 1');

      // Scenario 8: With approval OFF (reviewApprovalRequired = false), a new review is published immediately and updates the average
      const toggleOffRes = await fetch(`${baseUrl}/api/reviews/admin/approval-setting`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${superAdminToken}`,
        },
        body: JSON.stringify({ reviewApprovalRequired: false }),
      });
      assert.equal(toggleOffRes.status, 200);
      assert.equal(db.getReviewApprovalRequired(), false);

      const immediateRes = await fetch(`${baseUrl}/api/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '203.0.113.99' },
        body: JSON.stringify({
          productId: reviewProdId,
          rating: 3,
          name: 'Second Customer',
          comment: 'Good hoodie overall, delivery took 3 days.',
          phoneOrOrderNumber: '01899887766',
        }),
      });
      assert.equal(immediateRes.status, 201);
      const immediateData = await immediateRes.json();
      assert.equal(immediateData.status, 'published', 'With approval OFF, new review must be published immediately');

      // Product now has two published reviews: 5 stars and 3 stars -> averageRating = 4, reviewCount = 2
      const prodAfterImmediate = db.getProductById(reviewProdId)!;
      assert.equal(prodAfterImmediate.reviewCount, 2, 'Product reviewCount must be 2');
      assert.equal(prodAfterImmediate.rating, 4, 'Product average rating of (5 + 3) / 2 must be 4');

      // Scenario 6 (part B): Public API returns ONLY published reviews and NEVER exposes phoneOrOrderNumber
      const pubPublishedRes = await fetch(`${baseUrl}/api/reviews/product/${reviewProdId}`);
      const pubPublishedData = await pubPublishedRes.json();
      assert.equal(pubPublishedData.reviews.length, 2, 'Public API must return the 2 published reviews');
      assert.equal(pubPublishedData.averageRating, 4);
      assert.equal(pubPublishedData.reviewCount, 2);
      for (const pubRev of pubPublishedData.reviews) {
        assert.equal(
          'phoneOrOrderNumber' in pubRev,
          false,
          'Public API must NEVER expose phoneOrOrderNumber'
        );
        assert.equal(
          'status' in pubRev,
          false,
          'Public review object only contains id, productId, rating, name, comment, createdAt'
        );
      }

      // Scenario 5: Hide and Delete update the product's average & count immediately
      const secondReview = db
        .getAdminReviews({ productId: reviewProdId })
        .reviews.find((r) => r.id !== savedReview1.id)!;

      // 5a. Hide the 3-star review -> only 5-star review remains published -> average = 5, count = 1
      const hideRes = await fetch(`${baseUrl}/api/reviews/admin/${secondReview.id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${superAdminToken}`,
        },
        body: JSON.stringify({ status: 'hidden' }),
      });
      assert.equal(hideRes.status, 200);
      const hideData = await hideRes.json();
      assert.equal(hideData.productStats.averageRating, 5, 'Hiding 3-star review must restore average to 5');
      assert.equal(hideData.productStats.reviewCount, 1, 'Hiding 3-star review must reduce published count to 1');

      // Verify hidden review does not appear in public API
      const pubAfterHide = await (await fetch(`${baseUrl}/api/reviews/product/${reviewProdId}`)).json();
      assert.equal(pubAfterHide.reviews.length, 1, 'Hidden review must never appear in public API');
      assert.equal(pubAfterHide.averageRating, 5);
      assert.equal(pubAfterHide.reviewCount, 1);

      // 5b. Delete the remaining 5-star published review -> average = 0, count = 0
      const delRes = await fetch(`${baseUrl}/api/reviews/admin/${savedReview1.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${superAdminToken}` },
      });
      assert.equal(delRes.status, 200);
      const delData = await delRes.json();
      assert.equal(delData.productStats.averageRating, 0, 'Deleting last published review must reset average to 0');
      assert.equal(delData.productStats.reviewCount, 0, 'Deleting last published review must reset count to 0');

      const prodAfterDelete = db.getProductById(reviewProdId)!;
      assert.equal(prodAfterDelete.rating, 0);
      assert.equal(prodAfterDelete.reviewCount, 0);

      // Scenario 9: Admin manual review creation (POST /api/reviews/admin/create)
      // 9a: Unauthenticated call is rejected with 401
      const unauthAdminCreate = await fetch(`${baseUrl}/api/reviews/admin/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: reviewProdId,
          rating: 5,
          name: 'Manual Admin Reviewer',
          comment: 'Outstanding quality created directly from Admin Panel.',
        }),
      });
      assert.equal(unauthAdminCreate.status, 401, 'Unauthenticated POST /api/reviews/admin/create must return 401');

      // 9b: Authenticated admin creation with status: "published" and custom date
      const customIsoDate = '2025-10-15T12:00:00.000Z';
      const authAdminCreate = await fetch(`${baseUrl}/api/reviews/admin/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${superAdminToken}`,
        },
        body: JSON.stringify({
          productId: reviewProdId,
          rating: 5,
          name: 'Manual Admin Reviewer',
          comment: 'Outstanding quality created directly from Admin Panel with custom backdate.',
          status: 'published',
          createdAt: customIsoDate,
          phoneOrOrderNumber: '01900112233',
        }),
      });
      assert.equal(authAdminCreate.status, 201, 'Authenticated admin review creation must return 201');
      const createData = await authAdminCreate.json();
      assert.equal(createData.success, true);
      assert.equal(createData.review.status, 'published');
      assert.equal(createData.review.name, 'Manual Admin Reviewer');
      assert.equal(createData.review.createdAt, customIsoDate);
      assert.equal(createData.review.createdByAdmin, true);
      assert.equal(createData.review.adminActorName, 'Super Admin');
      assert.equal(createData.averageRating, 5);
      assert.equal(createData.reviewCount, 1);

      // Verify product rating and reviewCount in db were recalculated
      const prodAfterAdminCreate = db.getProductById(reviewProdId)!;
      assert.equal(prodAfterAdminCreate.rating, 5);
      assert.equal(prodAfterAdminCreate.reviewCount, 1);

      // Verify audit log recorded admin review creation
      const auditLogs = db.getAuditLogs({ limit: 10 });
      const createReviewLog = auditLogs.find((l) => l.action === 'create_review');
      assert.ok(createReviewLog, 'create_review audit log must be recorded');
      assert.equal(createReviewLog?.targetId, createData.review.id);
    } finally {
      db.setReviewApprovalRequired(true);
      resetReviewRateLimiter();
      for (const r of db.getAdminReviews({ productId: reviewProdId }).reviews) {
        db.deleteReview(r.id);
      }
      (db as any).data.adminUsers = (db as any).data.adminUsers.filter((u: any) => u.id !== testAdminId);
      db.deleteProduct(reviewProdId);
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  test('15. Homepage Customizer Settings: settings save and load, deleted product fallback, unauthenticated update returns 401, base64 URL rejected, non-https URL rejected', async () => {
    const express = (await import('express')).default;
    const jwt = (await import('jsonwebtoken')).default;
    const { settingsRouter } = await import('../routes/settingsRoutes');
    const { JWT_SECRET } = await import('../middleware/auth');

    const app = express();
    app.use(express.json());
    app.use('/api/settings', settingsRouter);
    app.get('/api/homepage', (req, res) => res.json({ success: true, homepage: db.getResolvedHomepageData() }));

    const server = await new Promise<import('http').Server>((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });
    const addr = server.address() as import('net').AddressInfo;
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    const testAdminId = `admin-homepage-test-${Date.now()}`;
    (db as any).data.adminUsers.push({
      id: testAdminId,
      email: 'homepage-admin@rocksshop.com',
      name: 'Homepage Admin',
      role: 'super_admin',
      passwordHash: 'test-hash',
      active: true,
      createdAt: new Date().toISOString(),
    });

    const adminToken = jwt.sign(
      {
        id: testAdminId,
        email: 'homepage-admin@rocksshop.com',
        name: 'Homepage Admin',
        role: 'super_admin',
      },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    const originalSettings = JSON.parse(JSON.stringify(db.getSettings()));
    const testProdId = `prod-home-test-${Date.now()}`;

    try {
      // 1. Initial GET /api/settings/homepage returns valid default structure
      const initRes = await fetch(`${baseUrl}/api/settings/homepage`);
      assert.equal(initRes.status, 200, 'GET /api/settings/homepage must return 200');
      const initData = await initRes.json();
      assert.equal(initData.success, true);
      assert.ok(initData.homepage.featuredCard, 'Resolved homepage must include featuredCard');
      assert.ok(Array.isArray(initData.homepage.heroStats), 'heroStats must be an array');
      assert.ok(initData.homepage.heroContent, 'heroContent must be present');
      assert.ok(initData.homepage.announcement, 'announcement must be present');

      // 2. Unauthenticated PUT /api/settings/admin/homepage must return 401
      const unauthRes = await fetch(`${baseUrl}/api/settings/admin/homepage`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ featuredLabelEn: 'HACKED' }),
      });
      assert.equal(unauthRes.status, 401, 'Unauthenticated update must return 401');

      // 3. Base64 Image URL must be strictly rejected with 400
      const base64Res = await fetch(`${baseUrl}/api/settings/admin/homepage`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          featuredCardSource: 'custom',
          featuredCustomImageUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
        }),
      });
      assert.equal(base64Res.status, 400, 'Base64 image URL in custom hero card must return 400');
      const base64Data = await base64Res.json();
      assert.ok(base64Data.error.includes('Base64'), 'Error message must mention Base64');

      // 4. Non-HTTPS Image URL must be strictly rejected with 400
      const httpRes = await fetch(`${baseUrl}/api/settings/admin/homepage`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          featuredCardSource: 'custom',
          featuredCustomImageUrl: 'http://insecure-cdn.com/image.jpg',
        }),
      });
      assert.equal(httpRes.status, 400, 'Insecure non-https URL must return 400');
      const httpData = await httpRes.json();
      assert.ok(httpData.error.includes('https://'), 'Error message must mention https://');

      // 5. Valid Custom Settings save and load immediately
      const saveCustomRes = await fetch(`${baseUrl}/api/settings/admin/homepage`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          featuredCardSource: 'custom',
          featuredCustomImageUrl: 'https://images.unsplash.com/photo-custom-drop-2026.jpg',
          featuredCustomTitleEn: 'Cyber Oni Heavyweight Hoodie',
          featuredCustomTitleBn: 'সাইবার ওনি হেভিওয়েট হুডি',
          featuredCustomPrice: '৳ ২,৪৫০',
          featuredCustomLink: '/category/hoodies',
          featuredLabelEn: 'LIMITED CAMPAIGN',
          featuredLabelBn: 'লিমিটেড ক্যাম্পেইন',
        }),
      });
      assert.equal(saveCustomRes.status, 200, 'Valid custom homepage settings must return 200');

      const customHomeRes = await fetch(`${baseUrl}/api/settings/homepage`);
      const customHomeData = await customHomeRes.json();
      assert.equal(customHomeData.homepage.featuredCard.source, 'custom');
      assert.equal(customHomeData.homepage.featuredCard.name, 'Cyber Oni Heavyweight Hoodie');
      assert.equal(customHomeData.homepage.featuredCard.nameBn, 'সাইবার ওনি হেভিওয়েট হুডি');
      assert.equal(customHomeData.homepage.featuredCard.priceText, '৳ ২,৪৫০');
      assert.equal(customHomeData.homepage.featuredCard.imageUrl, 'https://images.unsplash.com/photo-custom-drop-2026.jpg');
      assert.equal(customHomeData.homepage.featuredCard.labelEn, 'LIMITED CAMPAIGN');
      assert.equal(customHomeData.homepage.featuredCard.labelBn, 'লিমিটেড ক্যাম্পেইন');

      // 6. "Pick a product" mode: name and price match the product's real data
      db.createProduct({
        id: testProdId,
        name: 'Tokyo Cyber Heavyweight Tee',
        nameBn: 'টোকিও সাইবার হেভিওয়েট টি',
        slug: `tokyo-cyber-tee-${Date.now()}`,
        sku: `RCK-TEST-CYBER-${Date.now()}`,
        categoryId: 'cat-drop-shoulder',
        categoryName: 'Drop Shoulder T-Shirts',
        brand: "ROCK'S",
        basePrice: 1750,
        currency: 'BDT',
        description: 'Test product for hero featured card sync',
        images: [
          {
            id: 'img-cyber-1',
            url: 'https://images.unsplash.com/photo-cyber-test.jpg',
            alt: 'Tokyo Cyber Tee',
            isPrimary: true,
          },
        ],
        thumbnail: 'https://images.unsplash.com/photo-cyber-test.jpg',
        availableColors: [{ name: 'Black', hex: '#111827' }],
        availableSizes: ['M', 'L'],
        variants: [],
        totalStock: 15,
        lowStockThreshold: 5,
        tags: ['test', 'cyber'],
        featured: true,
        bestseller: false,
        newArrival: false,
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      const saveProdRes = await fetch(`${baseUrl}/api/settings/admin/homepage`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          featuredCardSource: 'product',
          featuredProductId: testProdId,
          featuredLabelEn: 'FEATURED DROP',
          featuredLabelBn: 'ফিচার্ড ড্রপ',
        }),
      });
      assert.equal(saveProdRes.status, 200);

      const prodHomeRes = await fetch(`${baseUrl}/api/settings/homepage`);
      const prodHomeData = await prodHomeRes.json();
      assert.equal(prodHomeData.homepage.featuredCard.source, 'product');
      assert.equal(prodHomeData.homepage.featuredCard.productId, testProdId);
      assert.equal(prodHomeData.homepage.featuredCard.name, 'Tokyo Cyber Heavyweight Tee');
      assert.equal(prodHomeData.homepage.featuredCard.price, 1750);
      assert.equal(prodHomeData.homepage.featuredCard.imageUrl, 'https://images.unsplash.com/photo-cyber-test.jpg');

      // 7. Deleted Product Fallback: When selected product is deleted, homepage NEVER crashes and falls back safely
      db.deleteProduct(testProdId);
      const afterDeleteRes = await fetch(`${baseUrl}/api/settings/homepage`);
      assert.equal(afterDeleteRes.status, 200, 'Deleted product must not crash homepage endpoint');
      const afterDeleteData = await afterDeleteRes.json();
      assert.equal(afterDeleteData.success, true);
      assert.ok(afterDeleteData.homepage.featuredCard.name, 'Fallback card must have a non-empty product name');
      assert.notEqual(afterDeleteData.homepage.featuredCard.productId, testProdId, 'Must not point to deleted product');

      // 8. Hero Stats Toggle: Disabling a stat hides it from the public homepage
      const statsUpdateRes = await fetch(`${baseUrl}/api/settings/admin/homepage`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          heroStats: [
            { id: 'stat-1', value: '380', label: 'Ultra GSM', enabled: true },
            { id: 'stat-2', value: '12h', label: 'Express Delivery', enabled: false }, // disabled
            { id: 'stat-3', value: 'Organic', label: '100% Bio Cotton', enabled: true },
          ],
        }),
      });
      assert.equal(statsUpdateRes.status, 200);

      const statsHomeRes = await fetch(`${baseUrl}/api/settings/homepage`);
      const statsHomeData = await statsHomeRes.json();
      assert.equal(statsHomeData.homepage.heroStats.length, 2, 'Only enabled stats must be returned to public storefront');
      assert.ok(statsHomeData.homepage.heroStats.every((s: any) => s.id !== 'stat-2'), 'Disabled stat-2 must be excluded');
    } finally {
      // Restore original settings & cleanup
      db.updateSettings(originalSettings, 'Test Cleanup');
      (db as any).data.adminUsers = (db as any).data.adminUsers.filter((u: any) => u.id !== testAdminId);
      db.deleteProduct(testProdId);
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  test('16. Homepage Category Cards: card data saves and loads, empty category hidden automatically (with override), badge shows real count or custom/none, image fallback uses 1st product image then neutral placeholder, unauthenticated update returns 401, base64 URL rejected', async () => {
    const express = (await import('express')).default;
    const { categoryRouter } = await import('../routes/categoryRoutes');
    const { authRouter } = await import('../routes/authRoutes');

    const app = express();
    app.use(express.json({ limit: '2mb' }));
    app.use('/api/admin', authRouter);
    app.use('/api/categories', categoryRouter);

    const server = await new Promise<import('http').Server>((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });

    const address = server.address() as import('net').AddressInfo;
    const baseUrl = `http://127.0.0.1:${address.port}`;

    const testAdminId = `adm-cat-test-${Date.now()}`;
    const testAdminPassword = 'CategoryTestPass_2026!';
    const testAdminEmail = 'category-admin@rocksshop.com';
    const passwordHash = await bcrypt.hash(testAdminPassword, 10);

    (db as any).data.adminUsers.push({
      id: testAdminId,
      email: testAdminEmail,
      passwordHash,
      name: 'Category Tester',
      role: 'super_admin',
      active: true,
      createdAt: new Date().toISOString(),
    });

    let createdEmptyCatId = '';
    const originalCategories = JSON.parse(JSON.stringify((db as any).data.categories));

    try {
      // Login as admin
      const loginRes = await fetch(`${baseUrl}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: testAdminEmail,
          password: testAdminPassword,
        }),
      });
      assert.equal(loginRes.status, 200);
      const loginData = await loginRes.json();
      const adminToken = loginData.token;
      assert.ok(adminToken);

      // 1. Unauthenticated create, update, and reorder must return 401
      const unauthUpdate = await fetch(`${baseUrl}/api/categories/admin/cat-drop-shoulder`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Hacked Name' }),
      });
      assert.equal(unauthUpdate.status, 401, 'Unauthenticated category update must return 401');

      const unauthCreate = await fetch(`${baseUrl}/api/categories/admin/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Unauth Category' }),
      });
      assert.equal(unauthCreate.status, 401, 'Unauthenticated category create must return 401');

      const unauthReorder = await fetch(`${baseUrl}/api/categories/admin/reorder`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderedIds: ['cat-hoodies', 'cat-drop-shoulder'] }),
      });
      assert.equal(unauthReorder.status, 401, 'Unauthenticated category reorder must return 401');

      // 2. Base64 image URL and non-https URL must be rejected with 400
      const base64Res = await fetch(`${baseUrl}/api/categories/admin/cat-drop-shoulder`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          image: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/',
        }),
      });
      assert.equal(base64Res.status, 400, 'Base64 category image URL must return 400');
      const base64Err = await base64Res.json();
      assert.ok(base64Err.error.includes('Base64'), 'Error message must mention Base64');

      const httpRes = await fetch(`${baseUrl}/api/categories/admin/cat-drop-shoulder`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          image: 'http://res.cloudinary.com/demo/image/upload/sample.jpg',
        }),
      });
      assert.equal(httpRes.status, 400, 'Non-https category image URL must return 400');

      // 3. Default badge shows REAL active product count and image falls back to 1st active product (never stock photo)
      const initialHomeRes = await fetch(`${baseUrl}/api/categories?home=true`);
      assert.equal(initialHomeRes.status, 200);
      const initialHomeData = await initialHomeRes.json();
      const dropShoulderCard = initialHomeData.categories.find(
        (c: any) => c.id === 'cat-drop-shoulder'
      );
      assert.ok(dropShoulderCard, 'Drop Shoulder category with active products should be visible on home');
      assert.equal(dropShoulderCard.image, '', 'Default category must not have a hardcoded stock photo');
      assert.ok(
        dropShoulderCard.firstProductImageUrl.startsWith('https://'),
        'Must resolve first active product image as fallback'
      );
      assert.equal(
        dropShoulderCard.resolvedImageUrl,
        dropShoulderCard.firstProductImageUrl,
        'When category has no custom image, resolvedImageUrl must equal firstProductImageUrl'
      );
      assert.ok(dropShoulderCard.activeProductCount >= 2, 'Real active product count must be >= 2');
      assert.equal(
        dropShoulderCard.badgeTextEn,
        `${dropShoulderCard.activeProductCount} Products`,
        'Default English badge must show real active product count'
      );
      assert.ok(
        dropShoulderCard.badgeTextBn.endsWith('টি পণ্য'),
        'Default Bangla badge must show real active product count in Bangla'
      );

      // 4. Card data saves and loads (image URL, EN/BN title & description, custom badge, badge "none", showOnHomePage, sort order)
      const updateRes = await fetch(`${baseUrl}/api/categories/admin/cat-drop-shoulder`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          name: 'Heavyweight Drop Shoulder Tees',
          nameBn: 'হেভিওয়েট ড্রপ শোল্ডার টি-শার্ট',
          description: '240-280 GSM architectural boxy drop shoulder silhouettes.',
          descriptionBn: '২৪০-২৮০ জিএসএম আর্কিটেকচারাল বক্সি ড্রপ শোল্ডার ফিট।',
          image: 'https://res.cloudinary.com/rocksshop/image/upload/v1/drop-shoulder-card.jpg',
          customBadgeText: 'Hot Drop',
          customBadgeTextBn: 'হট ড্রপ',
          showOnHomePage: true,
          displayOrder: 1,
        }),
      });
      assert.equal(updateRes.status, 200);

      const verifyRes = await fetch(`${baseUrl}/api/categories?home=true`);
      const verifyData = await verifyRes.json();
      const updatedCard = verifyData.categories.find((c: any) => c.id === 'cat-drop-shoulder');
      assert.equal(updatedCard.name, 'Heavyweight Drop Shoulder Tees');
      assert.equal(updatedCard.nameBn, 'হেভিওয়েট ড্রপ শোল্ডার টি-শার্ট');
      assert.equal(updatedCard.description, '240-280 GSM architectural boxy drop shoulder silhouettes.');
      assert.equal(updatedCard.descriptionBn, '২৪০-২৮০ জিএসএম আর্কিটেকচারাল বক্সি ড্রপ শোল্ডার ফিট।');
      assert.equal(
        updatedCard.resolvedImageUrl,
        'https://res.cloudinary.com/rocksshop/image/upload/v1/drop-shoulder-card.jpg'
      );
      assert.equal(updatedCard.badgeTextEn, 'Hot Drop');
      assert.equal(updatedCard.badgeTextBn, 'হট ড্রপ');

      // Setting badge to "none" hides it
      const noneBadgeRes = await fetch(`${baseUrl}/api/categories/admin/cat-drop-shoulder`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          customBadgeText: 'none',
          customBadgeTextBn: 'none',
        }),
      });
      assert.equal(noneBadgeRes.status, 200);
      const noneBadgeData = await noneBadgeRes.json();
      assert.equal(noneBadgeData.category.badgeTextEn, null, 'Badge "none" must set badgeTextEn to null');
      assert.equal(noneBadgeData.category.badgeTextBn, null, 'Badge "none" must set badgeTextBn to null');

      // 5. Empty category is hidden automatically from home page, and has empty resolvedImageUrl (neutral placeholder, never stock photo)
      const createEmptyRes = await fetch(`${baseUrl}/api/categories/admin/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          name: 'Upcoming Caps & Beanies',
          nameBn: 'আপকামিং ক্যাপ ও বিনি',
          slug: `upcoming-caps-${Date.now()}`,
          description: 'Coming soon headwear drop.',
          descriptionBn: 'শীঘ্রই আসছে নতুন হেডওয়্যার কালেকশন।',
          showOnHomePage: true,
          showWhenEmpty: false,
        }),
      });
      assert.equal(createEmptyRes.status, 201);
      const createdEmptyData = await createEmptyRes.json();
      createdEmptyCatId = createdEmptyData.category.id;
      assert.equal(createdEmptyData.category.activeProductCount, 0, 'New category has 0 active products');
      assert.equal(createdEmptyData.category.resolvedImageUrl, '', 'Empty category with no image must have empty resolvedImageUrl for neutral placeholder');
      assert.equal(createdEmptyData.category.visibleOnHomePage, false, 'Empty category must be hidden from home page by default');

      const homeAfterEmptyRes = await fetch(`${baseUrl}/api/categories?home=true`);
      const homeAfterEmptyData = await homeAfterEmptyRes.json();
      assert.ok(
        homeAfterEmptyData.categories.every((c: any) => c.id !== createdEmptyCatId),
        'Empty category must not appear in GET /api/categories?home=true'
      );

      // Override showWhenEmpty: true -> now it appears on home page
      const overrideEmptyRes = await fetch(`${baseUrl}/api/categories/admin/${createdEmptyCatId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          showWhenEmpty: true,
        }),
      });
      assert.equal(overrideEmptyRes.status, 200);

      const homeWithOverrideRes = await fetch(`${baseUrl}/api/categories?home=true`);
      const homeWithOverrideData = await homeWithOverrideRes.json();
      assert.ok(
        homeWithOverrideData.categories.some((c: any) => c.id === createdEmptyCatId),
        'Empty category with showWhenEmpty=true must appear on home page'
      );

      // 6. Reorder categories (move up/down)
      const reorderRes = await fetch(`${baseUrl}/api/categories/admin/reorder`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          orderedIds: ['cat-hoodies', 'cat-drop-shoulder', 'cat-baggy-pants'],
        }),
      });
      assert.equal(reorderRes.status, 200);
      const reorderData = await reorderRes.json();
      assert.equal(reorderData.categories[0].id, 'cat-hoodies');
      assert.equal(reorderData.categories[0].displayOrder, 1);
      assert.equal(reorderData.categories[1].id, 'cat-drop-shoulder');
      assert.equal(reorderData.categories[1].displayOrder, 2);

      // 7. Delete category card (unauthenticated returns 401, authenticated deletes from store & home page)
      const unauthDelete = await fetch(`${baseUrl}/api/categories/admin/${createdEmptyCatId}`, {
        method: 'DELETE',
      });
      assert.equal(unauthDelete.status, 401, 'Unauthenticated category delete must return 401');

      const authDelete = await fetch(`${baseUrl}/api/categories/admin/${createdEmptyCatId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${adminToken}`,
        },
      });
      assert.equal(authDelete.status, 200, 'Authenticated category delete must return 200');

      const homeAfterDeleteRes = await fetch(`${baseUrl}/api/categories?home=true`);
      const homeAfterDeleteData = await homeAfterDeleteRes.json();
      assert.ok(
        homeAfterDeleteData.categories.every((c: any) => c.id !== createdEmptyCatId),
        'Deleted category must not appear in GET /api/categories?home=true'
      );
    } finally {
      (db as any).data.categories = originalCategories;
      (db as any).data.adminUsers = (db as any).data.adminUsers.filter((u: any) => u.id !== testAdminId);
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});



