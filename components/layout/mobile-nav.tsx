'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ChevronRight,
  Heart,
  LayoutDashboard,
  LayoutGrid,
  LogIn,
  LogOut,
  Package,
  Plus,
  Search,
  Shield,
  User,
  Wallet,
} from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { useVaultStore } from '@/store/use-vault-store';
import { useT } from '@/hooks/use-t';
import { useMounted } from '@/hooks/use-mounted';
import { useWalletBalance } from '@/hooks/use-wallet-balance';
import { formatUsd } from '@/lib/marketplace-logic';
import { cn } from '@/lib/utils';

interface MobileNavProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function MobileNav({ open, onOpenChange }: MobileNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useT();
  const mounted = useMounted();

  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);
  const profile = useVaultStore((s) => s.profile);
  const { balanceUsd: walletAvailableUsd } = useWalletBalance();
  const signOut = useVaultStore((s) => s.signOut);

  const [term, setTerm] = useState('');
  const signedIn = mounted && isAuthenticated;
  const close = () => onOpenChange(false);

  const navItems = [
    {
      href: '/catalog',
      label: t('nav_catalog'),
      icon: LayoutGrid,
      match: (p: string) => p.startsWith('/catalog') || p.startsWith('/category'),
    },
    {
      href: '/orders',
      label: t('nav_library'),
      icon: Package,
      match: (p: string) => p.startsWith('/orders'),
    },
    {
      href: '/wallet',
      label: t('nav_wallet'),
      icon: Wallet,
      match: (p: string) => p.startsWith('/wallet'),
    },
    {
      href: '/dashboard',
      label: t('nav_dashboard'),
      icon: LayoutDashboard,
      match: (p: string) => p.startsWith('/dashboard'),
    },
  ];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = term.trim();
    close();
    router.push(q ? `/search?q=${encodeURIComponent(q)}` : '/catalog');
    setTerm('');
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="p-0">
        <SheetTitle className="sr-only">Navigation menu</SheetTitle>
        <SheetDescription className="sr-only">
          Browse the marketplace, open your wallet, and manage your account.
        </SheetDescription>

        {/* Brand */}
        <div className="flex h-16 shrink-0 items-center gap-2.5 border-b border-sv-hairline px-4 pr-14">
          <Link href="/" onClick={close} className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sv-primary-container text-sv-on-primary-container shadow-sv-sm">
              <Shield className="h-4 w-4 stroke-[2.4]" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-sv-on-surface">
              {t('brand')}
            </span>
          </Link>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-4 py-5">
          {/* Search */}
          <form onSubmit={handleSearch} className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sv-on-surface-variant" />
            <input
              type="search"
              aria-label="Search digital assets"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder={t('search_placeholder')}
              className="h-11 w-full rounded-xl border border-sv-hairline bg-sv-surface-low pl-9 pr-3 text-sm text-sv-on-surface placeholder:text-sv-outline focus:border-sv-primary focus:bg-sv-surface-container focus:outline-none"
            />
          </form>

          {/* Nav list */}
          <nav aria-label="Mobile navigation" className="space-y-1">
            {navItems.map(({ href, label, icon: Icon, match }) => {
              const active = match(pathname);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={close}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors',
                    active
                      ? 'bg-sv-primary-container/12 text-sv-primary'
                      : 'text-sv-on-surface hover:bg-sv-surface-high',
                  )}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  <span className="flex-1">{label}</span>
                  <ChevronRight className="h-4 w-4 shrink-0 opacity-40" />
                </Link>
              );
            })}
            <Link
              href="/wishlist"
              onClick={close}
              aria-current={pathname.startsWith('/wishlist') ? 'page' : undefined}
              className={cn(
                'flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors',
                pathname.startsWith('/wishlist')
                  ? 'bg-sv-primary-container/12 text-sv-primary'
                  : 'text-sv-on-surface hover:bg-sv-surface-high',
              )}
            >
              <Heart className="h-5 w-5 shrink-0" />
              <span className="flex-1">{t('dash_wishlist')}</span>
              <ChevronRight className="h-4 w-4 shrink-0 opacity-40" />
            </Link>
          </nav>

          {/* Wallet */}
          <div className="rounded-xl border border-sv-hairline bg-sv-surface-low p-4">
            <div className="flex items-baseline justify-between">
              <p className="text-xs font-medium text-sv-on-surface-variant">{t('wallet_title')}</p>
              <span className="text-[11px] font-semibold text-sv-secondary">
                {signedIn ? t('wallet_card_ready') : 'Sign in required'}
              </span>
            </div>
            <p className="mt-1 font-display text-2xl font-bold text-sv-on-surface tabular-nums">
              {signedIn ? formatUsd(walletAvailableUsd) : '—'}
            </p>
            <div className="mt-3 flex gap-2">
              <Button asChild size="sm" className="flex-1">
                <Link href="/wallet/deposit" onClick={close}>
                  <Plus className="h-3.5 w-3.5" />
                  {t('nav_deposit')}
                </Link>
              </Button>
              <Button asChild size="sm" variant="secondary" className="flex-1">
                <Link href="/wallet" onClick={close}>
                  {t('nav_wallet')}
                </Link>
              </Button>
            </div>
          </div>

          {/* Account */}
          <div className="space-y-2 border-t border-sv-hairline pt-5">
            {signedIn ? (
              <>
                <Link
                  href="/dashboard/profile"
                  onClick={close}
                  className="flex items-center gap-3 rounded-xl px-1 py-1.5"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border border-sv-hairline bg-sv-surface-high text-sm font-semibold text-sv-on-surface">
                    {profile.avatarInitials || <User className="h-4 w-4" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-sv-on-surface">
                      {profile.fullName || 'Your account'}
                    </span>
                    <span className="block truncate text-xs text-sv-on-surface-variant">
                      {profile.email}
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 opacity-40" />
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    void signOut();
                    close();
                    router.push('/auth/sign-in');
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-sv-error transition-colors hover:bg-sv-surface-high cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  {t('nav_sign_out')}
                </button>
              </>
            ) : (
              <>
                <Button asChild size="lg" className="w-full">
                  <Link href="/auth/sign-in" onClick={close}>
                    <LogIn className="h-4 w-4" />
                    {t('nav_sign_in')}
                  </Link>
                </Button>
                <Button asChild size="lg" variant="secondary" className="w-full">
                  <Link href="/auth/register" onClick={close}>
                    <User className="h-4 w-4" />
                    {t('nav_register')}
                  </Link>
                </Button>
              </>
            )}
          </div>
        </div>

        <div className="shrink-0 border-t border-sv-hairline px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <p className="text-center text-[11px] text-sv-on-surface-variant">
            Social Vault · Currency USD ($)
          </p>
        </div>
      </SheetContent>
    </Sheet>
  );
}
