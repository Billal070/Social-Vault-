'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Receipt, Search } from 'lucide-react';
import { useVaultStore } from '@/store/use-vault-store';
import { formatUsd } from '@/lib/marketplace-logic';
import {
  listFinalizedTransactionHistory,
  type FinalizedHistoryEntry,
} from '@/services/wallet-service';
import { Input } from '@/components/ui/input';

type LedgerFilter = 'all' | 'purchases' | 'deposits' | 'adjustments';

const FILTERS: { label: string; value: LedgerFilter }[] = [
  { label: 'All', value: 'all' },
  { label: 'Purchases', value: 'purchases' },
  { label: 'Deposits', value: 'deposits' },
  { label: 'Adjustments', value: 'adjustments' },
];

function matchesFilter(entry: FinalizedHistoryEntry, filter: LedgerFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'purchases') return entry.kind === 'purchase';
  if (filter === 'deposits') return entry.kind === 'deposit';
  return entry.kind === 'adjustment';
}

function statusTone(status: FinalizedHistoryEntry['status']): string {
  switch (status) {
    case 'Completed':
      return 'border-sv-secondary/40 bg-sv-secondary/10 text-sv-secondary';
    case 'Refunded':
      return 'border-sv-outline-variant bg-sv-surface-low text-sv-on-surface-variant';
    case 'Partially Refunded':
      return 'border-sv-primary/40 bg-sv-primary-container/15 text-sv-primary';
    case 'Cancelled':
      return 'border-sv-outline-variant bg-sv-surface-low text-sv-on-surface-variant';
    default:
      return 'border-sv-outline-variant bg-sv-surface-low text-sv-on-surface-variant';
  }
}

export default function WalletTransactionsPage() {
  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);
  const [typeFilter, setTypeFilter] = useState<LedgerFilter>('all');
  const [query, setQuery] = useState('');

  const { data: transactions = [], isPending } = useQuery({
    queryKey: ['buyer-finalized-transactions'],
    queryFn: listFinalizedTransactionHistory,
    enabled: isAuthenticated,
    staleTime: 10_000,
  });

  const filtered = transactions.filter((entry) => {
    if (!matchesFilter(entry, typeFilter)) return false;
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      entry.description.toLowerCase().includes(q) ||
      entry.publicReference.toLowerCase().includes(q) ||
      (entry.orderReference ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <div className="mb-2 flex items-center gap-1.5 text-xs text-sv-on-surface-variant">
          <Link href="/wallet" className="hover:text-sv-on-surface">
            Wallet
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-medium text-sv-primary">Transaction History</span>
        </div>
        <h1 className="font-display text-3xl font-bold text-sv-on-surface">
          Wallet Transaction History
        </h1>
        <p className="mt-1 text-sm text-sv-on-surface-variant">
          One finalized entry per purchase, with deposits and adjustments listed separately.
        </p>
      </div>

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setTypeFilter(option.value)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                typeFilter === option.value
                  ? 'border-sv-primary bg-sv-primary-container/15 text-sv-primary'
                  : 'border-sv-outline-variant bg-sv-surface-container text-sv-on-surface-variant hover:text-sv-on-surface'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sv-on-surface-variant" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search TXN, order or description..."
            className="h-9 pl-9 text-xs"
          />
        </div>
      </div>

      {isAuthenticated && isPending ? (
        <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-12 text-center text-sm text-sv-on-surface-variant">
          Loading transaction history…
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-12 text-center">
          <Receipt className="mx-auto h-9 w-9 text-sv-on-surface-variant" />
          <h2 className="mt-3 font-display text-lg font-semibold text-sv-on-surface">
            {transactions.length === 0 ? 'No transactions yet.' : 'No matching transactions.'}
          </h2>
          <p className="mt-1 text-sm text-sv-on-surface-variant">
            {transactions.length === 0
              ? 'Completed purchases, deposits and adjustments will appear here.'
              : 'Try adjusting your filter or search query.'}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-sv-outline-variant bg-sv-surface-container">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-sv-outline-variant bg-sv-surface-low text-xs text-sv-on-surface-variant">
                  <th className="px-6 py-3.5 font-semibold">Transaction ID</th>
                  <th className="px-6 py-3.5 font-semibold">Description</th>
                  <th className="px-6 py-3.5 font-semibold">Status</th>
                  <th className="px-6 py-3.5 font-semibold">Date</th>
                  <th className="px-6 py-3.5 font-semibold text-right">Paid</th>
                  <th className="px-6 py-3.5 font-semibold text-right">Returned</th>
                  <th className="px-6 py-3.5 font-semibold text-right">Net</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sv-outline-variant">
                {filtered.map((entry) => (
                  <tr key={entry.key} className="hover:bg-sv-surface-high/40 transition-colors">
                    <td className="px-6 py-4 font-mono text-xs font-semibold text-sv-primary whitespace-nowrap">
                      {entry.publicReference}
                    </td>
                    <td className="max-w-md px-6 py-4">
                      <p className="text-sv-on-surface">{entry.description}</p>
                      {entry.orderReference && (
                        <p className="font-mono text-[11px] text-sv-on-surface-variant">
                          Order {entry.orderReference}
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold ${statusTone(
                          entry.status
                        )}`}
                      >
                        {entry.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-sv-on-surface-variant tabular-nums whitespace-nowrap">
                      {new Date(entry.createdAt).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-right text-xs tabular-nums whitespace-nowrap">
                      {entry.kind === 'purchase' ? formatUsd(entry.originalPaidUsd) : '—'}
                    </td>
                    <td className="px-6 py-4 text-right text-xs tabular-nums whitespace-nowrap">
                      {entry.kind === 'purchase' && entry.returnedUsd > 0
                        ? `+${formatUsd(entry.returnedUsd)}`
                        : '—'}
                    </td>
                    <td
                      className={`px-6 py-4 text-right font-semibold tabular-nums whitespace-nowrap ${
                        entry.kind === 'purchase'
                          ? 'text-sv-on-surface'
                          : entry.netChargeUsd >= 0
                            ? 'text-sv-secondary'
                            : 'text-sv-on-surface'
                      }`}
                    >
                      {entry.status === 'Cancelled'
                        ? '—'
                        : entry.kind === 'purchase'
                          ? formatUsd(entry.netChargeUsd)
                          : `${entry.netChargeUsd >= 0 ? '+' : '-'}${formatUsd(
                              Math.abs(entry.netChargeUsd)
                            )}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </main>
  );
}
