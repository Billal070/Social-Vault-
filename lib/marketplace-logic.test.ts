import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOrderTimeline,
  buildSampleSpreadsheetXml,
  calculateCartSummary,
  calculateDepositPreview,
  calculateDiscountPercent,
  evaluateCoupon,
  filterAndSortProducts,
  MINIMUM_DEPOSIT_USD,
} from './marketplace-logic.ts';
import type { Coupon, PlaceholderCryptoChannel, Product } from '../types';

const TEST_PRODUCTS: Product[] = [
  {
    id: 'prod-1',
    slug: 'prod-1',
    name: 'Test BM5',
    shortDescription: 'BM5 test fixture',
    description: 'BM5 test fixture',
    categorySlug: 'facebook-business-managers',
    categoryName: 'Facebook Business Managers',
    tags: ['bm5'],
    price: 118,
    regularPrice: 145,
    stock: 20,
    rating: 4.9,
    reviewCount: 10,
    salesCount: 100,
    featured: true,
    popular: true,
    createdAt: '2026-10-01T00:00:00Z',
    images: ['/images/products/fb-bm-vault.jpg'],
    deliveryFormat: 'Digital File (.xlsx)',
    region: 'US',
    specs: [],
    faqs: [],
    variants: [
      {
        id: 'var-1',
        name: 'Standard',
        sku: 'SKU-1',
        price: 118,
        regularPrice: 145,
        stock: 20,
        specHighlight: 'Standard tier',
      },
    ],
    xlsxPreviewColumns: ['ID'],
    xlsxPreviewSampleRow: ['1'],
  },
  {
    id: 'prod-2',
    slug: 'prod-2',
    name: 'Test Profile',
    shortDescription: 'Profile test fixture',
    description: 'Profile test fixture',
    categorySlug: 'facebook-aged-profiles',
    categoryName: 'Aged Facebook Profiles',
    tags: ['profile'],
    price: 34,
    regularPrice: 40,
    stock: 15,
    rating: 4.8,
    reviewCount: 5,
    salesCount: 50,
    featured: false,
    popular: false,
    createdAt: '2026-10-02T00:00:00Z',
    images: ['/images/products/fb-aged-profiles.jpg'],
    deliveryFormat: 'Digital File (.xlsx)',
    region: 'US',
    specs: [],
    faqs: [],
    variants: [
      {
        id: 'var-2',
        name: 'Single',
        sku: 'SKU-2',
        price: 34,
        regularPrice: 40,
        stock: 15,
        specHighlight: 'Single unit',
      },
    ],
    xlsxPreviewColumns: ['ID'],
    xlsxPreviewSampleRow: ['2'],
  },
  {
    id: 'prod-3',
    slug: 'prod-3',
    name: 'Test High Tier',
    shortDescription: 'High tier fixture',
    description: 'High tier fixture',
    categorySlug: 'facebook-business-managers',
    categoryName: 'Facebook Business Managers',
    tags: ['bm10'],
    price: 325,
    regularPrice: 380,
    stock: 5,
    rating: 5.0,
    reviewCount: 2,
    salesCount: 20,
    featured: true,
    popular: false,
    createdAt: '2026-10-03T00:00:00Z',
    images: ['/images/products/fb-bm-vault.jpg'],
    deliveryFormat: 'Digital File (.xlsx)',
    region: 'US',
    specs: [],
    faqs: [],
    variants: [
      {
        id: 'var-3',
        name: 'Bundle',
        sku: 'SKU-3',
        price: 325,
        regularPrice: 380,
        stock: 5,
        specHighlight: 'High tier bundle',
      },
    ],
    xlsxPreviewColumns: ['ID'],
    xlsxPreviewSampleRow: ['3'],
  },
  {
    id: 'prod-out',
    slug: 'prod-out',
    name: 'Test Out Of Stock',
    shortDescription: 'Out of stock fixture',
    description: 'Out of stock fixture',
    categorySlug: 'facebook-business-managers',
    categoryName: 'Facebook Business Managers',
    tags: ['bm3'],
    price: 90,
    regularPrice: 100,
    stock: 0,
    rating: 4.5,
    reviewCount: 1,
    salesCount: 1,
    featured: false,
    popular: false,
    createdAt: '2026-10-04T00:00:00Z',
    images: ['/images/products/fb-bm-vault.jpg'],
    deliveryFormat: 'Digital File (.xlsx)',
    region: 'EU',
    specs: [],
    faqs: [],
    variants: [
      {
        id: 'var-out',
        name: 'EU',
        sku: 'SKU-OUT',
        price: 90,
        regularPrice: 100,
        stock: 0,
        specHighlight: 'Out of stock',
      },
    ],
    xlsxPreviewColumns: ['ID'],
    xlsxPreviewSampleRow: ['4'],
  },
];

const TEST_COUPONS: Coupon[] = [
  {
    code: 'SAVE10',
    discountType: 'percentage',
    value: 10,
    minOrder: 20,
    description: '10% off orders $20+',
    active: true,
  },
  {
    code: 'PRO15',
    discountType: 'percentage',
    value: 15,
    minOrder: 100,
    description: '15% off orders $100+',
    active: true,
  },
];

const TEST_CHANNELS: PlaceholderCryptoChannel[] = [
  {
    id: 'ch-a',
    label: 'Channel A',
    networkLabel: 'Network A',
    placeholderAddress: 'ADDR-A',
    feePercent: 0,
    estimatedMinutes: '15 min',
    warningNote: 'Test notice A',
  },
  {
    id: 'ch-b',
    label: 'Channel B',
    networkLabel: 'Network B',
    placeholderAddress: 'ADDR-B',
    feePercent: 0.5,
    estimatedMinutes: '15 min',
    warningNote: 'Test notice B',
  },
];

