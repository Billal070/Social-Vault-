'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Eye, Package } from 'lucide-react';
import { listOrders } from '@/services/order-service';
import { listPlatformDeliveries } from '@/services/delivery-service';
import { useVaultStore } from '@/store/use-vault-store';
import { formatUsd } from '@/lib/marketplace-logic';
import { DownloadFileButton } from '@/components/orders/download-file-button';
import { PlatformDeliveryCards } from '@/components/orders/platform-delivery-cards';
import { Button } from '@/components/ui/button';

export default function OrdersHistoryPage() {
  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);
  const { data: orders = [], isPending } = useQuery({
    queryKey: ['buyer-orders'],
    queryFn: () => listOrders(),
    enabled: isAuthenticated,
    staleTime: 15_000,
  });
  const {
    data: deliveries = [],
    isPending: deliveriesPending,
    isError: deliveriesError,
    refetch: refetchDeliveries,
  } = useQuery({
    queryKey: ['buyer-deliveries'],
    queryFn: listPlatformDeliveries,
    enabled: isAuthenticated,
    staleTime: 15_000,
    // Lightweight refresh only while a platform is still working.
    refetchInterval: (query) => {
      const items = query.state.data;
      const pending = items?.some((order) =>
        order.children.some(
          (child) => child.deliveryState === 'Pending' || child.deliveryState === 'Processing'
        )
      );
      return pending ? 15_000 : false;
    },
  });

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold text-sv-on-surface">
            My Orders &amp; Delivery Files
          </h1>
          <p className="mt-1 text-sm text-sv-on-surface-variant">
            View your order status, purchase details, and available digital downloads.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/dashboard/downloads">View Download History</Link>
        </Button>
      </div>

      {isAuthenticated && (
        <section className="space-y-4">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-sv-on-surface">
                My Deliveries
              </h2>
              <p className="text-xs text-sv-on-surface-variant">
                One card per platform order. Each product type has its own XLSX file.
              </p>
            </div>
          </div>

          {deliveriesPending ? (
            <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-10 text-center text-sm text-sv-on-surface-variant">
              Loading your deliveries…
            </div>
          ) : deliveriesError ? (
            <div className="rounded-xl border border-sv-error/30 bg-sv-error-container/15 p-6 text-center text-sm text-sv-on-surface">
              <p>We could not load your delivery files.</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => void refetchDeliveries()}
              >
                Try again
              </Button>
            </div>
          ) : (
            <PlatformDeliveryCards
              deliveries={deliveries}
              emptyMessage="No delivery files yet. They appear here after an order is fulfilled."
            />
          )}
        </section>
      )}

      {isAuthenticated && isPending ? (
        <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-12 text-center text-sm text-sv-on-surface-variant">
          Loading your orders…
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-12 text-center">
          <Package className="mx-auto h-9 w-9 text-sv-on-surface-variant" />
          <h2 className="mt-3 font-display text-lg font-semibold text-sv-on-surface">
            No orders yet.
          </h2>
          <p className="mt-1 text-sm text-sv-on-surface-variant">
            Completed and in-progress orders will appear here once you make a purchase.
          </p>
          <Button asChild className="mt-5">
            <Link href="/catalog">Browse Marketplace</Link>
          </Button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-sv-outline-variant bg-sv-surface-container">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-sv-outline-variant bg-sv-surface-low text-xs text-sv-on-surface-variant">
                  <th className="px-6 py-3.5 font-semibold">Order</th>
                  <th className="px-6 py-3.5 font-semibold">Products</th>
                  <th className="px-6 py-3.5 font-semibold">Date</th>
                  <th className="px-6 py-3.5 font-semibold text-right">Total</th>
                  <th className="px-6 py-3.5 font-semibold">Status</th>
                  <th className="px-6 py-3.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sv-outline-variant">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-sv-surface-high/40 transition-colors">
                    <td className="px-6 py-4 font-mono text-xs font-semibold text-sv-primary whitespace-nowrap">
                      {order.publicOrderReference}
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-medium text-sv-on-surface">
                        {order.items[0]?.productName ?? 'Order'}
                        {order.items.length > 1 ? ` +${order.items.length - 1} more` : ''}
                      </p>
                      <p className="text-xs text-sv-on-surface-variant">
                        {order.items.reduce((sum, item) => sum + item.quantity, 0)} item(s)
                      </p>
                    </td>
                    <td className="px-6 py-4 text-sv-on-surface-variant whitespace-nowrap tabular-nums">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right font-semibold text-sv-on-surface tabular-nums whitespace-nowrap">
                      {formatUsd(order.total)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold ${
                          order.status === 'Delivered'
                            ? 'border-sv-secondary/40 bg-sv-secondary/10 text-sv-secondary'
                            : order.status === 'Failed' || order.status === 'Cancelled'
                              ? 'border-sv-error/40 bg-sv-error-container/25 text-sv-error'
                              : 'border-sv-primary/40 bg-sv-primary-container/15 text-sv-primary'
                        }`}
                      >
                        {order.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <Button asChild size="sm" variant="outline">
                          <Link href={`/orders/${order.publicOrderReference}`}>
                            <Eye className="h-3.5 w-3.5" />
                            Details
                          </Link>
                        </Button>
                        {order.deliveryFile && (
                          <DownloadFileButton
                            orderId={order.publicOrderReference}
                            file={order.deliveryFile}
                            label="Download"
                          />
                        )}
                      </div>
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
