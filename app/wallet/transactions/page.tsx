'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ChevronRight, Receipt, Search } from 'lucide-react';
import { useVaultStore } from '@/store/use-vault-store';
import { formatUsd } from '@/lib/marketplace-logic';
import type { TransactionType } from '@/types';
import { Input } from '@/components/ui/input';

export default function WalletTransactionsPage() {
  const transactions = useVaultStore((s) => s.transactions);
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [query, setQuery] = useState('');

  const filtered = transactions.filter((t) => {
    if (typeFilter !== 'all' && t.type !== typeFilter) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return (
        t.title.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q) ||
        t.referenceId.toLowerCase().includes(q)
      );
    }
    return true;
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
          Complete USD wallet ledger across approved deposits, order purchases, and account refunds.
        </p>
      </div>

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-2">
          {(['all', 'deposit', 'purchase', 'refund'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold capitalize transition-colors cursor-pointer ${
                typeFilter === t
                  ? 'border-sv-primary bg-sv-primary-container/15 text-sv-primary'
                  : 'border-sv-outline-variant bg-sv-surface-container text-sv-on-surface-variant hover:text-sv-on-surface'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sv-on-surface-variant" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search TXN or Order ID..."
            className="h-9 pl-9 text-xs"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-12 text-center">
          <Receipt className="mx-auto h-9 w-9 text-sv-on-surface-variant" />
          <h2 className="mt-3 font-display text-lg font-semibold text-sv-on-surface">
            {transactions.length === 0 ? 'No transactions yet.' : 'No matching transactions.'}
          </h2>
          <p className="mt-1 text-sm text-sv-on-surface-variant">
            {transactions.length === 0
              ? 'Approved deposits, purchases, and refunds will appear here once account activity begins.'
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
                  <th className="px-6 py-3.5 font-semibold">Method</th>
                  <th className="px-6 py-3.5 font-semibold">Date</th>
                  <th className="px-6 py-3.5 font-semibold text-right">Amount</th>
                  <th className="px-6 py-3.5 font-semibold text-right">Balance After</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sv-outline-variant">
                {filtered.map((txn) => (
                  <tr key={txn.id} className="hover:bg-sv-surface-high/40 transition-colors">
                    <td className="px-6 py-4 font-mono text-xs font-semibold text-sv-primary whitespace-nowrap">
                      {txn.id}
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-medium text-sv-on-surface">{txn.title}</p>
                      <p className="font-mono text-[11px] text-sv-on-surface-variant">
                        Ref: {txn.referenceId}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-xs text-sv-on-surface-variant">{txn.method}</td>
                    <td className="px-6 py-4 text-xs text-sv-on-surface-variant tabular-nums whitespace-nowrap">
                      {new Date(txn.createdAt).toLocaleString()}
                    </td>
                    <td
                      className={`px-6 py-4 text-right font-semibold tabular-nums whitespace-nowrap ${
                        txn.amountUsd >= 0 ? 'text-sv-secondary' : 'text-sv-on-surface'
                      }`}
                    >
                      {txn.amountUsd >= 0 ? '+' : ''}
                      {formatUsd(txn.amountUsd)}
                    </td>
                    <td className="px-6 py-4 text-right text-xs text-sv-on-surface-variant tabular-nums whitespace-nowrap">
                      {formatUsd(txn.balanceAfterUsd)}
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
