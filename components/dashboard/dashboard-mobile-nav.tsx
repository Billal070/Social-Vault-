'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronRight, LogOut, Store } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { useVaultStore } from '@/store/use-vault-store';
import { cn } from '@/lib/utils';

export interface DashboardNavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  tone?: 'neutral' | 'primary' | 'amber';
}

export interface DashboardNavGroup {
  title: string;
  items: DashboardNavItem[];
}

interface DashboardMobileNavProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groups: DashboardNavGroup[];
}

export function DashboardMobileNav({ open, onOpenChange, groups }: DashboardMobileNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const signOutDemo = useVaultStore((s) => s.signOutDemo);
  const close = () => onOpenChange(false);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="p-0">
        <SheetTitle className="sr-only">Dashboard menu</SheetTitle>
        <SheetDescription className="sr-only">
          Move between your orders, wallet, activity, and account settings.
        </SheetDescription>

        <div className="flex h-16 shrink-0 items-center border-b border-sv-hairline px-4 pr-14">
          <span className="font-display text-lg font-bold tracking-tight text-sv-on-surface">
            Dashboard
          </span>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
          {groups.map((group) => (
            <div key={group.title}>
              <p className="px-2.5 pb-2 text-[10px] font-semibold uppercase tracking-widest text-sv-on-surface-variant">
                {group.title}
              </p>
              <nav aria-label={`${group.title} navigation`} className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={close}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'flex items-center gap-3 rounded-lg px-2.5 py-2.5 text-sm font-medium transition-colors',
                        active
                          ? 'bg-sv-primary-container/12 text-sv-primary'
                          : 'text-sv-on-surface hover:bg-sv-surface-high',
                      )}
                    >
                      <Icon
                        className={cn(
                          'h-4 w-4 shrink-0',
                          active ? 'text-sv-primary' : 'text-sv-on-surface-variant',
                        )}
                      />
                      <span className="flex-1">{item.label}</span>
                      {item.badge !== undefined && (
                        <span
                          className={cn(
                            'rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums',
                            item.tone === 'amber'
                              ? 'bg-sv-tertiary/20 text-sv-tertiary'
                              : item.tone === 'primary'
                                ? 'bg-sv-primary-container/20 text-sv-primary'
                                : 'bg-sv-surface-high text-sv-on-surface-variant',
                          )}
                        >
                          {item.badge}
                        </span>
                      )}
                      <ChevronRight className="h-4 w-4 shrink-0 opacity-30" />
                    </Link>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>

        <div className="shrink-0 space-y-1 border-t border-sv-hairline p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <Link
            href="/catalog"
            onClick={close}
            className="flex items-center gap-3 rounded-lg px-2.5 py-2.5 text-sm font-medium text-sv-on-surface-variant transition-colors hover:bg-sv-surface-high hover:text-sv-on-surface"
          >
            <Store className="h-4 w-4" />
            Back to marketplace
          </Link>
          <button
            type="button"
            onClick={() => {
              signOutDemo();
              close();
              router.push('/auth/sign-in');
            }}
            className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-sm font-medium text-sv-error transition-colors hover:bg-sv-surface-high cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
