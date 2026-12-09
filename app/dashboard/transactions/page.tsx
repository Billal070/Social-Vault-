'use client';

import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { useVaultStore } from '@/store/use-vault-store';
import { formatUsd } from '@/lib/marketplace-logic';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { Input } from '@/components/ui/input';

export default function DashboardTransactionsPage() {
  const transactions = useVaultStore((s) => s.transactions);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'deposit' | 'purchase' | 'refund'>('all');

  const filtered = transactions.filter((t) => {
    const matchType = typeFilter === 'all' || t.type === typeFilter;
    const q = query.trim().toLowerCase();
    const matchSearch =
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.id.toLowerCase().includes(q) ||
      t.referenceId.toLowerCase().includes(q);
    return matchType && matchSearch;
  });

  return (
    <DashboardShell
      title="Transactions"
      subtitle="Full ledger of USD wallet deposits, order purchases, and refunds."
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sv-on-surface-variant" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search reference or transaction ID..."
            className="pl-9"
          />
        </div>
        <div className="flex gap-1.5">
          {(['all', 'deposit', 'purchase', 'refund'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium capitalize cursor-pointer ${
                typeFilter === t
                  ? 'border-sv-primary bg-sv-primary-container/20 text-sv-primary'
                  : 'border-sv-outline-variant bg-sv-surface-container text-sv-on-surface-variant'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-12 text-center">
          <p className="font-display text-lg font-semibold text-sv-on-surface">
            {transactions.length === 0 ? 'No transactions yet.' : 'No matching transactions.'}
          </p>
          <p className="mt-1 text-sm text-sv-on-surface-variant">
            {transactions.length === 0
              ? 'Wallet deposits, order purchases, and account refunds will appear here.'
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
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3 text-right">Amount</th>
                  <th className="px-6 py-3 text-right">Balance After</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sv-outline-variant">
                {filtered.map((txn) => (
                  <tr key={txn.id} className="hover:bg-sv-surface-low/50">
                    <td className="px-6 py-3.5 font-mono text-xs font-semibold text-sv-primary">
                      {txn.id}
                    </td>
                    <td className="px-6 py-3.5">
                      <p className="font-medium text-sv-on-surface">{txn.title}</p>
                      <p className="text-xs text-sv-on-surface-variant">
                        {txn.method} · Ref {txn.referenceId}
                      </p>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-sv-on-surface-variant tabular-nums">
                      {new Date(txn.createdAt).toLocaleString()}
                    </td>
                    <td
                      className={`px-6 py-3.5 text-right font-mono font-semibold tabular-nums ${
                        txn.amountUsd >= 0 ? 'text-sv-secondary' : 'text-sv-on-surface'
                      }`}
                    >
                      {txn.amountUsd >= 0 ? '+' : '-'}
                      {formatUsd(Math.abs(txn.amountUsd))}
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono text-xs text-sv-on-surface-variant tabular-nums">
                      {formatUsd(txn.balanceAfterUsd)}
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