test('calculateDiscountPercent returns accurate percentage discount', () => {
  assert.equal(calculateDiscountPercent(100, 85), 15);
  assert.equal(calculateDiscountPercent(50, 50), 0);
  assert.equal(calculateDiscountPercent(0, 10), 0);
});

test('evaluateCoupon validates active coupons, minimum orders, and invalid codes', () => {
  const valid = evaluateCoupon('save10', 100, TEST_COUPONS);
  assert.equal(valid.coupon?.code, 'SAVE10');
  assert.equal(valid.discount, 10);
  assert.equal(valid.error, null);

  const belowMin = evaluateCoupon('PRO15', 50, TEST_COUPONS);
  assert.equal(belowMin.coupon, null);
  assert.equal(belowMin.discount, 0);
  assert.ok(belowMin.error?.includes('minimum'));

  const invalid = evaluateCoupon('FAKECODE', 100, TEST_COUPONS);
  assert.equal(invalid.coupon, null);
  assert.ok(invalid.error?.includes('invalid'));
});

test('calculateCartSummary computes subtotal, coupon discount, total, stock check, and wallet shortfall', () => {
  const summary = calculateCartSummary({
    items: [
      { productId: 'prod-1', variantId: 'var-1', quantity: 1 }, // $118
      { productId: 'prod-2', variantId: 'var-2', quantity: 2 }, // $68
    ],
    products: TEST_PRODUCTS,
    coupons: TEST_COUPONS,
    couponCode: 'SAVE10',
    walletAvailableUsd: 248.5,
  });

  assert.equal(summary.itemCount, 3);
  assert.equal(summary.subtotal, 186);
  assert.equal(summary.discount, 18.6);
  assert.equal(summary.total, 167.4);
  assert.equal(summary.hasStockIssue, false);
  assert.equal(summary.canAffordWithWallet, true);
  assert.equal(summary.estimatedRemainingBalance, 81.1);

  const insufficient = calculateCartSummary({
    items: [{ productId: 'prod-3', variantId: 'var-3', quantity: 1 }], // $325
    products: TEST_PRODUCTS,
    coupons: TEST_COUPONS,
    couponCode: null,
    walletAvailableUsd: 100,
  });

  assert.equal(insufficient.canAffordWithWallet, false);
  assert.equal(insufficient.shortfallAmount, 225);
  assert.equal(insufficient.estimatedRemainingBalance, 0);
});

test('calculateCartSummary flags out-of-stock or excess quantity items', () => {
  const outOfStock = calculateCartSummary({
    items: [{ productId: 'prod-out', variantId: 'var-out', quantity: 1 }],
    products: TEST_PRODUCTS,
    coupons: TEST_COUPONS,
    walletAvailableUsd: 500,
  });
  assert.equal(outOfStock.hasStockIssue, true);
});

test('calculateDepositPreview enforces minimum deposit and computes fees accurately', () => {
  const chA = TEST_CHANNELS[0];
  const chB = TEST_CHANNELS[1];

  const tooLow = calculateDepositPreview(0.19, chA);
  assert.equal(tooLow.valid, false);
  assert.ok(tooLow.error?.includes('0.20'));

  const exactMin = calculateDepositPreview(MINIMUM_DEPOSIT_USD, chA);
  assert.equal(exactMin.valid, true);
  assert.equal(exactMin.creditedUsd, 0.2);

  const withFee = calculateDepositPreview(100, chB);
  assert.equal(withFee.valid, true);
  assert.equal(withFee.feeUsd, 0.5);
  assert.equal(withFee.creditedUsd, 99.5);
});

test('filterAndSortProducts filters by category, stock, keyword, price range, and sorts accurately', () => {
  const res = filterAndSortProducts(TEST_PRODUCTS, {
    search: 'bm5',
    categories: ['facebook-business-managers'],
    minPrice: 50,
    maxPrice: 200,
    inStockOnly: true,
    sortBy: 'price-asc',
  });
  assert.equal(res.length, 1);
  assert.equal(res[0].id, 'prod-1');

  const allInStock = filterAndSortProducts(TEST_PRODUCTS, {
    search: '',
    categories: [],
    minPrice: 0,
    maxPrice: 500,
    inStockOnly: true,
    sortBy: 'price-desc',
  });
  assert.ok(allInStock.every((p) => p.stock > 0));
  assert.ok(allInStock[0].price >= allInStock[allInStock.length - 1].price);
});

test('buildOrderTimeline generates 6 customer-facing stages for active orders and branch for cancelled orders', () => {
  const active = buildOrderTimeline('Processing', '2026-12-07T00:00:00Z', 'SV-9999', 99.5);
  assert.equal(active.length, 6);
  assert.equal(active.filter((s) => s.completed).length, 4);
  assert.equal(active[3].current, true);

  const cancelled = buildOrderTimeline('Cancelled', '2026-12-07T00:00:00Z', 'SV-9998', 50);
  assert.equal(cancelled.length, 2);
  assert.equal(cancelled[1].stage, 'Cancelled');
});

test('buildSampleSpreadsheetXml produces valid XML spreadsheet', () => {
  const xml = buildSampleSpreadsheetXml('SV-9999', [
    { Asset_ID: 'REF-1', Region: 'US' },
  ]);
  assert.ok(xml.includes('SOCIAL VAULT ORDER DELIVERY'));
  assert.ok(xml.includes('REF-1'));
});
