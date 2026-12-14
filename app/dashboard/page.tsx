'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowDownLeft,
  ArrowRight,
  Eye,
  LifeBuoy,
  ShoppingBag,
  ShoppingCart,
  Wallet,
} from 'lucide-react';
import { useVaultStore } from '@/store/use-vault-store';
import { useMounted } from '@/hooks/use-mounted';
import { useWalletBalance } from '@/hooks/use-wallet-balance';
import { formatUsd } from '@/lib/marketplace-logic';
import { listOrders } from '@/services/order-service';
import {
  listDepositRequests,
  listWalletTransactions,
} from '@/services/wallet-service';
import {
  isTerminalTicketStatus,
  listMyTickets,
  TICKET_STATUS_LABELS,
} from '@/services/support-service';
import { DownloadFileButton } from '@/components/orders/download-file-button';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { Button } from '@/components/ui/button';

export default function DashboardOverviewPage() {
  const mounted = useMounted();

  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);
  const { balanceUsd: walletAvailableUsd } = useWalletBalance();

  const signedIn = mounted && isAuthenticated;

  const ordersQuery = useQuery({
    queryKey: ['buyer-orders'],
    queryFn: () => listOrders(50),
    enabled: signedIn,
    staleTime: 15_000,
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
  const ticketsQuery = useQuery({
    queryKey: ['buyer-support-tickets'],
    queryFn: () => listMyTickets(50),
    enabled: signedIn,
    staleTime: 15_000,
  });

  const orders = ordersQuery.data ?? [];
  const deposits = depositsQuery.data ?? [];
  const transactions = transactionsQuery.data ?? [];
  const tickets = ticketsQuery.data ?? [];

  const deliveredCount = orders.filter((o) => o.status === 'Delivered').length;
  const cancelledCount = orders.filter((o) => o.status === 'Cancelled').length;
  const processingCount = orders.filter(
    (o) => o.status !== 'Delivered' && o.status !== 'Failed' && o.status !== 'Cancelled',
  ).length;
  const activeTickets = tickets.filter(
    (t) => !isTerminalTicketStatus(t.status),
  );
  const latestTicket = activeTickets[0] ?? tickets[0];

  return (
    <DashboardShell
      title="Customer Dashboard"
      subtitle="Manage your orders, downloads, USD wallet, and support requests."
      headerRight={
        signedIn ? (
          <div className="inline-flex items-center gap-2 rounded-lg border border-sv-outline-variant bg-sv-surface-container px-3 py-1.5 text-xs font-medium text-sv-on-surface">
            <span className="h-2 w-2 rounded-full bg-sv-secondary" />
            USD Wallet Active
          </div>
        ) : (
          <Button asChild size="sm" variant="outline">
            <Link href="/auth/sign-in">Sign In</Link>
          </Button>
        )
      }
    >
      {/* Top 3 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* KPI 1: USD Wallet */}
        <div className="flex flex-col justify-between rounded-xl border border-sv-outline-variant bg-sv-surface-container p-5 space-y-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-sv-on-surface-variant">
                USD Wallet Balance
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-sv-secondary tabular-nums">
                {signedIn ? formatUsd(walletAvailableUsd) : '—'}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-sv-secondary/30 bg-sv-secondary/10 text-sv-secondary">
              <Wallet className="h-5 w-5" />
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-sv-outline-variant pt-4">
            <span className="text-xs text-sv-on-surface-variant">
              Reserved:{' '}
              <strong className="text-sv-on-surface tabular-nums">
                {signedIn ? formatUsd(0) : '—'}
              </strong>
            </span>
            <Button asChild size="sm">
              <Link href="/wallet/deposit">Crypto Deposit</Link>
            </Button>
          </div>
        </div>

        {/* KPI 2: Total Orders */}
        <div className="flex flex-col justify-between rounded-xl border border-sv-outline-variant bg-sv-surface-container p-5 space-y-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-sv-on-surface-variant">
                Total Orders
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-sv-on-surface tabular-nums">
                {orders.length}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-sv-outline-variant bg-sv-surface-high text-sv-on-surface-variant">
              <ShoppingBag className="h-5 w-5" />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-sv-outline-variant pt-4 text-xs">
            <span className="inline-flex items-center gap-1.5 text-sv-secondary font-medium">
              <span className="h-1.5 w-1.5 rounded-full bg-sv-secondary" />
              {deliveredCount} Delivered
            </span>
            <span className="inline-flex items-center gap-1.5 text-sv-primary font-medium">
              <span className="h-1.5 w-1.5 rounded-full bg-sv-primary" />
              {processingCount} In Progress
            </span>
            <span className="inline-flex items-center gap-1.5 text-sv-error font-medium">
              <span className="h-1.5 w-1.5 rounded-full bg-sv-error" />
              {cancelledCount} Cancelled
            </span>
          </div>
        </div>

        {/* KPI 3: Active Support Tickets */}
        <div className="flex flex-col justify-between rounded-xl border border-sv-outline-variant bg-sv-surface-container p-5 space-y-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-sv-on-surface-variant">
                Active Support Tickets
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-sv-on-surface tabular-nums">
                {activeTickets.length}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-sv-tertiary/30 bg-sv-tertiary/10 text-sv-tertiary">
              <LifeBuoy className="h-5 w-5" />
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-sv-outline-variant pt-4 text-xs">
            <span className="truncate text-sv-on-surface-variant font-medium">
              {latestTicket
                ? `Ticket #${latestTicket.id.slice(0, 8)} · ${TICKET_STATUS_LABELS[latestTicket.status]}`
                : 'No active tickets'}
            </span>
            <Link
              href="/dashboard/support"
              className="shrink-0 font-semibold text-sv-on-surface hover:text-sv-primary"
            >
              View
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Orders & Delivery Files Table */}
      <div className="overflow-hidden rounded-xl border border-sv-outline-variant bg-sv-surface-container">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sv-outline-variant px-6 py-4">
          <div>
            <h2 className="font-display text-base font-semibold text-sv-on-surface">
              Recent Orders &amp; Delivery Files
            </h2>
            <p className="text-xs text-sv-on-surface-variant">
              View recent orders and download available files when ready.
            </p>
          </div>
          <Link
            href="/dashboard/orders"
            className="inline-flex items-center gap-1 text-xs font-semibold text-sv-primary hover:underline"
          >
            View all orders <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {orders.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-sv-on-surface">No orders yet.</p>
            <p className="mt-1 text-xs text-sv-on-surface-variant">
              Your orders and downloadable files will appear here once you complete a purchase.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-sv-outline-variant bg-sv-surface-low font-mono text-[11px] uppercase tracking-wider text-sv-on-surface-variant">
                <tr>
                  <th className="px-6 py-3">Order ID</th>
                  <th className="px-6 py-3">Product</th>
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Amount</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Delivery File</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sv-outline-variant">
                {orders.slice(0, 5).map((order) => (
                  <tr key={order.id} className="hover:bg-sv-surface-low/60 transition-colors">
                    <td className="whitespace-nowrap px-6 py-4 font-mono text-xs font-semibold text-sv-primary">
                      <Link href={`/orders/${order.publicOrderReference}`} className="hover:underline">
                        #{order.publicOrderReference}
                      </Link>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-semibold text-sv-on-surface">
                        {order.items[0]?.productName}
                      </p>
                      <p className="text-xs text-sv-on-surface-variant">
                        {order.items[0]?.variantName}
                        {order.items.length > 1 ? ` + ${order.items.length - 1} more` : ''}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-xs text-sv-on-surface-variant tabular-nums">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 font-semibold text-sv-on-surface tabular-nums">
                      {formatUsd(order.total)}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <span
                        className={`inline-flex whitespace-nowrap items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium ${
                          order.status === 'Delivered'
                            ? 'border-sv-secondary/30 bg-sv-secondary/10 text-sv-secondary'
                            : order.status === 'Cancelled'
                              ? 'border-sv-error/40 bg-sv-error-container/25 text-sv-error'
                              : 'border-sv-primary/35 bg-sv-primary-container/15 text-sv-primary'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                            order.status === 'Delivered'
                              ? 'bg-sv-secondary'
                              : order.status === 'Cancelled'
                                ? 'bg-sv-error'
                                : 'bg-sv-primary'
                          }`}
                        />
                        {order.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-right">
                      {order.deliveryFile ? (
                        <DownloadFileButton
                          orderId={order.publicOrderReference}
                          file={order.deliveryFile}
                          label="Download .XLSX"
                          className="whitespace-nowrap"
                        />
                      ) : order.status === 'Cancelled' ? (
                        <Button asChild variant="outline" size="sm">
                          <Link href={`/orders/${order.publicOrderReference}`}>
                            <Eye className="h-3.5 w-3.5" />
                            Details
                          </Link>
                        </Button>
                      ) : (
                        <Button asChild variant="outline" size="sm">
                          <Link href={`/orders/${order.publicOrderReference}`}>Track</Link>
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Bottom 2-Column Activity Panels */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent Wallet Transactions */}
        <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-sv-on-surface">
              Recent Wallet Transactions
            </h2>
            <Link
              href="/dashboard/transactions"
              className="text-xs font-semibold text-sv-primary hover:underline"
            >
              Full Ledger
            </Link>
          </div>
          {transactions.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm font-medium text-sv-on-surface">No transactions yet.</p>
              <p className="mt-1 text-xs text-sv-on-surface-variant">
                Wallet deposits, purchases, and refunds will appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-sv-outline-variant">
              {transactions.slice(0, 4).map((txn) => {
                const isCredit = txn.amountUsd >= 0;
                return (
                  <div key={txn.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                          isCredit
                            ? 'border-sv-secondary/30 bg-sv-secondary/10 text-sv-secondary'
                            : 'border-sv-outline-variant bg-sv-surface-low text-sv-on-surface-variant'
                        }`}
                      >
                        {isCredit ? (
                          <ArrowDownLeft className="h-4 w-4" />
                        ) : (
                          <ShoppingCart className="h-4 w-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-sv-on-surface">
                          {txn.note || txn.type.replace('_', ' ')}
                        </p>
                        <p className="text-xs text-sv-on-surface-variant">
                          {new Date(txn.createdAt).toLocaleDateString()} · {txn.reference}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 font-mono text-sm font-semibold tabular-nums ${
                        isCredit ? 'text-sv-secondary' : 'text-sv-on-surface'
                      }`}
                    >
                      {isCredit ? '+' : '-'}
                      {formatUsd(Math.abs(txn.amountUsd))}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Crypto Deposit History */}
        <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-sv-on-surface">
              Crypto Deposit History
            </h2>
            <Link
              href="/wallet/deposits"
              className="text-xs font-semibold text-sv-primary hover:underline"
            >
              All Deposits
            </Link>
          </div>
          {deposits.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm font-medium text-sv-on-surface">No deposits yet.</p>
              <p className="mt-1 text-xs text-sv-on-surface-variant">
                Submitted deposit requests and statuses will appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-sv-outline-variant">
              {deposits.slice(0, 4).map((dep) => (
                <div key={dep.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-sv-on-surface">
                        {dep.cryptoAsset} · {dep.network}
                      </p>
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                          dep.status === 'approved'
                            ? 'border-sv-secondary/35 bg-sv-secondary/10 text-sv-secondary'
                            : dep.status === 'rejected'
                              ? 'border-sv-error/35 bg-sv-error-container/25 text-sv-error'
                              : 'border-sv-tertiary/35 bg-sv-tertiary/10 text-sv-tertiary'
                        }`}
                      >
                        {dep.status.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate font-mono text-xs text-sv-on-surface-variant">
                      TXID: {dep.txHash.slice(0, 18)}… · {new Date(dep.submittedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="shrink-0 text-right tabular-nums">
                    <p className="font-mono text-sm font-semibold text-sv-secondary">
                      +{formatUsd(dep.approvedUsd ?? dep.expectedUsd)}
                    </p>
                    <p className="text-[11px] text-sv-on-surface-variant">
                      Sent {formatUsd(dep.expectedUsd)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
