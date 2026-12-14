'use client';

import React from 'react';
import Link from 'next/link';
import {
  Camera,
  CheckCircle2,
  Clock,
  FileText,
  Mail,
  MessageCircle,
  Package,
  XCircle,
} from 'lucide-react';
import { DownloadFileButton } from '@/components/orders/download-file-button';
import { Button } from '@/components/ui/button';
import type {
  BuyerChildOrder,
  BuyerDeliveryFile,
  BuyerOrderDeliveries,
  DeliveryState,
} from '@/lib/platform-deliveries';
import type { DeliveryFile } from '@/types';

const PLATFORM_ICONS = {
  facebook: Package,
  instagram: Camera,
  twitter: MessageCircle,
  gmail: Mail,
} as const;

const STATE_STYLES: Record<DeliveryState, string> = {
  Delivered: 'border-sv-secondary/40 bg-sv-secondary/10 text-sv-secondary',
  Failed: 'border-sv-error/40 bg-sv-error-container/25 text-sv-error',
  Refunded: 'border-sv-outline-variant bg-sv-surface-low text-sv-on-surface-variant',
  Processing: 'border-sv-primary/40 bg-sv-primary-container/15 text-sv-primary',
  Pending: 'border-sv-outline-variant bg-sv-surface-low text-sv-on-surface-variant',
};

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(2)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function StateIcon({ state }: { state: DeliveryState }) {
  if (state === 'Delivered') return <CheckCircle2 className="h-3.5 w-3.5" />;
  if (state === 'Failed') return <XCircle className="h-3.5 w-3.5" />;
  return <Clock className="h-3.5 w-3.5" />;
}

function toDeliveryFile(
  orderReference: string,
  file: BuyerDeliveryFile,
): DeliveryFile {
  return {
    id: file.id,
    orderId: orderReference,
    fileName: file.fileName,
    format: '.xlsx',
    generatedAt: file.createdAt,
    fileSize: formatBytes(file.sizeBytes),
    downloadCount: 0,
    sampleRows: [],
  };
}

function FileRow({
  orderReference,
  file,
}: {
  orderReference: string;
  file: BuyerDeliveryFile;
}) {
  return (
    <li className="flex flex-col justify-between gap-3 border-t border-sv-outline-variant/60 py-3 sm:flex-row sm:items-center">
      <div className="flex min-w-0 items-start gap-2.5">
        <FileText className="mt-0.5 h-4 w-4 shrink-0 text-sv-secondary" />
        <div className="min-w-0">
          <p className="truncate font-mono text-xs font-semibold text-sv-on-surface">
            {file.fileName}
          </p>
          <p className="text-[11px] text-sv-on-surface-variant">
            {file.productTypeName} · {formatBytes(file.sizeBytes)}
          </p>
        </div>
      </div>
      {file.downloadable ? (
        <DownloadFileButton
          orderId={orderReference}
          file={toDeliveryFile(orderReference, file)}
          label="Download XLSX"
          className="shrink-0"
        />
      ) : (
        <span className="text-[11px] font-medium text-sv-on-surface-variant">
          {file.state === 'expired' ? 'Download expired' : 'File revoked'}
        </span>
      )}
    </li>
  );
}

