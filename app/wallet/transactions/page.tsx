'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Receipt, Search } from 'lucide-react';
import { useVaultStore } from '@/store/use-vault-store';
import { formatUsd } from '@/lib/marketplace-logic';
import { listWalletTransactions, type WalletLedgerEntry } from '@/services/wallet-service';
import { Input } from '@/components/ui/input';

type LedgerFilter = 'all' | WalletLedgerEntry['type'];

const FILTERS: { label: string; value: LedgerFilter }[] = [
  { label: 'All', value: 'all' },
  { label: 'Deposits', value: 'crypto_deposit' },
  { label: 'Purchases', value: 'order_purchase' },
  { label: 'Refunds', value: 'dispute_refund' },
  { label: 'Adjustments', value: 'owner_adjustment' },
];

function typeLabel(type: WalletLedgerEntry['type']): string {
  switch (type) {
    case 'crypto_deposit':
      return 'Crypto Deposit';
    case 'order_purchase':
      return 'Order Purchase';
    case 'dispute_refund':
      return 'Refund';
    case 'owner_adjustment':
      return 'Adjustment';
    default:
      return type;
  }
}

export default function WalletTransactionsPage() {
  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);
  const [typeFilter, setTypeFilter] = useState<LedgerFilter>('all');
  const [query, setQuery] = useState('');

  const { data: transactions = [], isPending } = useQuery({
    queryKey: ['buyer-transactions'],
    queryFn: () => listWalletTransactions(100),
    enabled: isAuthenticated,
    staleTime: 10_000,
  });

  const filtered = transactions.filter((txn) => {
    if (typeFilter !== 'all' && txn.type !== typeFilter) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return (
        txn.note.toLowerCase().includes(q) ||
        txn.publicReference.toLowerCase().includes(q) ||
        txn.reference.toLowerCase().includes(q)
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
            placeholder="Search reference or transaction ID..."
            className="h-9 pl-9 text-xs"
          />
        </div>
      </div>

      {isAuthenticated && isPending ? (
        <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-12 text-center text-sm text-sv-on-surface-variant">
          Loading wallet ledger…
        </div>
      ) : filtered.length === 0 ? (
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
                  <th className="px-6 py-3.5 font-semibold">Type</th>
                  <th className="px-6 py-3.5 font-semibold">Date</th>
                  <th className="px-6 py-3.5 font-semibold text-right">Amount</th>
                  <th className="px-6 py-3.5 font-semibold text-right">Balance After</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sv-outline-variant">
                {filtered.map((txn) => (
                  <tr key={txn.id} className="hover:bg-sv-surface-high/40 transition-colors">
                    <td className="px-6 py-4 font-mono text-xs font-semibold text-sv-primary whitespace-nowrap">
                      {txn.publicReference}
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-medium text-sv-on-surface">
                        {txn.note || typeLabel(txn.type)}
                      </p>
                      {txn.type !== 'order_purchase' && (
                        <p className="font-mono text-[11px] text-sv-on-surface-variant">
                          Ref: {txn.reference}
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-4 text-xs text-sv-on-surface-variant">
                      {typeLabel(txn.type)}
                    </td>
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
