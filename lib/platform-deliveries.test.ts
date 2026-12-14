import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBuyerDeliveries,
  childDeliveryState,
  fetchWithFreshSignedUrl,
  fallbackProductTypeName,
  fileState,
  isFileAccessAuthorized,
  isFileDownloadable,
  type RawChildOrderRow,
  type RawDeliveryFileRow,
  type RawOrderItemRow,
  type RawOrderRow,
} from './platform-deliveries.ts';

const NOW = '2026-03-01T00:00:00.000Z';

function order(overrides: Partial<RawOrderRow> = {}): RawOrderRow {
  return {
    id: 'order-1',
    reference: 'SV-PARENT01',
    created_at: '2026-02-01T10:00:00.000Z',
    total_usd_cents: 5000,
    fulfillment_status: 'pending_delivery',
    ...overrides,
  };
}

function item(overrides: Partial<RawOrderItemRow>): RawOrderItemRow {
  return {
    id: 'item-1',
    order_id: 'order-1',
    product_id: 'product-1',
    product_title_snapshot: 'USA 00+ Friend',
    quantity: 1,
    child_order_id: 'child-fb',
    ...overrides,
  };
}

function child(overrides: Partial<RawChildOrderRow> = {}): RawChildOrderRow {
  return {
    id: 'child-fb',
    parent_order_id: 'order-1',
    platform: 'facebook',
    reference: 'FB-A7K92P',
    delivery_status: 'pending_delivery',
    delivered_at: null,
    ...overrides,
  };
}

function file(overrides: Partial<RawDeliveryFileRow>): RawDeliveryFileRow {
  return {
    id: 'file-1',
    order_id: 'order-1',
    child_order_id: 'child-fb',
    delivery_type_id: 'type-a',
    file_name: 'FB-A7K92P-USA-00-Friend.xlsx',
    size_bytes: 2048,
    created_at: '2026-02-02T10:00:00.000Z',
    revoked_at: null,
    expires_at: null,
    ...overrides,
  };
}

test('one Facebook child with two XLSX files keeps both files separate and labelled', () => {
  const deliveries = buildBuyerDeliveries({
    orders: [order()],
    items: [
      item({ id: 'i1', product_id: 'p1' }),
      item({
        id: 'i2',
        product_id: 'p2',
        product_title_snapshot: 'ID + BM',
        child_order_id: 'child-fb',
      }),
    ],
    children: [child({ delivery_status: 'delivered' })],
    files: [
      file({ id: 'f1', delivery_type_id: 'type-a' }),
      file({
        id: 'f2',
        delivery_type_id: 'type-b',
        file_name: 'FB-A7K92P-ID-BM.xlsx',
      }),
    ],
    products: [
      { id: 'p1', delivery_type_id: 'type-a' },
      { id: 'p2', delivery_type_id: 'type-b' },
    ],
    nowIso: NOW,
  });

  assert.equal(deliveries.length, 1);
  const fb = deliveries[0].children[0];
  assert.equal(fb.reference, 'FB-A7K92P');
  assert.equal(fb.platformLabel, 'Facebook');
  assert.equal(fb.deliveryState, 'Delivered');
  assert.deepEqual(
    fb.files.map((f) => [f.productTypeName, f.fileName, f.downloadable]),
    [
      ['USA 00+ Friend', 'FB-A7K92P-USA-00-Friend.xlsx', true],
      ['ID + BM', 'FB-A7K92P-ID-BM.xlsx', true],
    ]
  );
});

