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
} from './marketplace-logic';
import { COUPONS, PLACEHOLDER_CRYPTO_CHANNELS, PRODUCTS } from '../data/mock-data';

test('calculateDiscountPercent returns accurate percentage discount', () => {
  assert.equal(calculateDiscountPercent(100, 85), 15);
  assert.equal(calculateDiscountPercent(50, 50), 0);
  assert.equal(calculateDiscountPercent(0, 10), 0);
});

test('evaluateCoupon validates active coupons, minimum orders, and invalid codes', () => {
  const valid = evaluateCoupon('vault10', 100, COUPONS);
  assert.equal(valid.coupon?.code, 'VAULT10');
  assert.equal(valid.discount, 10);
  assert.equal(valid.error, null);

  const belowMin = evaluateCoupon('FBPRO15', 50, COUPONS);
  assert.equal(belowMin.coupon, null);
  assert.equal(belowMin.discount, 0);
  assert.ok(belowMin.error?.includes('minimum'));

  const invalid = evaluateCoupon('FAKECODE', 100, COUPONS);
  assert.equal(invalid.coupon, null);
  assert.ok(invalid.error?.includes('invalid'));
});

test('calculateCartSummary computes subtotal, coupon discount, total, stock check, and wallet shortfall', () => {
  const summary = calculateCartSummary({
    items: [
      { productId: 'prod-fb-bm5-verified', variantId: 'var-bm5-std', quantity: 1 }, // $118
      { productId: 'prod-fb-aged-2018-pack', variantId: 'var-aged-single', quantity: 2 }, // $68
    ],
    products: PRODUCTS,
    coupons: COUPONS,
    couponCode: 'VAULT10',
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
    items: [{ productId: 'prod-fb-bm10-agency', variantId: 'var-bm10-bundle', quantity: 1 }], // $325
    products: PRODUCTS,
    coupons: COUPONS,
    couponCode: null,
    walletAvailableUsd: 100,
  });

  assert.equal(insufficient.canAffordWithWallet, false);
  assert.equal(insufficient.shortfallAmount, 225);
  assert.equal(insufficient.estimatedRemainingBalance, 0);
});

test('calculateCartSummary flags out-of-stock or excess quantity items', () => {
  const outOfStock = calculateCartSummary({
    items: [{ productId: 'prod-fb-bm-verified-eu-out', variantId: 'var-bm3-eu', quantity: 1 }],
    products: PRODUCTS,
    coupons: COUPONS,
    walletAvailableUsd: 500,
  });
  assert.equal(outOfStock.hasStockIssue, true);
});

test('calculateDepositPreview enforces $0.20 minimum deposit and computes fees accurately', () => {
  const chA = PLACEHOLDER_CRYPTO_CHANNELS[0]; // 0% fee
  const chB = PLACEHOLDER_CRYPTO_CHANNELS[1]; // 0.5% fee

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
  const res = filterAndSortProducts(PRODUCTS, {
    search: 'bm5',
    categories: ['facebook-business-managers'],
    minPrice: 50,
    maxPrice: 200,
    inStockOnly: true,
    sortBy: 'price-asc',
  });
  assert.equal(res.length, 1);
  assert.equal(res[0].id, 'prod-fb-bm5-verified');

  const allInStock = filterAndSortProducts(PRODUCTS, {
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

test('buildSampleSpreadsheetXml produces valid sample XML spreadsheet with notice', () => {
  const xml = buildSampleSpreadsheetXml('SV-8921', [
    { Asset_ID: 'SAMPLE-1', Region: 'US' },
  ]);
  assert.ok(xml.includes('SIMULATED SAMPLE DELIVERY FILE'));
  assert.ok(xml.includes('SAMPLE-1'));
});
