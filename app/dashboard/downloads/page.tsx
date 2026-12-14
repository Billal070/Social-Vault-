'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { History } from 'lucide-react';
import { useVaultStore } from '@/store/use-vault-store';
import { listPlatformDeliveries } from '@/services/delivery-service';
import { PlatformDeliveryCards } from '@/components/orders/platform-delivery-cards';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { Button } from '@/components/ui/button';

export default function DashboardDownloadsPage() {
  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);
  const downloadLogs = useVaultStore((s) => s.downloadLogs);

  const {
    data: deliveries = [],
    isPending,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['buyer-deliveries'],
    queryFn: listPlatformDeliveries,
    enabled: isAuthenticated,
    staleTime: 15_000,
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
    <DashboardShell
      title="Delivery Downloads"
      subtitle="Access and download available files for your completed orders at any time."
    >
      {/* Platform delivery cards */}
      {isPending ? (
        <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-12 text-center text-sm text-sv-on-surface-variant">
          Loading your delivery files…
        </div>
      ) : isError ? (
        <div className="rounded-xl border border-sv-error/30 bg-sv-error-container/15 p-6 text-center text-sm text-sv-on-surface">
          <p>We could not load your delivery files.</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => void refetch()}
          >
            Try again
          </Button>
        </div>
      ) : (
        <PlatformDeliveryCards
          deliveries={deliveries}
          emptyMessage="Downloadable files from your completed orders will appear here."
        />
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
