'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Eye } from 'lucide-react';
import { useVaultStore } from '@/store/use-vault-store';
import { formatUsd } from '@/lib/marketplace-logic';
import { listOrders } from '@/services/order-service';
import { DownloadFileButton } from '@/components/orders/download-file-button';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { Button } from '@/components/ui/button';

export default function DashboardOrdersPage() {
  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);
  const [statusFilter, setStatusFilter] = useState<'all' | 'delivered' | 'active'>('all');

  const { data: orders = [], isPending } = useQuery({
    queryKey: ['buyer-orders'],
    queryFn: () => listOrders(50),
    enabled: isAuthenticated,
    staleTime: 15_000,
  });

  const filtered = orders.filter((o) => {
    if (statusFilter === 'delivered') return o.status === 'Delivered';
    if (statusFilter === 'active') return o.status !== 'Delivered';
    return true;
  });

  return (
    <DashboardShell
      title="Orders"
      subtitle="Track every order status timeline and download dedicated .XLSX delivery files."
      headerRight={
        <div className="flex gap-1.5">
          {(['all', 'delivered', 'active'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium capitalize cursor-pointer ${
                statusFilter === tab
                  ? 'border-sv-primary bg-sv-primary-container/20 text-sv-primary'
                  : 'border-sv-outline-variant bg-sv-surface-container text-sv-on-surface-variant hover:text-sv-on-surface'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      }
    >
      {isAuthenticated && isPending ? (
        <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-12 text-center text-sm text-sv-on-surface-variant">
          Loading your orders…
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-12 text-center">
          <p className="font-display text-lg font-semibold text-sv-on-surface">
            {orders.length === 0 ? 'No orders yet.' : 'No orders match this filter.'}
          </p>
          <p className="mt-1 text-sm text-sv-on-surface-variant">
            {orders.length === 0
              ? 'Your completed and active orders will appear here once you place an order.'
              : 'Try switching to another order status filter.'}
          </p>
          {orders.length === 0 && (
            <Button asChild className="mt-5">
              <Link href="/catalog">Browse Catalog</Link>
            </Button>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-sv-outline-variant bg-sv-surface-container">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-sv-outline-variant bg-sv-surface-low font-mono text-[11px] uppercase tracking-wider text-sv-on-surface-variant">
                <tr>
                  <th className="px-6 py-3">Order ID</th>
                  <th className="px-6 py-3">Items</th>
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Total</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sv-outline-variant">
                {filtered.map((order) => (
                  <tr key={order.id} className="hover:bg-sv-surface-low/60">
                    <td className="px-6 py-4 font-mono text-xs font-semibold text-sv-primary">
                      #{order.publicOrderReference}
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-semibold text-sv-on-surface">
                        {order.items[0]?.productName}
                      </p>
                      <p className="text-xs text-sv-on-surface-variant">
                        Ref: {order.transactionRef} · {order.items.reduce((s, i) => s + i.quantity, 0)} unit(s)
                      </p>
                    </td>
                    <td className="px-6 py-4 text-xs text-sv-on-surface-variant tabular-nums">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 font-semibold tabular-nums">
                      {formatUsd(order.total)}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex rounded-md border px-2 py-0.5 text-xs font-semibold ${
                          order.status === 'Delivered'
                            ? 'border-sv-secondary/35 bg-sv-secondary/10 text-sv-secondary'
                            : order.status === 'Cancelled'
                              ? 'border-sv-error/40 bg-sv-error-container/25 text-sv-error'
                              : 'border-sv-primary/35 bg-sv-primary-container/15 text-sv-primary'
                        }`}
                      >
                        {order.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        {order.deliveryFile && (
                          <DownloadFileButton
                            orderId={order.publicOrderReference}
                            file={order.deliveryFile}
                            label="Download"
                          />
                        )}
                        <Button asChild variant="outline" size="sm">
                          <Link href={`/orders/${order.publicOrderReference}`}>
                            <Eye className="h-3.5 w-3.5" />
                            Details
                          </Link>
                        </Button>
                      </div>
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
