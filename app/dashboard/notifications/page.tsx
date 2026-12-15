'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { Button } from '@/components/ui/button';
import { NOTIFICATIONS_QUERY_KEY, useBuyerNotifications } from '@/hooks/use-buyer-notifications';
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/services/notification-service';

const PAGE_SIZE = 20;

function categoryOf(type: string): string {
  const prefix = type.split('.')[0];
  switch (prefix) {
    case 'order':
      return 'Order';
    case 'deposit':
      return 'Deposit';
    case 'wallet':
      return 'Wallet';
    case 'support':
      return 'Support';
    default:
      return 'Security';
  }
}

export default function DashboardNotificationsPage() {
  const { enabled, unreadCount, queryClient } = useBuyerNotifications();
  const [filter, setFilter] = useState<string>('All');
  const [limit, setLimit] = useState(PAGE_SIZE);

  const { data: notifications = [], isPending, isFetching } = useQuery({
    queryKey: [NOTIFICATIONS_QUERY_KEY, 'page', limit],
    queryFn: () => listNotifications(limit),
    enabled,
  });

  const categories = [
    'All',
    ...Array.from(new Set(notifications.map((item) => categoryOf(item.type)))),
  ];
  const visible =
    filter === 'All'
      ? notifications
      : notifications.filter((item) => categoryOf(item.type) === filter);

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: [NOTIFICATIONS_QUERY_KEY] });

  const handleMarkAll = async () => {
    const ok = await markAllNotificationsRead();
    await invalidate();
    if (ok) toast.success('All notifications marked as read');
  };

  return (
    <DashboardShell
      title="Notifications"
      subtitle="Deposit updates, order confirmations, .XLSX delivery alerts, support replies, and security notices."
      headerRight={
        <Button
          variant="outline"
          size="sm"
          disabled={unreadCount === 0}
          onClick={() => void handleMarkAll()}
        >
          <CheckCheck className="h-4 w-4" />
          Mark all as read ({unreadCount})
        </Button>
      }
    >
      <div className="flex flex-wrap gap-1.5">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
              filter === cat
                ? 'border-sv-primary bg-sv-primary-container/20 text-sv-primary'
                : 'border-sv-outline-variant bg-sv-surface-container text-sv-on-surface-variant hover:text-sv-on-surface'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="divide-y divide-sv-outline-variant overflow-hidden rounded-xl border border-sv-outline-variant bg-sv-surface-container">
        {isPending ? (
          <div className="py-14 text-center text-sm text-sv-on-surface-variant">
            Loading notifications…
          </div>
        ) : visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <Bell className="h-8 w-8 text-sv-on-surface-variant" />
            <p className="mt-3 font-display text-base font-semibold text-sv-on-surface">
              {notifications.length === 0
                ? "You're all caught up."
                : 'No notifications in this category.'}
            </p>
            <p className="mt-1 text-xs text-sv-on-surface-variant">
              Order updates, deposit confirmations, and support replies will appear here.
            </p>
          </div>
        ) : (
          visible.map((item) => (
            <div
              key={item.id}
              className={`flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center ${
                item.readAt ? 'opacity-80' : 'bg-sv-surface-low/60'
              }`}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  {!item.readAt && (
                    <span className="h-2 w-2 rounded-full bg-sv-primary" aria-label="Unread" />
                  )}
                  <span className="rounded border border-sv-outline-variant bg-sv-surface-lowest px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-sv-primary">
                    {categoryOf(item.type)}
                  </span>
                  <span className="text-[11px] text-sv-on-surface-variant tabular-nums">
                    {new Date(item.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="text-sm font-semibold text-sv-on-surface">{item.title}</p>
                {item.body && (
                  <p className="text-xs leading-relaxed text-sv-on-surface-variant">
                    {item.body}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {item.href && (
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (!item.readAt) void markNotificationRead(item.id).then(invalidate);
                    }}
                  >
                    <Link href={item.href}>Open</Link>
                  </Button>
                )}
                {!item.readAt && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      void markNotificationRead(item.id).then(invalidate);
                    }}
                  >
                    Mark read
                  </Button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <div className="flex justify-center">
        {notifications.length >= limit && (
          <Button
            variant="outline"
            size="sm"
            disabled={isFetching}
            onClick={() => setLimit((value) => value + PAGE_SIZE)}
          >
            {isFetching ? 'Loading…' : 'Load more'}
          </Button>
        )}
      </div>
    </DashboardShell>
  );
}