test('FB + IG + TW child orders in one parent stay independent', () => {
  const deliveries = buildBuyerDeliveries({
    orders: [order()],
    items: [
      item({ id: 'i1', product_id: 'p1', child_order_id: 'child-fb' }),
      item({
        id: 'i2',
        product_id: 'p2',
        product_title_snapshot: 'Instagram',
        child_order_id: 'child-ig',
      }),
      item({
        id: 'i3',
        product_id: 'p3',
        product_title_snapshot: 'Twitter',
        child_order_id: 'child-tw',
      }),
    ],
    children: [
      child({ id: 'child-fb', reference: 'FB-A7K92P', delivery_status: 'delivered' }),
      child({
        id: 'child-ig',
        platform: 'instagram',
        reference: 'IG-B4M82Q',
        delivery_status: 'pending_delivery',
      }),
      child({
        id: 'child-tw',
        platform: 'twitter',
        reference: 'TW-C9R51X',
        delivery_status: 'flagged',
      }),
    ],
    files: [
      file({ id: 'f1', child_order_id: 'child-fb', delivery_type_id: 'type-a' }),
      file({
        id: 'f2',
        child_order_id: 'child-ig',
        delivery_type_id: 'type-b',
        file_name: 'IG-B4M82Q-Instagram.xlsx',
      }),
    ],
    products: [
      { id: 'p1', delivery_type_id: 'type-a' },
      { id: 'p2', delivery_type_id: 'type-b' },
      { id: 'p3', delivery_type_id: 'type-c' },
    ],
    nowIso: NOW,
  });

  const [parent] = deliveries;
  assert.equal(parent.orderReference, 'SV-PARENT01');
  assert.deepEqual(
    parent.children.map((c) => [c.reference, c.platformLabel, c.deliveryState]),
    [
      ['FB-A7K92P', 'Facebook', 'Delivered'],
      ['IG-B4M82Q', 'Instagram', 'Processing'],
      ['TW-C9R51X', 'Twitter', 'Failed'],
    ]
  );

  // A pending/failed platform never hides a delivered one.
  assert.equal(parent.children[0].files.length, 1);
  assert.equal(parent.children[0].files[0].downloadable, true);
  assert.equal(parent.children[2].files.length, 0);
});

test('single distinct product uses the platform reference regardless of quantity', () => {
  const deliveries = buildBuyerDeliveries({
    orders: [order()],
    items: [item({ id: 'i1', product_id: 'p1', quantity: 100 })],
    children: [child({ delivery_status: 'delivered' })],
    files: [file({ id: 'f1', delivery_type_id: 'type-a' })],
    products: [{ id: 'p1', delivery_type_id: 'type-a' }],
    nowIso: NOW,
  });

  assert.equal(deliveries[0].isMultiProduct, false);
  assert.equal(deliveries[0].publicOrderReference, 'FB-A7K92P');
});

test('two distinct products require the SV Parent reference even on one platform', () => {
  const deliveries = buildBuyerDeliveries({
    orders: [order()],
    items: [
      item({ id: 'i1', product_id: 'p1' }),
      item({ id: 'i2', product_id: 'p2', product_title_snapshot: 'ID + BM' }),
    ],
    children: [child()],
    files: [],
    products: [
      { id: 'p1', delivery_type_id: 'type-a' },
      { id: 'p2', delivery_type_id: 'type-b' },
    ],
    nowIso: NOW,
  });

  assert.equal(deliveries[0].isMultiProduct, true);
  assert.equal(deliveries[0].publicOrderReference, 'SV-PARENT01');
});

test('FB + IG stays multi-product with one SV Parent and separate child references', () => {
  const deliveries = buildBuyerDeliveries({
    orders: [order()],
    items: [
      item({ id: 'i1', product_id: 'p1' }),
      item({ id: 'i2', product_id: 'p2', child_order_id: 'child-ig' }),
    ],
    children: [child(), child({ id: 'child-ig', platform: 'instagram', reference: 'IG-B4M82Q' })],
    files: [],
    products: [
      { id: 'p1', delivery_type_id: 'type-a' },
      { id: 'p2', delivery_type_id: 'type-b' },
    ],
    nowIso: NOW,
  });

  assert.equal(deliveries[0].publicOrderReference, 'SV-PARENT01');
  assert.deepEqual(
    deliveries[0].children.map((c) => c.reference),
    ['FB-A7K92P', 'IG-B4M82Q']
  );
});

test('every file is listed under its own platform child', () => {
  const deliveries = buildBuyerDeliveries({
    orders: [order()],
    items: [
      item({ id: 'i1', product_id: 'p1', child_order_id: 'child-fb' }),
      item({
        id: 'i2',
        product_id: 'p2',
        product_title_snapshot: 'Twitter',
        child_order_id: 'child-tw',
      }),
    ],
    children: [
      child({ id: 'child-fb' }),
      child({ id: 'child-tw', platform: 'twitter', reference: 'TW-C9R51X' }),
    ],
    files: [
      file({ id: 'f1', child_order_id: 'child-fb', delivery_type_id: 'type-a' }),
      file({
        id: 'f2',
        child_order_id: 'child-tw',
        delivery_type_id: 'type-c',
        file_name: 'TW-C9R51X-Twitter.xlsx',
      }),
    ],
    products: [
      { id: 'p1', delivery_type_id: 'type-a' },
      { id: 'p2', delivery_type_id: 'type-c' },
    ],
    nowIso: NOW,
  });

  const [parent] = deliveries;
  const byChild = new Map(parent.children.map((c) => [c.id, c.files.map((f) => f.id)]));
  assert.deepEqual(byChild.get('child-fb'), ['f1']);
  assert.deepEqual(byChild.get('child-tw'), ['f2']);
});

