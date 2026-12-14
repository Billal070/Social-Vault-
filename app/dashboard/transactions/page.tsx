'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { useVaultStore } from '@/store/use-vault-store';
import { formatUsd } from '@/lib/marketplace-logic';
import {
  listFinalizedTransactionHistory,
  type FinalizedHistoryEntry,
} from '@/services/wallet-service';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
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

export default function DashboardTransactionsPage() {
  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<LedgerFilter>('all');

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
    <DashboardShell
      title="Transactions"
      subtitle="One finalized entry per purchase, plus deposits and wallet adjustments."
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sv-on-surface-variant" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search TXN, order or description..."
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setTypeFilter(option.value)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                typeFilter === option.value
                  ? 'border-sv-primary bg-sv-primary-container/20 text-sv-primary'
                  : 'border-sv-outline-variant bg-sv-surface-container text-sv-on-surface-variant'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {isAuthenticated && isPending ? (
        <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-12 text-center text-sm text-sv-on-surface-variant">
          Loading transaction history…
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-12 text-center">
          <p className="font-display text-lg font-semibold text-sv-on-surface">
            {transactions.length === 0 ? 'No transactions yet.' : 'No matching transactions.'}
          </p>
          <p className="mt-1 text-sm text-sv-on-surface-variant">
            {transactions.length === 0
              ? 'Completed purchases, deposits and adjustments will appear here.'
              : 'Try adjusting your filter or search query.'}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-sv-outline-variant bg-sv-surface-container">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-sv-outline-variant bg-sv-surface-low font-mono text-[11px] uppercase tracking-wider text-sv-on-surface-variant">
                <tr>
                  <th className="px-6 py-3">Transaction ID</th>
                  <th className="px-6 py-3">Description</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3 text-right">Net</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sv-outline-variant">
                {filtered.map((entry) => (
                  <tr key={entry.key} className="hover:bg-sv-surface-low/50">
                    <td className="px-6 py-3.5 font-mono text-xs font-semibold text-sv-primary whitespace-nowrap">
                      {entry.publicReference}
                    </td>
                    <td className="max-w-md px-6 py-3.5">
                      <p className="font-medium text-sv-on-surface">{entry.description}</p>
                      {entry.orderReference && (
                        <p className="font-mono text-[11px] text-sv-on-surface-variant">
                          Order {entry.orderReference}
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-3.5 text-xs text-sv-on-surface-variant whitespace-nowrap">
                      {entry.status}
                    </td>
                    <td className="px-6 py-3.5 text-xs text-sv-on-surface-variant tabular-nums whitespace-nowrap">
                      {new Date(entry.createdAt).toLocaleString()}
                    </td>
                    <td
                      className={`px-6 py-3.5 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                        entry.kind === 'purchase'
                          ? 'text-sv-on-surface'
                          : entry.netChargeUsd >= 0
                            ? 'text-sv-secondary'
                            : 'text-sv-on-surface'
                      }`}
                    >
                      {entry.kind === 'purchase'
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
    </DashboardShell>
  );
}
