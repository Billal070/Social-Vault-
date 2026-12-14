import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFinalizedTransactionHistory,
  type HistoryOrderInput,
  type LedgerTxInput,
} from './transaction-history.ts';

function tx(overrides: Partial<LedgerTxInput>): LedgerTxInput {
  return {
    id: 'tx-1',
    publicReference: 'TXN-AAAAAAAAAA',
    type: 'order_purchase',
    amountUsd: -50,
    note: 'Purchase: Facebook USA 00 Friend × 2 | Order: FB-ABC123',
    orderId: 'order-1',
    createdAt: '2026-03-01T10:00:00.000Z',
    ...overrides,
  };
}

function order(overrides: Partial<HistoryOrderInput> = {}): HistoryOrderInput {
  return {
    id: 'order-1',
    publicOrderReference: 'FB-ABC123',
    fulfillmentStatus: 'delivered',
    items: [{ productTitle: 'Facebook USA 00 Friend', quantity: 2, refundedQuantity: 0 }],
    ...overrides,
  };
}

test('a completed purchase is one entry with its stable TXN reference', () => {
  const entries = buildFinalizedTransactionHistory({
    walletTransactions: [tx({})],
    orders: [order()],
  });

  assert.equal(entries.length, 1);
  assert.equal(entries[0].status, 'Completed');
  assert.equal(entries[0].publicReference, 'TXN-AAAAAAAAAA');
  assert.equal(entries[0].netChargeUsd, 50);
  assert.match(entries[0].description, /FB-ABC123/);
});

test('a fully refunded purchase is ONE consolidated entry, not a purchase + refund pair', () => {
  const entries = buildFinalizedTransactionHistory({
    walletTransactions: [
      tx({}),
      tx({
        id: 'tx-2',
        publicReference: 'TXN-BBBBBBBBBB',
        type: 'order_refund',
        amountUsd: 50,
        note: 'Cancelled & Refunded: Facebook USA 00 Friend × 2 | Order: FB-ABC123',
        createdAt: '2026-03-02T10:00:00.000Z',
      }),
    ],
    orders: [
      order({
        fulfillmentStatus: 'refunded',
        items: [{ productTitle: 'Facebook USA 00 Friend', quantity: 2, refundedQuantity: 2 }],
      }),
    ],
  });

  assert.equal(entries.length, 1);
  assert.equal(entries[0].status, 'Refunded');
  assert.equal(entries[0].originalPaidUsd, 50);
  assert.equal(entries[0].returnedUsd, 50);
  assert.equal(entries[0].netChargeUsd, 0);
  // The original purchase TXN stays canonical.
  assert.equal(entries[0].publicReference, 'TXN-AAAAAAAAAA');
});

test('a partially refunded checkout is one entry with paid, returned and net amounts', () => {
  const entries = buildFinalizedTransactionHistory({
    walletTransactions: [
      tx({ note: 'Purchase: Facebook USA 00 Friend × 2, Instagram × 1 | Order: SV-XXXXXXXXXX' }),
      tx({
        id: 'tx-2',
        type: 'order_refund',
        amountUsd: 20,
        note: 'Cancelled & Refunded: Instagram × 1 | Order: SV-XXXXXXXXXX',
      }),
    ],
    orders: [
      order({
        publicOrderReference: 'SV-XXXXXXXXXX',
        items: [
          { productTitle: 'Facebook USA 00 Friend', quantity: 2, refundedQuantity: 0 },
          { productTitle: 'Instagram', quantity: 1, refundedQuantity: 1 },
        ],
      }),
    ],
  });

  assert.equal(entries.length, 1);
  assert.equal(entries[0].status, 'Partially Refunded');
  assert.equal(entries[0].originalPaidUsd, 50);
  assert.equal(entries[0].returnedUsd, 20);
  assert.equal(entries[0].netChargeUsd, 30);
  assert.match(entries[0].description, /Instagram × 1 refunded/);
});

test('a pending purchase is not shown as completed history', () => {
  const entries = buildFinalizedTransactionHistory({
    walletTransactions: [tx({})],
    orders: [order({ fulfillmentStatus: 'pending_delivery' })],
  });
  assert.equal(entries.length, 0);
});

test('deposits and adjustments keep their own entries', () => {
  const entries = buildFinalizedTransactionHistory({
    walletTransactions: [
      tx({
        id: 'dep',
        publicReference: 'TXN-CCCCCCCCCC',
        type: 'crypto_deposit',
        amountUsd: 100,
        note: 'USDT deposit approved',
        orderId: null,
        createdAt: '2026-03-01T09:00:00.000Z',
      }),
      tx({
        id: 'adj',
        publicReference: 'TXN-DDDDDDDDDD',
        type: 'owner_adjustment',
        amountUsd: -5,
        note: 'Manual correction',
        orderId: null,
        createdAt: '2026-03-01T11:00:00.000Z',
      }),
    ],
    orders: [],
  });

  assert.deepEqual(
    entries.map((entry) => [entry.kind, entry.publicReference, entry.description]),
    [
      ['adjustment', 'TXN-DDDDDDDDDD', 'Manual correction'],
      ['deposit', 'TXN-CCCCCCCCCC', 'USDT deposit approved'],
    ]
  );
});
