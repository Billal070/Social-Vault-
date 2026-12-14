'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  LifeBuoy,
  XCircle,
} from 'lucide-react';
import { getOrder } from '@/services/order-service';
import { listPlatformDeliveries } from '@/services/delivery-service';
import { useVaultStore } from '@/store/use-vault-store';
import { formatUsd } from '@/lib/marketplace-logic';
import { PlatformDeliveryCards } from '@/components/orders/platform-delivery-cards';
import { Button } from '@/components/ui/button';

export default function OrderDetailPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 text-sm text-sv-on-surface-variant">
          Loading order details...
        </main>
      }
    >
      <OrderDetailContent />
    </Suspense>
  );
}

function OrderDetailContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const isConfirmed = searchParams.get('confirmed') === '1';

  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);
  const orderId = params?.id ?? '';

  const { data: order, isPending } = useQuery({
    queryKey: ['buyer-order', orderId],
    queryFn: () => getOrder(orderId),
    enabled: isAuthenticated && Boolean(orderId),
    staleTime: 15_000,
  });

  const { data: deliveries = [], isPending: deliveriesPending } = useQuery({
    queryKey: ['buyer-deliveries'],
    queryFn: listPlatformDeliveries,
    enabled: isAuthenticated,
    staleTime: 15_000,
  });

  if (isPending) {
    return (
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 text-sm text-sv-on-surface-variant">
        Loading order details…
      </main>
    );
  }

  if (!order) {
    return (
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-sv-on-surface">Order Not Found</h1>
        <Button asChild className="mt-6">
          <Link href="/orders">Back to Order History</Link>
        </Button>
      </main>
    );
  }

  const platformDelivery = deliveries.find((delivery) => delivery.orderId === order.id);

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-xs text-sv-on-surface-variant">
        <Link href="/orders" className="hover:text-sv-on-surface">
          Orders
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-mono font-semibold text-sv-primary">#{order.publicOrderReference}</span>
      </div>

      {isConfirmed && (
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-sv-secondary/40 bg-sv-secondary/10 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 text-sv-secondary shrink-0" />
            <div>
              <h2 className="font-display text-base font-bold text-sv-secondary">
                Order #{order.publicOrderReference} Confirmed
              </h2>
              <p className="mt-0.5 text-xs text-sv-on-surface">
                USD wallet payment recorded ({formatUsd(order.total)}). Your order summary and
                delivery files are shown below.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold text-sv-on-surface">
            {order.isMultiProduct ? 'Parent Order' : 'Order'}{' '}
            <span className="font-mono text-sv-primary">#{order.publicOrderReference}</span>
          </h1>
          <p className="mt-1 text-sm text-sv-on-surface-variant tabular-nums">
            Placed {new Date(order.createdAt).toLocaleString()}
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/support">
            <LifeBuoy className="h-4 w-4" />
            Need Help with This Order?
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: 7-Step Order Status Timeline + Demo Simulator */}
        <section className="space-y-6 lg:col-span-7">
          <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-sv-on-surface">
                Order Status Timeline
              </h2>
              <span className="rounded-md border border-sv-primary/35 bg-sv-primary-container/15 px-2.5 py-0.5 text-xs font-semibold text-sv-primary">
                {order.status}
              </span>
            </div>

            <ol className="space-y-4">
              {order.timeline.map((step, idx) => {
                const isErrorStage =
                  step.stage === 'Failed' || step.stage === 'Cancelled';
                return (
                  <li key={`${step.stage}-${idx}`} className="flex items-start gap-3.5">
                    <div
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                        isErrorStage
                          ? 'border-sv-error bg-sv-error-container/30 text-sv-error'
                          : step.completed
                            ? 'border-sv-secondary bg-sv-secondary/15 text-sv-secondary'
                            : 'border-sv-outline-variant bg-sv-surface-low text-sv-outline'
                      }`}
                    >
                      {isErrorStage ? (
                        <XCircle className="h-3.5 w-3.5" />
                      ) : step.completed ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <Clock className="h-3 w-3" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 border-b border-sv-outline-variant/60 pb-3 last:border-b-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p
                          className={`text-sm font-semibold ${
                            step.completed ? 'text-sv-on-surface' : 'text-sv-on-surface-variant'
                          }`}
                        >
                          {step.stage}
                        </p>
                        {step.timestamp && (
                          <span className="font-mono text-[11px] text-sv-on-surface-variant tabular-nums">
                            {new Date(step.timestamp).toLocaleTimeString()}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-sv-on-surface-variant">{step.note}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Items Ordered */}
          <div className="overflow-hidden rounded-xl border border-sv-outline-variant bg-sv-surface-container">
            <div className="border-b border-sv-outline-variant bg-sv-surface-low px-6 py-3.5">
              <h2 className="text-sm font-semibold text-sv-on-surface">Ordered Items</h2>
            </div>
            <div className="divide-y divide-sv-outline-variant">
              {order.items.map((item) => (
                <div
                  key={`${item.productId}-${item.variantId}`}
                  className="flex items-center justify-between gap-4 px-6 py-4 text-sm"
                >
                  <div>
                    <Link
                      href={`/product/${item.productSlug}`}
                      className="font-semibold text-sv-on-surface hover:text-sv-primary"
                    >
                      {item.productName}
                    </Link>
                    <p className="text-xs text-sv-on-surface-variant">
                      {item.variantName} · SKU {item.sku} · Qty {item.quantity} ×{' '}
                      {formatUsd(item.unitPrice)}
                    </p>
                  </div>
                  <span className="font-semibold tabular-nums">{formatUsd(item.lineTotal)}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Right: Download & Delivery + Price Summary */}
        <aside className="space-y-6 lg:col-span-5">
          {/* Download & Delivery (stable top slot in the right column) */}
          <div className="space-y-3">
            <div>
              <h2 className="font-display text-base font-semibold text-sv-on-surface">
                Download &amp; Delivery
              </h2>
              <p className="text-xs text-sv-on-surface-variant">
                One file per Account Type. Downloads are private and expire quickly.
              </p>
            </div>

            <div className="min-h-[220px]">
              {deliveriesPending ? (
                <div
                  className="h-[220px] animate-pulse rounded-xl border border-sv-outline-variant bg-sv-surface-container"
                  aria-hidden
                />
              ) : platformDelivery ? (
                <PlatformDeliveryCards
                  deliveries={[platformDelivery]}
                  showOrderLink={false}
                  singleColumn
                />
              ) : (
                <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6 text-center text-sm text-sv-on-surface-variant">
                  Your delivery files will appear here once fulfillment completes.
                </div>
              )}
            </div>
          </div>

          {/* Payment Summary */}
          <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6 space-y-3 text-sm">
            <h2 className="font-display text-base font-semibold text-sv-on-surface">
              Payment Breakdown
            </h2>
            <div className="flex justify-between text-sv-on-surface-variant">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatUsd(order.subtotal)}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-sv-secondary">
                <span>Discount ({order.couponCode})</span>
                <span className="tabular-nums">-{formatUsd(order.discount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-sv-outline-variant pt-3 font-bold text-sv-on-surface">
              <span>Total Paid (USD Wallet)</span>
              <span className="tabular-nums">{formatUsd(order.total)}</span>
            </div>
          </div>

        </aside>
      </div>
    </main>
  );
}