test('a hidden product still gets a readable Account Type name from the file name', () => {
  assert.equal(fallbackProductTypeName('FB-A7K92P-ID-BM.xlsx'), 'ID BM');
  assert.equal(fallbackProductTypeName('IG-B4M82Q-Instagram.xlsx'), 'Instagram');
  assert.equal(fallbackProductTypeName('delivery.xlsx'), 'delivery');
});

test('file availability honours revocation and expiry', () => {
  assert.equal(fileState({ revoked_at: null, expires_at: null }, NOW), 'ready');
  assert.equal(
    fileState({ revoked_at: null, expires_at: '2026-02-01T00:00:00.000Z' }, NOW),
    'expired'
  );
  assert.equal(
    fileState({ revoked_at: '2026-01-01T00:00:00.000Z', expires_at: null }, NOW),
    'revoked'
  );
  assert.equal(isFileDownloadable({ revoked_at: null, expires_at: null }, NOW), true);
  assert.equal(
    isFileDownloadable({ revoked_at: null, expires_at: '2026-02-01T00:00:00.000Z' }, NOW),
    false
  );
});

test('download authorization is denied for another buyer or an anonymous session', () => {
  assert.equal(
    isFileAccessAuthorized({ sessionUserId: 'buyer-1', fileOrderOwnerId: 'buyer-1' }),
    true
  );
  assert.equal(
    isFileAccessAuthorized({ sessionUserId: 'buyer-1', fileOrderOwnerId: 'buyer-2' }),
    false
  );
  assert.equal(
    isFileAccessAuthorized({ sessionUserId: null, fileOrderOwnerId: 'buyer-2' }),
    false
  );
  assert.equal(
    isFileAccessAuthorized({ sessionUserId: 'buyer-1', fileOrderOwnerId: null }),
    false
  );
});

test('a buyer with no deliveries gets empty child and legacy lists', () => {
  const deliveries = buildBuyerDeliveries({
    orders: [order()],
    items: [],
    children: [],
    files: [],
    products: [],
    nowIso: NOW,
  });
  assert.equal(deliveries.length, 1);
  assert.deepEqual(deliveries[0].children, []);
  assert.deepEqual(deliveries[0].legacyFiles, []);
});

test('legacy single-file orders remain compatible', () => {
  const deliveries = buildBuyerDeliveries({
    orders: [order({ fulfillment_status: 'delivered' })],
    items: [item({ child_order_id: null })],
    children: [],
    files: [file({ child_order_id: null, delivery_type_id: null })],
    products: [{ id: 'product-1', delivery_type_id: null }],
    nowIso: NOW,
  });

  assert.deepEqual(deliveries[0].children, []);
  assert.equal(deliveries[0].legacyFiles.length, 1);
  assert.equal(deliveries[0].legacyFiles[0].downloadable, true);
});

test('an expired signed URL is retried with a freshly requested URL', async () => {
  let requested = 0;
  const fetched: string[] = [];

  const result = await fetchWithFreshSignedUrl({
    requestSignedUrl: async () => ({
      signedUrl: `url-${++requested}`,
      fileName: `file-${requested}.xlsx`,
    }),
    fetchBlob: async (url) => {
      fetched.push(url);
      return url === 'url-2' ? new Blob(['ok']) : null;
    },
  });

  assert.equal(requested, 2);
  assert.deepEqual(fetched, ['url-1', 'url-2']);
  assert.equal(result?.fileName, 'file-2.xlsx');
});

test('download retry gives up after the attempt limit', async () => {
  let requested = 0;
  const result = await fetchWithFreshSignedUrl({
    requestSignedUrl: async () => ({ signedUrl: `u${++requested}`, fileName: 'x.xlsx' }),
    fetchBlob: async () => null,
  });

  assert.equal(result, null);
  assert.equal(requested, 2);
});

test('status mapping distinguishes Pending, Processing, Delivered, Failed and Refunded', () => {
  assert.equal(childDeliveryState('pending_delivery', 0), 'Pending');
  assert.equal(childDeliveryState('pending_delivery', 2), 'Processing');
  assert.equal(childDeliveryState('delivered', 0), 'Delivered');
  assert.equal(childDeliveryState('replaced', 0), 'Delivered');
  assert.equal(childDeliveryState('flagged', 0), 'Failed');
  assert.equal(childDeliveryState('refunded', 0), 'Refunded');
});
