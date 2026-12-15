'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowDownLeft,
  ArrowUpRight,
  History,
  Info,
  Lock,
  PlusCircle,
  Wallet,
} from 'lucide-react';
import { useVaultStore } from '@/store/use-vault-store';
import { useMounted } from '@/hooks/use-mounted';
import { useT } from '@/hooks/use-t';
import { formatUsd } from '@/lib/marketplace-logic';
import {
  getWalletSummary,
  listDepositRequests,
  listWalletTransactions,
} from '@/services/wallet-service';
import { Button } from '@/components/ui/button';

const PENDING_DEPOSIT_STATUSES = ['pending_review', 'flagged'];

function depositStatusLabel(status: string): string {
  switch (status) {
    case 'pending_review':
      return 'Under review';
    case 'approved':
      return 'Approved';
    case 'rejected':
      return 'Rejected';
    case 'flagged':
      return 'Flagged';
    case 'cancelled':
      return 'Cancelled';
    default:
      return status.replace('_', ' ');
  }
}

export default function WalletOverviewPage() {
  const { t } = useT();
  const mounted = useMounted();
  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);
  const signedIn = mounted && isAuthenticated;

  const walletQuery = useQuery({
    queryKey: ['buyer-wallet'],
    queryFn: () => getWalletSummary(),
    enabled: signedIn,
    staleTime: 10_000,
  });
  const depositsQuery = useQuery({
    queryKey: ['buyer-deposits'],
    queryFn: () => listDepositRequests(50),
    enabled: signedIn,
    staleTime: 10_000,
  });
  const transactionsQuery = useQuery({
    queryKey: ['buyer-transactions'],
    queryFn: () => listWalletTransactions(50),
    enabled: signedIn,
    staleTime: 10_000,
  });

  const walletAvailableUsd = walletQuery.data?.balanceUsd ?? 0;
  const deposits = depositsQuery.data ?? [];
  const transactions = transactionsQuery.data ?? [];
  const pendingDepositsCount = deposits.filter((dep) =>
    PENDING_DEPOSIT_STATUSES.includes(dep.status),
  ).length;

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold text-sv-on-surface">
            {t('wallet_title')}
          </h1>
          <p className="mt-1 text-sm text-sv-on-surface-variant">
            Manage your USD wallet balance, deposit requests, and transaction history.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button asChild>
            <Link href="/wallet/deposit">
              <PlusCircle className="h-4 w-4" />
              Crypto Deposit
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/wallet/deposits">Deposit History</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/wallet/transactions">Transactions</Link>
          </Button>
        </div>
      </div>

      {!signedIn && (
        <div className="flex items-start gap-3 rounded-xl border border-sv-outline-variant bg-sv-surface-container p-4 text-sm">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-sv-primary" />
          <p className="text-sv-on-surface-variant">
            Sign in to view your USD balance, deposits, and transactions.
          </p>
        </div>
      )}

      {/* KPI Balance Cards */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-sv-on-surface-variant">
              {t('wallet_available')}
            </span>
            <Wallet className="h-5 w-5 text-sv-secondary" />
          </div>
          <p className="font-display text-3xl font-bold text-sv-secondary tabular-nums">
            {signedIn ? formatUsd(walletAvailableUsd) : '—'}
          </p>
          <p className="text-xs text-sv-on-surface-variant">
            {signedIn
              ? 'USD currency only · Ready for checkout'
              : 'Wallet balance unavailable until signed in'}
          </p>
        </div>

        <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-sv-on-surface-variant">
              {t('wallet_reserved')}
            </span>
            <Lock className="h-5 w-5 text-sv-primary" />
          </div>
          <p className="font-display text-3xl font-bold text-sv-on-surface tabular-nums">
            {signedIn ? formatUsd(0) : '—'}
          </p>
          <p className="text-xs text-sv-on-surface-variant">
            Funds reserved for orders currently in progress
          </p>
        </div>

        <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-sv-on-surface-variant">
              Pending Deposits
            </span>
            <History className="h-5 w-5 text-sv-tertiary" />
          </div>
          <p className="font-display text-3xl font-bold text-sv-on-surface tabular-nums">
            {pendingDepositsCount}
          </p>
          <p className="text-xs text-sv-on-surface-variant">
            Deposit requests currently awaiting confirmation
          </p>
        </div>
      </section>

      {/* Two-Column Recent Activity */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent Deposits */}
        <div className="overflow-hidden rounded-xl border border-sv-outline-variant bg-sv-surface-container">
          <div className="flex items-center justify-between border-b border-sv-outline-variant px-6 py-4">
            <h2 className="font-display text-base font-semibold text-sv-on-surface">
              Recent Crypto Deposits
            </h2>
            <Link
              href="/wallet/deposits"
              className="text-xs font-semibold text-sv-primary hover:underline"
            >
              All Deposits
            </Link>
          </div>
          {!signedIn || deposits.length === 0 ? (
            <div className="px-6 py-10 text-center">
              <p className="text-sm font-medium text-sv-on-surface">No deposits yet.</p>
              <p className="mt-1 text-xs text-sv-on-surface-variant">
                Your wallet deposit records will appear here after you submit a deposit request.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-sv-outline-variant">
              {deposits.slice(0, 4).map((dep) => {
                const isCancelled = dep.status === 'cancelled';
                return (
                  <div key={dep.id} className="flex items-center justify-between gap-4 px-6 py-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-sv-on-surface">
                          {(dep.reference ?? dep.id.slice(0, 8)).toUpperCase().slice(0, 12)}
                        </span>
                        <span
                          className={`text-xs font-medium ${
                            isCancelled ? 'text-sv-on-surface-variant' : 'text-sv-primary'
                          }`}
                        >
                          {depositStatusLabel(dep.status)}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-sv-on-surface-variant">
                        {dep.cryptoAsset} · {dep.network}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p
                        className={`text-sm font-semibold tabular-nums ${
                          isCancelled ? 'text-sv-on-surface-variant' : 'text-sv-secondary'
                        }`}
                      >
                        {isCancelled
                          ? '—'
                          : `+${formatUsd(dep.approvedUsd ?? dep.expectedUsd)}`}
                      </p>
                      <p className="text-[11px] text-sv-on-surface-variant tabular-nums">
                        {isCancelled
                          ? `${formatUsd(dep.expectedUsd)} not charged`
                          : `Sent ${formatUsd(dep.expectedUsd)}`}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Transactions */}
        <div className="overflow-hidden rounded-xl border border-sv-outline-variant bg-sv-surface-container">
          <div className="flex items-center justify-between border-b border-sv-outline-variant px-6 py-4">
            <h2 className="font-display text-base font-semibold text-sv-on-surface">
              Recent Wallet Transactions
            </h2>
            <Link
              href="/wallet/transactions"
              className="text-xs font-semibold text-sv-primary hover:underline"
            >
              Full Ledger
            </Link>
          </div>
          {!signedIn || transactions.length === 0 ? (
            <div className="px-6 py-10 text-center">
              <p className="text-sm font-medium text-sv-on-surface">No transactions yet.</p>
              <p className="mt-1 text-xs text-sv-on-surface-variant">
                Approved deposits, order purchases, and account refunds will appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-sv-outline-variant">
              {transactions.slice(0, 4).map((txn) => (
                <div key={txn.id} className="flex items-center justify-between gap-4 px-6 py-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                        txn.amountUsd >= 0
                          ? 'border-sv-secondary/30 bg-sv-secondary/10 text-sv-secondary'
                          : 'border-sv-outline-variant bg-sv-surface-low text-sv-on-surface-variant'
                      }`}
                    >
                      {txn.amountUsd >= 0 ? (
                        <ArrowDownLeft className="h-4 w-4" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-sv-on-surface">
                        {txn.note || txn.type.replace('_', ' ')}
                      </p>
                      <p className="text-xs text-sv-on-surface-variant">
                        {txn.reference} · {new Date(txn.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 text-sm font-semibold tabular-nums ${
                      txn.amountUsd >= 0 ? 'text-sv-secondary' : 'text-sv-on-surface'
                    }`}
                  >
                    {txn.amountUsd >= 0 ? '+' : ''}
                    {formatUsd(txn.amountUsd)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
