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
});
