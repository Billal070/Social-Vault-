'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { FileText, History } from 'lucide-react';
import { useVaultStore } from '@/store/use-vault-store';
import { listOrders } from '@/services/order-service';
import { DownloadFileButton } from '@/components/orders/download-file-button';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';

export default function DashboardDownloadsPage() {
  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);
  const downloadLogs = useVaultStore((s) => s.downloadLogs);

  const { data: orders = [] } = useQuery({
    queryKey: ['buyer-orders'],
    queryFn: () => listOrders(50),
    enabled: isAuthenticated,
    staleTime: 15_000,
  });

  const deliveredFiles = orders.filter((o) => Boolean(o.deliveryFile));

  return (
    <DashboardShell
      title="Delivery Downloads"
      subtitle="Access and download available files for your completed orders at any time."
    >
      {/* Available Files Grid */}
      {deliveredFiles.length === 0 ? (
        <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-12 text-center">
          <FileText className="mx-auto h-9 w-9 text-sv-on-surface-variant" />
          <h2 className="mt-3 font-display text-lg font-semibold text-sv-on-surface">
            No available downloads.
          </h2>
          <p className="mt-1 text-sm text-sv-on-surface-variant">
            Downloadable files from your completed orders will appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {deliveredFiles.map((order) => {
            const file = order.deliveryFile!;
            return (
              <div
                key={file.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-sv-outline-variant bg-sv-surface-container p-5"
              >
                <div className="flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sv-secondary/15 text-sv-secondary">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-mono text-sm font-semibold text-sv-on-surface">
                      {file.fileName}
                    </p>
                    <p className="mt-0.5 text-xs text-sv-on-surface-variant">
                      Order{' '}
                      <Link
                        href={`/orders/${order.id}`}
                        className="font-mono text-sv-primary hover:underline"
                      >
                        #{order.id}
                      </Link>{' '}
                      · {order.items[0]?.productName}
                    </p>
                    <p className="mt-1 text-[11px] text-sv-on-surface-variant">
                      {file.fileSize} · Downloaded {file.downloadCount} time(s)
                    </p>
                  </div>
                </div>
                <DownloadFileButton
                  orderId={order.id}
                  file={file}
                  label="Download File"
                  className="w-full"
                />
              </div>
            );
          })}
        </div>
      )}

      {/* Download Activity History */}
      <div className="overflow-hidden rounded-xl border border-sv-outline-variant bg-sv-surface-container">
        <div className="flex items-center gap-2 border-b border-sv-outline-variant bg-sv-surface-low px-6 py-3.5">
          <History className="h-4 w-4 text-sv-primary" />
          <h2 className="text-sm font-semibold text-sv-on-surface">
            Download History ({downloadLogs.length})
          </h2>
        </div>
        {downloadLogs.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-sv-on-surface-variant">
            No downloads recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-sv-outline-variant font-mono text-[11px] uppercase tracking-wider text-sv-on-surface-variant">
                <tr>
                  <th className="px-6 py-3">File Name</th>
                  <th className="px-6 py-3">Order ID</th>
                  <th className="px-6 py-3">Device / Session</th>
                  <th className="px-6 py-3 text-right">Downloaded At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sv-outline-variant text-xs">
                {downloadLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-sv-surface-low/50">
                    <td className="px-6 py-3.5 font-mono font-medium text-sv-on-surface">
                      {log.fileName}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-sv-primary">
                      <Link href={`/orders/${log.orderId}`} className="hover:underline">
                        #{log.orderId}
                      </Link>
                    </td>
                    <td className="px-6 py-3.5 text-sv-on-surface-variant">{log.device}</td>
                    <td className="px-6 py-3.5 text-right text-sv-on-surface-variant tabular-nums">
                      {new Date(log.downloadedAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