function ChildCard({
  orderReference,
  child,
}: {
  orderReference: string;
  child: BuyerChildOrder;
}) {
  const Icon = PLATFORM_ICONS[child.platform] ?? Package;

  return (
    <article className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sv-primary-container/15 text-sv-primary">
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display text-base font-semibold text-sv-on-surface">
              {child.platformLabel} Delivery
            </h3>
            <p className="font-mono text-xs font-semibold text-sv-primary">{child.reference}</p>
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-0.5 text-xs font-semibold ${STATE_STYLES[child.deliveryState]}`}
        >
          <StateIcon state={child.deliveryState} />
          {child.deliveryState}
        </span>
      </header>

      {child.productTypes.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {child.productTypes.map((type, index) => (
            <span
              key={`${type.name}-${index}`}
              className="rounded-md bg-sv-surface-low px-2 py-0.5 text-[11px] text-sv-on-surface-variant"
            >
              {type.name}
              {type.quantity > 1 ? ` × ${type.quantity}` : ''}
            </span>
          ))}
        </div>
      )}

      {child.files.length > 0 ? (
        <ul className="mt-3">
          {child.files.map((file) => (
            <FileRow key={file.id} orderReference={orderReference} file={file} />
          ))}
        </ul>
      ) : child.deliveryState === 'Failed' ? (
        <div className="mt-3 rounded-lg border border-sv-error/30 bg-sv-error-container/15 p-3 text-xs text-sv-on-surface">
          Delivery failed for this platform. Contact support with reference{' '}
          <span className="font-mono font-semibold">{child.reference}</span>.
        </div>
      ) : child.deliveryState === 'Delivered' ? (
        <p className="mt-3 rounded-lg border border-sv-outline-variant bg-sv-surface-low p-3 text-xs text-sv-on-surface-variant">
          This delivery file is no longer available (expired or revoked). Contact support with
          reference <span className="font-mono font-semibold">{child.reference}</span> if you
          need it again.
        </p>
      ) : child.deliveryState === 'Refunded' ? (
        <p className="mt-3 rounded-lg border border-sv-outline-variant bg-sv-surface-low p-3 text-xs text-sv-on-surface-variant">
          This platform order was refunded to your USD wallet.
        </p>
      ) : (
        <p className="mt-3 rounded-lg border border-sv-outline-variant bg-sv-surface-low p-3 text-xs text-sv-on-surface-variant">
          Preparing your {child.platformLabel} delivery file. It will appear here automatically
          once ready.
        </p>
      )}
    </article>
  );
}

function LegacyCard({ delivery }: { delivery: BuyerOrderDeliveries }) {
  return (
    <article className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sv-secondary/15 text-sv-secondary">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display text-base font-semibold text-sv-on-surface">
              Order Delivery
            </h3>
            <p className="font-mono text-xs font-semibold text-sv-primary">
              {delivery.orderReference}
            </p>
          </div>
        </div>
      </header>
      <ul className="mt-3">
        {delivery.legacyFiles.map((file) => (
          <FileRow
            key={file.id}
            orderReference={delivery.publicOrderReference}
            file={file}
          />
        ))}
      </ul>
    </article>
  );
}

export function PlatformDeliveryCards({
  deliveries,
  emptyMessage = 'No delivery files yet.',
}: {
  deliveries: BuyerOrderDeliveries[];
  emptyMessage?: string;
}) {
  const visible = deliveries.filter(
    (delivery) => delivery.children.length > 0 || delivery.legacyFiles.length > 0,
  );

  if (visible.length === 0) {
    return (
      <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-10 text-center">
        <FileText className="mx-auto h-8 w-8 text-sv-on-surface-variant" />
        <p className="mt-3 text-sm text-sv-on-surface-variant">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {visible.map((delivery) => (
        <section key={delivery.orderId} className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-sv-on-surface-variant">
              <span className="font-mono font-semibold text-sv-on-surface">
                {delivery.isMultiProduct ? 'Parent Order ' : 'Order '}
                {delivery.publicOrderReference}
              </span>
              <span>·</span>
              <span className="tabular-nums">
                {new Date(delivery.createdAt).toLocaleString()}
              </span>
            </div>
            <Button asChild variant="ghost" size="sm" className="h-7 text-xs">
              <Link href={`/orders/${delivery.orderReference}`}>View order details</Link>
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {delivery.children.map((child) => (
              <ChildCard
              key={child.id}
              orderReference={delivery.publicOrderReference}
              child={child}
            />
            ))}
            {delivery.legacyFiles.length > 0 && <LegacyCard delivery={delivery} />}
          </div>
        </section>
      ))}
    </div>
  );
}
