/**
 * Buyer-facing transaction history projection.
 *
 * The internal wallet ledger keeps every immutable debit/credit. This pure
 * helper groups them by checkout and shows ONE final entry per purchase.
 */

import { formatUsd } from '@/lib/marketplace-logic';

export type LedgerType =
  | 'crypto_deposit'
  | 'order_purchase'
  | 'order_refund'
  | 'dispute_refund'
  | 'owner_adjustment'
  | string;

export interface LedgerTxInput {
  id: string;
  publicReference: string;
  type: LedgerType;
  amountUsd: number;
  note: string;
  orderId: string | null;
  createdAt: string;
}

export interface HistoryOrderInput {
  id: string;
  publicOrderReference: string;
  fulfillmentStatus: string;
  items: Array<{
    productTitle: string;
    quantity: number;
    refundedQuantity: number;
  }>;
}

export interface DepositCancellationInput {
  id: string;
  publicReference: string;
  usd: number;
  asset: string;
  network: string;
  methodType: 'crypto' | 'binance_pay';
  cancelledAt: string;
}

export type HistoryStatus = 'Completed' | 'Refunded' | 'Partially Refunded' | 'Cancelled';

export interface FinalizedHistoryEntry {
  key: string;
  publicReference: string;
  kind: 'purchase' | 'deposit' | 'adjustment';
  status: HistoryStatus | 'Recorded';
  description: string;
  originalPaidUsd: number;
  returnedUsd: number;
  netChargeUsd: number;
  orderReference: string | null;
  createdAt: string;
}

const PURCHASE_TYPES = new Set(['order_purchase', 'order_refund', 'dispute_refund']);

function uniqueProductLabels(
  order: HistoryOrderInput | undefined,
  onlyRefunded: boolean
): string[] {
  if (!order) return [];
  return order.items
    .filter((item) => (onlyRefunded ? item.refundedQuantity > 0 : true))
    .map((item) => `${item.productTitle} × ${item.quantity}`);
}

export function buildFinalizedTransactionHistory(input: {
  walletTransactions: LedgerTxInput[];
  orders: HistoryOrderInput[];
  depositCancellations?: DepositCancellationInput[];
}): FinalizedHistoryEntry[] {
  const ordersById = new Map(input.orders.map((order) => [order.id, order]));
  const purchaseGroups = new Map<string, LedgerTxInput[]>();
  const standalone: FinalizedHistoryEntry[] = [];

  for (const tx of input.walletTransactions) {
    if (tx.orderId && PURCHASE_TYPES.has(tx.type)) {
      const group = purchaseGroups.get(tx.orderId) ?? [];
      group.push(tx);
      purchaseGroups.set(tx.orderId, group);
      continue;
    }

    standalone.push({
      key: tx.id,
      publicReference: tx.publicReference,
      kind: tx.type === 'crypto_deposit' ? 'deposit' : 'adjustment',
      status: 'Recorded',
      description: tx.note || tx.type.replace(/_/g, ' '),
      originalPaidUsd: 0,
      returnedUsd: 0,
      netChargeUsd: tx.amountUsd,
      orderReference: null,
      createdAt: tx.createdAt,
    });
  }

  const purchases: FinalizedHistoryEntry[] = [];

  for (const cancellation of input.depositCancellations ?? []) {
    const methodLabel =
      cancellation.methodType === 'binance_pay'
        ? 'Binance Pay'
        : [cancellation.asset, cancellation.network].filter(Boolean).join(' · ');
    standalone.push({
      key: `deposit-cancellation-${cancellation.id}`,
      publicReference: cancellation.publicReference,
      kind: 'deposit',
      status: 'Cancelled',
      description: `Deposit Cancelled · ${methodLabel} · ${formatUsd(cancellation.usd)}`,
      originalPaidUsd: 0,
      returnedUsd: 0,
      netChargeUsd: 0,
      orderReference: null,
      createdAt: cancellation.cancelledAt,
    });
  }

  for (const [orderId, group] of purchaseGroups.entries()) {
    const purchase = group.find((tx) => tx.type === 'order_purchase');
    const refunds = group.filter(
      (tx) => (tx.type === 'order_refund' || tx.type === 'dispute_refund') && tx.amountUsd > 0
    );
    const order = ordersById.get(orderId);

    // Pending/processing purchases stay in Order History, not completed
    // Transaction History.
    if (
      refunds.length === 0 &&
      order?.fulfillmentStatus === 'pending_delivery'
    ) {
      continue;
    }

    const originalPaidUsd = Math.abs(purchase?.amountUsd ?? 0);
    const returnedUsd = refunds.reduce((sum, tx) => sum + Math.abs(tx.amountUsd), 0);
    const netChargeUsd = Math.max(0, originalPaidUsd - returnedUsd);

    // Net-based so dispute refunds (which do not change order-item refund
    // counters) are also represented correctly.
    const status: HistoryStatus =
      returnedUsd > 0 && netChargeUsd === 0
        ? 'Refunded'
        : returnedUsd > 0
          ? 'Partially Refunded'
          : 'Completed';

    const refundLabels = uniqueProductLabels(order, true);
    const description =
      status === 'Completed'
        ? (purchase?.note ?? 'Purchase')
        : status === 'Refunded'
          ? (refunds.find((tx) => tx.note)?.note ??
            `Cancelled & Refunded: ${uniqueProductLabels(order, true).join(', ')} | Order: ${
              order?.publicOrderReference ?? ''
            }`)
          : `${purchase?.note ?? 'Purchase'}${
              refundLabels.length > 0 ? ` | ${refundLabels.join(', ')} refunded` : ''
            }`;

    purchases.push({
      key: `purchase-${orderId}`,
      publicReference: purchase?.publicReference ?? refunds[0]?.publicReference ?? orderId,
      kind: 'purchase',
      status,
      description,
      originalPaidUsd,
      returnedUsd,
      netChargeUsd,
      orderReference: order?.publicOrderReference ?? null,
      createdAt: purchase?.createdAt ?? refunds[0]?.createdAt ?? new Date(0).toISOString(),
    });
  }

  return [...purchases, ...standalone].sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
  );
}
