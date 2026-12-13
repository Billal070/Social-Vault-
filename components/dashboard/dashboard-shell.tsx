'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeftRight,
  Bell,
  Download,
  Heart,
  LayoutGrid,
  LifeBuoy,
  Lock,
  Menu,
  Package,
  Settings,
  Star,
  User,
  Wallet,
} from 'lucide-react';
import { useVaultStore } from '@/store/use-vault-store';
import { useMounted } from '@/hooks/use-mounted';
import { listOrders } from '@/services/order-service';
import { listMyTickets } from '@/services/support-service';
import { cn } from '@/lib/utils';
import {
  DashboardMobileNav,
  type DashboardNavGroup,
  type DashboardNavItem,
} from './dashboard-mobile-nav';

type NavEntry = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  amberBadge?: boolean;
  highlightBadge?: boolean;
};

const toMobileItem = (item: NavEntry): DashboardNavItem => ({
  href: item.href,
  label: item.label,
  icon: item.icon,
  badge: item.badge,
  tone: item.amberBadge ? 'amber' : item.highlightBadge ? 'primary' : 'neutral',
});

interface DashboardShellProps {
  title: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}

export function DashboardShell({
  title,
  subtitle,
  headerRight,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const mounted = useMounted();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);
  const unreadNotifs = useVaultStore((s) => s.notifications.filter((n) => !n.read).length);
  const wishlistCount = useVaultStore((s) => s.wishlist.length);

  const ordersQuery = useQuery({
    queryKey: ['buyer-orders'],
    queryFn: () => listOrders(50),
    enabled: isAuthenticated,
    staleTime: 15_000,
  });
  const ticketsQuery = useQuery({
    queryKey: ['buyer-support-tickets'],
    queryFn: () => listMyTickets(50),
    enabled: isAuthenticated,
    staleTime: 15_000,
  });

  const ordersCount = ordersQuery.data?.length ?? 0;
  const openTickets = (ticketsQuery.data ?? []).filter(
    (t) => t.status === 'open' || t.status === 'awaiting_buyer',
  ).length;

  const primaryNav = [
    { href: '/dashboard', label: 'Overview', icon: LayoutGrid },
    {
      href: '/dashboard/orders',
      label: 'Orders',
      icon: Package,
      badge: mounted && ordersCount > 0 ? ordersCount : undefined,
    },
    { href: '/dashboard/downloads', label: 'Downloads', icon: Download },
    { href: '/dashboard/wallet', label: 'Wallet', icon: Wallet },
    { href: '/dashboard/transactions', label: 'Transactions', icon: ArrowLeftRight },
    {
      href: '/dashboard/wishlist',
      label: 'Wishlist',
      icon: Heart,
      badge: mounted && wishlistCount > 0 ? wishlistCount : undefined,
    },
    { href: '/dashboard/reviews', label: 'Reviews', icon: Star },
    {
      href: '/dashboard/notifications',
      label: 'Notifications',
      icon: Bell,
      badge: mounted && unreadNotifs > 0 ? unreadNotifs : undefined,
      highlightBadge: true,
    },
    {
      href: '/dashboard/support',
      label: 'Support Tickets',
      icon: LifeBuoy,
      badge: mounted && openTickets > 0 ? openTickets : undefined,
      amberBadge: true,
    },
  ];

  const accountNav = [
    { href: '/dashboard/profile', label: 'Profile', icon: User },
    { href: '/dashboard/settings', label: 'Account Settings', icon: Settings },
    { href: '/dashboard/security', label: 'Security & Login', icon: Lock },
  ];

  const [overview, ordersItem, downloads, wallet, transactions, wishlist, reviews, notifications, support] =
    primaryNav;

  const mobileGroups: DashboardNavGroup[] = [
    {
      title: 'Marketplace',
      items: [overview, ordersItem, downloads, wishlist].map(toMobileItem),
    },
    {
      title: 'Money',
      items: [wallet, transactions].map(toMobileItem),
    },
    {
      title: 'Activity',
      items: [reviews, notifications, support].map(toMobileItem),
    },
    {
      title: 'Account',
      items: accountNav.map(toMobileItem),
    },
  ];

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
      {/* Mobile / tablet entry point */}
      <div className="mb-5 flex items-center justify-between gap-3 lg:hidden">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-sv-on-surface-variant">
          Dashboard
        </p>
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          aria-expanded={mobileNavOpen}
          aria-haspopup="dialog"
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-sv-hairline bg-sv-surface-container px-3 text-xs font-semibold text-sv-on-surface transition-colors hover:bg-sv-surface-high focus:outline-none focus-visible:ring-2 focus-visible:ring-sv-primary cursor-pointer"
        >
          <Menu className="h-4 w-4" />
          All pages
          {mounted && openTickets > 0 && (
            <span className="rounded bg-sv-tertiary/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-sv-tertiary">
              {openTickets}
            </span>
          )}
        </button>
      </div>

      <DashboardMobileNav
        open={mobileNavOpen}
        onOpenChange={setMobileNavOpen}
        groups={mobileGroups}
      />

      <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
        {/* Desktop Left Sidebar matching Stitch Customer Portal */}
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="sticky top-24 rounded-xl border border-sv-outline-variant bg-sv-surface-container p-4 space-y-5">
            <div>
              <p className="px-2.5 pb-2.5 font-mono text-[11px] font-semibold uppercase tracking-widest text-sv-on-surface-variant">
                Customer Portal
              </p>
              <nav aria-label="Customer portal sidebar" className="space-y-1">
                {primaryNav.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        'flex items-center justify-between rounded-lg px-2.5 py-2 text-sm font-medium transition-colors',
                        active
                          ? 'bg-sv-surface-high text-sv-on-surface'
                          : 'text-sv-on-surface-variant hover:bg-sv-surface-low hover:text-sv-on-surface',
                      )}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon
                          className={cn(
                            'h-4 w-4',
                            active ? 'text-sv-primary' : 'text-sv-on-surface-variant',
                          )}
                        />
                        {item.label}
                      </span>
                      {item.badge !== undefined && (
                        <span
                          className={cn(
                            'rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums',
                            item.amberBadge
                              ? 'bg-sv-tertiary/20 text-sv-tertiary'
                              : item.highlightBadge
                                ? 'bg-sv-primary-container/25 text-sv-primary'
                                : 'bg-sv-surface-lowest text-sv-on-surface-variant',
                          )}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="border-t border-sv-outline-variant pt-4">
              <p className="px-2.5 pb-2 font-mono text-[11px] font-semibold uppercase tracking-widest text-sv-on-surface-variant">
                Account
              </p>
              <nav aria-label="Account settings navigation" className="space-y-1">
                {accountNav.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors',
                        active
                          ? 'bg-sv-surface-high text-sv-on-surface'
                          : 'text-sv-on-surface-variant hover:bg-sv-surface-low hover:text-sv-on-surface',
                      )}
                    >
                      <Icon
                        className={cn(
                          'h-4 w-4',
                          active ? 'text-sv-primary' : 'text-sv-on-surface-variant',
                        )}
                      />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <section className="min-w-0 flex-1 space-y-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-sv-on-surface sm:text-3xl">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-1 text-sm text-sv-on-surface-variant">{subtitle}</p>
              )}
            </div>
            {headerRight && <div className="shrink-0">{headerRight}</div>}
          </div>

          {children}
        </section>
      </div>
    </main>
  );
}
