'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Bell, CheckCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useVaultStore } from '@/store/use-vault-store';
import type { NotificationCategory } from '@/types';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { Button } from '@/components/ui/button';

const CATEGORIES: ('All' | NotificationCategory)[] = [
  'All',
  'Deposit',
  'Order',
  'Delivery',
  'Refund',
  'Support',
  'Security',
];

export default function DashboardNotificationsPage() {
  const notifications = useVaultStore((s) => s.notifications);
  const markNotificationRead = useVaultStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useVaultStore((s) => s.markAllNotificationsRead);
  const [filter, setFilter] = useState<'All' | NotificationCategory>('All');

  const unreadCount = notifications.filter((n) => !n.read).length;
  const visible = notifications.filter((n) => filter === 'All' || n.category === filter);

  return (
    <DashboardShell
      title="Notifications"
      subtitle="Deposit updates, order confirmations, .XLSX delivery alerts, support replies, and security notices."
      headerRight={
        <Button
          variant="outline"
          size="sm"
          disabled={unreadCount === 0}
          onClick={() => {
            markAllNotificationsRead();
            toast.success('All notifications marked as read');
          }}
        >
          <CheckCheck className="h-4 w-4" />
          Mark all as read ({unreadCount})
        </Button>
      }
    >
      <div className="flex flex-wrap gap-1.5">
        {CATEGORIES.map((cat) => (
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
        {visible.length === 0 ? (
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
                item.read ? 'opacity-80' : 'bg-sv-surface-low/60'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {!item.read && (
                    <span className="h-2 w-2 rounded-full bg-sv-primary" aria-label="Unread" />
                  )}
                  <span className="rounded border border-sv-outline-variant bg-sv-surface-lowest px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-sv-primary">
                    {item.category}
                  </span>
                  <span className="text-[11px] text-sv-on-surface-variant tabular-nums">
                    {new Date(item.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="text-sm font-semibold text-sv-on-surface">{item.title}</p>
                <p className="text-xs leading-relaxed text-sv-on-surface-variant">
                  {item.message}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {item.href && (
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    onClick={() => markNotificationRead(item.id)}
                  >
                    <Link href={item.href}>Open</Link>
                  </Button>
                )}
                {!item.read && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => markNotificationRead(item.id)}
                  >
                    Mark read
                  </Button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </DashboardShell>
  );
}
