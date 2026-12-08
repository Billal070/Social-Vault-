'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  LifeBuoy,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { useVaultStore } from '@/store/use-vault-store';
import { formatUsd, ORDER_TIMELINE_STAGES } from '@/lib/marketplace-logic';
import type { OrderTimelineStage } from '@/types';
import { DownloadFileButton } from '@/components/orders/download-file-button';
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

  const orders = useVaultStore((s) => s.orders);
  const downloadLogs = useVaultStore((s) => s.downloadLogs);
  const advanceSimulatedOrderStage = useVaultStore((s) => s.advanceSimulatedOrderStage);

  const order = orders.find((o) => o.id === params?.id);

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

  const orderDownloads = downloadLogs.filter((d) => d.orderId === order.id);

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-xs text-sv-on-surface-variant">
        <Link href="/orders" className="hover:text-sv-on-surface">
          Orders
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-mono font-semibold text-sv-primary">#{order.id}</span>
      </div>

      {isConfirmed && (
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-sv-secondary/40 bg-sv-secondary/10 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 text-sv-secondary shrink-0" />
            <div>
              <h2 className="font-display text-base font-bold text-sv-secondary">
                Order #{order.id} Confirmed
              </h2>
              <p className="mt-0.5 text-xs text-sv-on-surface">
                Simulated USD wallet payment recorded ({formatUsd(order.total)}). Your order
                summary and optional sample download are ready below.
              </p>
            </div>
          </div>
          {order.deliveryFile && (
            <DownloadFileButton
              orderId={order.id}
              file={order.deliveryFile}
              label="Download Sample File"
            />
          )}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold text-sv-on-surface">
            Order <span className="font-mono text-sv-primary">#{order.id}</span>
          </h1>
          <p className="mt-1 text-sm text-sv-on-surface-variant tabular-nums">
            Placed {new Date(order.createdAt).toLocaleString()} · Transaction Ref:{' '}
            <span className="font-mono text-sv-on-surface">{order.transactionRef}</span>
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

            {/* Simulated State Preview Bar */}
            <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-low p-4 space-y-2.5">
              <p className="text-xs font-semibold text-sv-primary">
                Simulated Status Preview (Frontend Demo Control)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {[...ORDER_TIMELINE_STAGES, 'Failed' as OrderTimelineStage, 'Cancelled' as OrderTimelineStage].map(
                  (stage) => (
                    <button
                      key={stage}
                      type="button"
                      onClick={() => {
                        advanceSimulatedOrderStage(order.id, stage);
                        toast.info(`Simulated order status set to: ${stage}`);
                      }}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                        order.status === stage
                          ? 'border-sv-primary bg-sv-primary-container/20 text-sv-primary'
                          : 'border-sv-outline-variant bg-sv-surface-container text-sv-on-surface-variant hover:text-sv-on-surface'
                      }`}
                    >
                      {stage}
                    </button>
                  ),
                )}
              </div>
            </div>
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

        {/* Right: Delivery File Download & Price Summary */}
        <aside className="space-y-6 lg:col-span-5">
          {/* Delivery File Card */}
          <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sv-secondary/15 text-sv-secondary">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-base font-semibold text-sv-on-surface">
                  Order Download (.xlsx)
                </h2>
                <p className="text-xs text-sv-tertiary">
                  Sample Data Only — Click Download to Save Locally
                </p>
              </div>
            </div>

            {order.deliveryFile ? (
              <>
                <div className="space-y-1.5 rounded-xl border border-sv-outline-variant bg-sv-surface-lowest p-4 text-xs">
                  <div className="flex justify-between">
                    <span className="text-sv-on-surface-variant">File Name</span>
                    <span className="font-mono font-semibold text-sv-on-surface">
                      {order.deliveryFile.fileName}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sv-on-surface-variant">File Size</span>
                    <span className="tabular-nums">{order.deliveryFile.fileSize}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sv-on-surface-variant">Downloads</span>
                    <span className="tabular-nums">{order.deliveryFile.downloadCount}</span>
                  </div>
                </div>
                <DownloadFileButton
                  orderId={order.id}
                  file={order.deliveryFile}
                  label="Download Sample File (.xlsx)"
                  className="w-full"
                />
              </>
            ) : (
              <p className="rounded-xl border border-sv-outline-variant bg-sv-surface-low p-4 text-xs text-sv-on-surface-variant">
                Your download file is not available yet for status &ldquo;{order.status}&rdquo;.
                Use the status preview control to switch to &ldquo;Delivered&rdquo; and test the
                download button.
              </p>
            )}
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

          {/* Download History */}
          <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6 space-y-3">
            <h2 className="font-display text-base font-semibold text-sv-on-surface">
              Download History ({orderDownloads.length})
            </h2>
            {orderDownloads.length === 0 ? (
              <p className="text-xs text-sv-on-surface-variant">No downloads recorded yet.</p>
            ) : (
              <ul className="divide-y divide-sv-outline-variant text-xs">
                {orderDownloads.map((log) => (
                  <li key={log.id} className="flex justify-between py-2.5">
                    <div>
                      <p className="font-mono text-sv-on-surface">{log.fileName}</p>
                      <p className="text-sv-on-surface-variant">{log.device}</p>
                    </div>
                    <span className="text-sv-on-surface-variant tabular-nums">
                      {new Date(log.downloadedAt).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}
