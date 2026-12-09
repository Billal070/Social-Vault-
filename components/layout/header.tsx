'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  Clock,
  Globe,
  Heart,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Monitor,
  Moon,
  Package,
  Plus,
  Search,
  Settings,
  Shield,
  ShoppingCart,
  Sun,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { useVaultStore } from '@/store/use-vault-store';
import { useT } from '@/hooks/use-t';
import { useMounted } from '@/hooks/use-mounted';
import { LOCALES } from '@/lib/i18n';
import { formatUsd } from '@/lib/marketplace-logic';
import { marketplaceService } from '@/services/marketplace-service';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { t, locale } = useT();

  const cart = useVaultStore((s) => s.cart);
  const walletAvailableUsd = useVaultStore((s) => s.walletAvailableUsd);
  const notifications = useVaultStore((s) => s.notifications);
  const markAllNotificationsRead = useVaultStore((s) => s.markAllNotificationsRead);
  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);
  const profile = useVaultStore((s) => s.profile);
  const privacy = useVaultStore((s) => s.privacy);
  const signOutDemo = useVaultStore((s) => s.signOutDemo);
  const setLocale = useVaultStore((s) => s.setLocale);
  const theme = useVaultStore((s) => s.theme);
  const setTheme = useVaultStore((s) => s.setTheme);
  const searchHistory = useVaultStore((s) => s.searchHistory);
  const addSearchHistory = useVaultStore((s) => s.addSearchHistory);
  const removeSearchHistoryItem = useVaultStore((s) => s.removeSearchHistoryItem);
  const clearSearchHistory = useVaultStore((s) => s.clearSearchHistory);

  const mounted = useMounted();
  const [searchTerm, setSearchTerm] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setSearchFocused(false);
  }, [pathname]);

  const { data: suggestions = [] } = useQuery({
    queryKey: ['search-suggestions', searchTerm],
    queryFn: () => marketplaceService.searchSuggestions(searchTerm),
    enabled: searchTerm.trim().length > 0,
  });

  const cartCount = mounted ? cart.reduce((acc, i) => acc + i.quantity, 0) : 0;
  const unreadNotifs = mounted ? notifications.filter((n) => !n.read).length : 0;

  const navItems = [
    {
      href: '/catalog',
      label: t('nav_catalog'),
      match: (p: string) => p.startsWith('/catalog') || p.startsWith('/category'),
    },
    { href: '/orders', label: t('nav_library'), match: (p: string) => p.startsWith('/orders') },
    { href: '/wallet', label: t('nav_wallet'), match: (p: string) => p.startsWith('/wallet') },
    {
      href: '/dashboard',
      label: t('nav_dashboard'),
      match: (p: string) => p.startsWith('/dashboard'),
    },
  ];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    if (q) {
      addSearchHistory(q);
    }
    setSearchFocused(false);
    setMobileOpen(false);
    router.push(q ? `/search?q=${encodeURIComponent(q)}` : '/catalog');
  };

  const balanceLabel = mounted && isAuthenticated
    ? privacy.maskBalanceInHeader
      ? '••••••'
      : formatUsd(walletAvailableUsd)
    : '—';

  return (
    <header className="sticky top-0 z-40 w-full border-b border-sv-hairline bg-sv-surface/80 backdrop-blur-xl">
      <div className="sv-shell flex h-16 items-center gap-3">
        {/* Brand */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 text-sv-on-surface transition-opacity hover:opacity-90"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sv-primary-container text-sv-on-primary-container shadow-sv-sm">
            <Shield className="h-4 w-4 stroke-[2.4]" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap">
            {t('brand')}
          </span>
        </Link>

        {/* Search — visible from tablet up, so there is no 1024–1279 gap */}
        <div ref={searchContainerRef} className="relative ml-1 hidden w-full max-w-[220px] md:block lg:max-w-sm">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sv-on-surface-variant" />
            <input
              type="search"
              aria-label="Search digital assets"
              value={searchTerm}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t('search_placeholder')}
              className="h-10 w-full rounded-xl border border-sv-hairline bg-sv-surface-low pl-9 pr-3 text-sm text-sv-on-surface placeholder:text-sv-outline transition-colors focus:border-sv-primary focus:bg-sv-surface-container focus:outline-none"
            />
          </form>

          {searchFocused && searchTerm.trim().length === 0 && mounted && searchHistory.length > 0 && (
            <div className="absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-xl border border-sv-hairline bg-sv-surface-container shadow-sv-md">
              <div className="flex items-center justify-between border-b border-sv-hairline px-3.5 py-2">
                <span className="text-[11px] font-semibold text-sv-on-surface-variant">
                  Recent searches
                </span>
                <button
                  type="button"
                  onClick={clearSearchHistory}
                  className="text-[11px] font-medium text-sv-primary hover:underline cursor-pointer"
                >
                  Clear all
                </button>
              </div>
              <ul className="divide-y divide-sv-hairline">
                {searchHistory.map((term) => (
                  <li
                    key={term}
                    className="flex items-center justify-between gap-2 px-3.5 py-2 transition-colors hover:bg-sv-surface-high"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSearchTerm(term);
                        setSearchFocused(false);
                        router.push(`/search?q=${encodeURIComponent(term)}`);
                      }}
                      className="flex flex-1 items-center gap-2 text-left text-xs text-sv-on-surface cursor-pointer"
                    >
                      <Clock className="h-3.5 w-3.5 shrink-0 text-sv-on-surface-variant" />
                      <span className="truncate">{term}</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove "${term}" from search history`}
                      onClick={() => removeSearchHistoryItem(term)}
                      className="p-0.5 text-sv-on-surface-variant hover:text-sv-on-surface cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {searchFocused && searchTerm.trim().length > 0 && (
            <div className="absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-xl border border-sv-hairline bg-sv-surface-container shadow-sv-md">
              {suggestions.length === 0 ? (
                <p className="px-4 py-3 text-xs text-sv-on-surface-variant">
                  {t('search_no_results')}
                </p>
              ) : (
                <ul className="divide-y divide-sv-hairline">
                  {suggestions.map((item) => (
                    <li key={item.id}>
                      <Link
                        href={`/product/${item.slug}`}
                        onClick={() => {
                          addSearchHistory(item.name);
                          setSearchFocused(false);
                          setSearchTerm('');
                        }}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 transition-colors hover:bg-sv-surface-high"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-sv-on-surface">
                            {item.name}
                          </p>
                          <p className="text-[11px] text-sv-on-surface-variant">
                            {item.categoryName}
                          </p>
                        </div>
                        <span className="shrink-0 text-xs font-semibold text-sv-secondary tabular-nums">
                          {formatUsd(item.price)}
                        </span>
                      </Link>
                    </li>
                  ))}
                  <li>
                    <button
                      type="button"
                      onClick={handleSearchSubmit}
                      className="w-full px-3.5 py-2 text-left text-xs font-medium text-sv-primary hover:bg-sv-surface-high cursor-pointer"
                    >
                      View all results for &ldquo;{searchTerm}&rdquo;
                    </button>
                  </li>
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Desktop navigation */}
        <nav aria-label="Main navigation" className="ml-auto hidden items-center gap-1 lg:flex">
          {navItems.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  active
                    ? 'bg-sv-surface-high text-sv-on-surface'
                    : 'text-sv-on-surface-variant hover:bg-sv-surface-high hover:text-sv-on-surface',
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="ml-auto flex items-center gap-1.5 lg:ml-2">
          {/* Wallet chip when signed in; a simple sign-in link otherwise */}
          {mounted && isAuthenticated ? (
            <div className="hidden items-center rounded-xl border border-sv-hairline bg-sv-surface-low md:flex">
              <Link
                href="/wallet"
                className="flex items-center gap-1.5 py-2 pl-3 pr-2 text-xs transition-colors hover:text-sv-primary"
                aria-label="Open USD wallet"
              >
                <Wallet className="h-3.5 w-3.5 text-sv-secondary" />
                <span className="font-semibold text-sv-secondary tabular-nums">{balanceLabel}</span>
              </Link>
              <Link
                href="/wallet/deposit"
                aria-label="Deposit funds"
                className="flex h-8 w-7 items-center justify-center rounded-r-xl border-l border-sv-hairline text-sv-on-surface-variant transition-colors hover:bg-sv-surface-high hover:text-sv-primary"
              >
                <Plus className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <Link
              href="/auth/sign-in"
              className="hidden md:inline-flex h-9 items-center rounded-xl px-3 text-sm font-semibold text-sv-on-surface-variant transition-colors hover:bg-sv-surface-high hover:text-sv-on-surface"
            >
              {t('nav_sign_in')}
            </Link>
          )}

          {/* Cart */}
          <Link
            href="/cart"
            aria-label={`Shopping cart (${cartCount} items)`}
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl text-sv-on-surface-variant transition-colors hover:bg-sv-surface-high hover:text-sv-on-surface"
          >
            <ShoppingCart className="h-4 w-4" />
            {cartCount > 0 && (
              <span
                data-testid="header-cart-badge"
                className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-sv-secondary px-1 text-[10px] font-bold text-sv-on-secondary-container tabular-nums"
              >
                {cartCount}
              </span>
            )}
          </Link>

          {/* Account (also hosts language, theme, notifications, sign in/out) */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Account menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-sv-hairline bg-sv-surface-low text-xs font-semibold text-sv-on-surface transition-colors hover:border-sv-primary cursor-pointer"
              >
                {mounted && isAuthenticated && profile.avatarInitials ? (
                  profile.avatarInitials
                ) : (
                  <User className="h-4 w-4" />
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
              {mounted && isAuthenticated ? (
                <>
                  <DropdownMenuLabel>
                    <p className="text-sm font-semibold text-sv-on-surface">{profile.fullName}</p>
                    <p className="truncate text-[11px] font-normal text-sv-on-surface-variant">
                      {profile.email}
                    </p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => router.push('/dashboard')}>
                    <LayoutDashboard className="h-4 w-4" /> {t('dash_overview')}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push('/dashboard/orders')}>
                    <Package className="h-4 w-4" /> {t('dash_orders')}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push('/wishlist')}>
                    <Heart className="h-4 w-4" /> {t('dash_wishlist')}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push('/dashboard/notifications')}>
                    <Bell className="h-4 w-4" /> {t('dash_notifications')}
                    {unreadNotifs > 0 && (
                      <span className="ml-auto rounded-full bg-sv-primary-container px-1.5 text-[10px] font-bold text-sv-on-primary-container tabular-nums">
                        {unreadNotifs}
                      </span>
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push('/dashboard/settings')}>
                    <Settings className="h-4 w-4" /> {t('dash_settings')}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => {
                      signOutDemo();
                      router.push('/auth/sign-in');
                    }}
                    className="text-sv-error focus:text-sv-error"
                  >
                    <LogOut className="h-4 w-4" /> {t('nav_sign_out')}
                  </DropdownMenuItem>
                </>
              ) : (
                <>
                  <DropdownMenuLabel>Account</DropdownMenuLabel>
                  <DropdownMenuItem onClick={() => router.push('/auth/sign-in')}>
                    <LogIn className="h-4 w-4" /> {t('nav_sign_in')}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push('/auth/register')}>
                    <User className="h-4 w-4" /> {t('nav_register')}
                  </DropdownMenuItem>
                </>
              )}
              <DropdownMenuSeparator />

              {/* Preferences live here instead of cluttering the header */}
              <div className="px-2 py-2">
                <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-sv-on-surface-variant">
                  <Globe className="h-3 w-3" /> Language
                </p>
                <div className="flex gap-1">
                  {LOCALES.map((loc) => (
                    <button
                      key={loc.code}
                      type="button"
                      onClick={() => setLocale(loc.code)}
                      className={cn(
                        'flex-1 rounded-lg border px-1.5 py-1 text-[11px] font-semibold uppercase transition-colors cursor-pointer',
                        locale === loc.code
                          ? 'border-sv-primary bg-sv-primary-container/15 text-sv-primary'
                          : 'border-sv-hairline text-sv-on-surface-variant hover:bg-sv-surface-high',
                      )}
                    >
                      {loc.label}
                    </button>
                  ))}
                </div>
                <p className="mb-1.5 mt-3 text-[10px] font-semibold uppercase tracking-wide text-sv-on-surface-variant">
                  Theme
                </p>
                <div className="flex gap-1">
                  {(
                    [
                      ['dark', Moon],
                      ['light', Sun],
                      ['system', Monitor],
                    ] as const
                  ).map(([mode, Icon]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setTheme(mode)}
                      aria-label={`${mode} theme`}
                      className={cn(
                        'flex flex-1 items-center justify-center gap-1 rounded-lg border py-1 text-[11px] font-medium capitalize transition-colors cursor-pointer',
                        theme === mode
                          ? 'border-sv-primary bg-sv-primary-container/15 text-sv-primary'
                          : 'border-sv-hairline text-sv-on-surface-variant hover:bg-sv-surface-high',
                      )}
                    >
                      <Icon className="h-3 w-3" />
                      {mode}
                    </button>
                  ))}
                </div>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Mobile menu */}
          <button
            type="button"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-sv-on-surface-variant transition-colors hover:bg-sv-surface-high lg:hidden cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="border-t border-sv-hairline bg-sv-surface px-4 py-4 lg:hidden">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sv-on-surface-variant" />
            <input
              type="search"
              aria-label="Search digital assets"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t('search_placeholder')}
              className="h-11 w-full rounded-xl border border-sv-hairline bg-sv-surface-low pl-9 pr-3 text-sm text-sv-on-surface"
            />
          </form>
          <nav className="mt-4 grid grid-cols-2 gap-2" aria-label="Mobile navigation">
            {navItems.map((item) => {
              const active = item.match(pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    'rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                    active
                      ? 'bg-sv-primary-container/15 text-sv-primary'
                      : 'bg-sv-surface-low text-sv-on-surface hover:bg-sv-surface-high',
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/wishlist"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl bg-sv-surface-low px-3 py-2.5 text-sm font-medium text-sv-on-surface hover:bg-sv-surface-high"
            >
              {t('dash_wishlist')}
            </Link>
          </nav>
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-sv-hairline pt-4">
            <Link
              href="/wallet"
              onClick={() => setMobileOpen(false)}
              className="text-sm font-semibold text-sv-secondary tabular-nums"
            >
              USD Wallet: {mounted && isAuthenticated ? balanceLabel : '—'}
            </Link>
            <Button asChild size="sm">
              <Link href="/wallet/deposit" onClick={() => setMobileOpen(false)}>
                <Plus className="h-3.5 w-3.5" />
                {t('nav_deposit')}
              </Link>
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
