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
  const markNotificationRead = useVaultStore((s) => s.markNotificationRead);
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

  const { data: suggestions = [] } = useQuery({
    queryKey: ['search-suggestions', searchTerm],
    queryFn: () => marketplaceService.searchSuggestions(searchTerm),
    enabled: searchTerm.trim().length > 0,
  });

  const cartCount = mounted ? cart.reduce((acc, i) => acc + i.quantity, 0) : 0;
  const unreadNotifs = mounted ? notifications.filter((n) => !n.read).length : 0;

  const navItems = [
    { href: '/', label: t('nav_marketplace'), active: pathname === '/' },
    {
      href: '/catalog',
      label: t('nav_catalog'),
      active: pathname.startsWith('/catalog') || pathname.startsWith('/category'),
    },
    {
      href: '/orders',
      label: t('nav_library'),
      active: pathname.startsWith('/orders'),
    },
    {
      href: '/wallet',
      label: t('nav_wallet'),
      active: pathname.startsWith('/wallet'),
    },
    {
      href: '/dashboard',
      label: t('nav_dashboard'),
      active: pathname.startsWith('/dashboard'),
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

  return (
    <header className="sticky top-0 z-40 w-full border-b border-sv-outline-variant bg-sv-surface-container/85 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Left: Brand & Search */}
        <div className="flex items-center gap-5 min-w-0">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2.5 text-sv-on-surface transition-opacity hover:opacity-90"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sv-primary-container text-sv-on-primary-container">
              <Shield className="h-4 w-4 stroke-[2.2]" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap">
              {t('brand')}
            </span>
          </Link>

          {/* Desktop Search with Autocomplete */}
          <div ref={searchContainerRef} className="relative hidden xl:block w-64">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sv-on-surface-variant" />
              <input
                type="search"
                aria-label="Search digital assets"
                value={searchTerm}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t('search_placeholder')}
                className="h-9 w-full rounded-xl border border-sv-outline-variant bg-sv-surface-lowest pl-9 pr-3 text-sm text-sv-on-surface placeholder:text-sv-outline focus:border-sv-primary focus:outline-none focus:ring-1 focus:ring-sv-primary transition-colors"
              />
            </form>
            {searchFocused && searchTerm.trim().length === 0 && mounted && searchHistory.length > 0 && (
              <div className="absolute left-0 right-0 top-11 z-50 overflow-hidden rounded-xl border border-sv-outline-variant bg-sv-surface-container shadow-2xl">
                <div className="flex items-center justify-between border-b border-sv-outline-variant px-3.5 py-2">
                  <span className="text-[11px] font-semibold text-sv-on-surface-variant">
                    Recent Searches
                  </span>
                  <button
                    type="button"
                    onClick={clearSearchHistory}
                    className="text-[11px] font-medium text-sv-primary hover:underline cursor-pointer"
                  >
                    Clear all
                  </button>
                </div>
                <ul className="divide-y divide-sv-outline-variant">
                  {searchHistory.map((term) => (
                    <li
                      key={term}
                      className="flex items-center justify-between gap-2 px-3.5 py-2 hover:bg-sv-surface-high transition-colors"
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
                        <Clock className="h-3.5 w-3.5 text-sv-on-surface-variant shrink-0" />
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
              <div className="absolute left-0 right-0 top-11 z-50 overflow-hidden rounded-xl border border-sv-outline-variant bg-sv-surface-container shadow-2xl">
                {suggestions.length === 0 ? (
                  <p className="px-4 py-3 text-xs text-sv-on-surface-variant">
                    {t('search_no_results')}
                  </p>
                ) : (
                  <ul className="divide-y divide-sv-outline-variant">
                    {suggestions.map((item) => (
                      <li key={item.id}>
                        <Link
                          href={`/product/${item.slug}`}
                          onClick={() => {
                            addSearchHistory(item.name);
                            setSearchFocused(false);
                            setSearchTerm('');
                          }}
                          className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-sv-surface-high transition-colors"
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
        </div>

        {/* Center: Primary Navigation */}
        <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-5">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'whitespace-nowrap shrink-0 text-xs font-medium transition-colors py-1',
                item.active
                  ? 'text-sv-primary font-semibold border-b-2 border-sv-primary'
                  : 'text-sv-on-surface-variant hover:text-sv-on-surface',
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Language Switcher (Desktop/Tablet) */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Switch language"
                className="hidden sm:inline-flex h-9 items-center gap-1 rounded-xl px-2 text-xs font-medium text-sv-on-surface-variant hover:bg-sv-surface-high hover:text-sv-on-surface transition-colors cursor-pointer"
              >
                <Globe className="h-4 w-4" />
                <span className="uppercase">{mounted ? locale : 'EN'}</span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Language</DropdownMenuLabel>
              {LOCALES.map((loc) => (
                <DropdownMenuItem
                  key={loc.code}
                  onClick={() => setLocale(loc.code)}
                  className={cn(locale === loc.code && 'text-sv-primary font-semibold')}
                >
                  <span className="w-6 text-xs uppercase text-sv-on-surface-variant">
                    {loc.label}
                  </span>
                  <span>{loc.nativeLabel}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Theme Switcher (Desktop/Tablet) */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Switch color theme"
                className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-xl text-sv-on-surface-variant hover:bg-sv-surface-high hover:text-sv-on-surface transition-colors cursor-pointer"
              >
                {mounted && theme === 'light' ? (
                  <Sun className="h-4 w-4" />
                ) : mounted && theme === 'system' ? (
                  <Monitor className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Theme</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => setTheme('dark')}>
                <Moon className="h-4 w-4" /> Dark
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme('light')}>
                <Sun className="h-4 w-4" /> Light
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme('system')}>
                <Monitor className="h-4 w-4" /> System
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Notification Bell */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={`Notifications (${unreadNotifs} unread)`}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl text-sv-on-surface-variant hover:bg-sv-surface-high hover:text-sv-on-surface transition-colors cursor-pointer"
              >
                <Bell className="h-4 w-4" />
                {unreadNotifs > 0 && (
                  <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-sv-primary-container px-1 text-[10px] font-bold text-sv-on-primary-container tabular-nums">
                    {unreadNotifs}
                  </span>
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80 p-0">
              <div className="flex items-center justify-between border-b border-sv-outline-variant px-3.5 py-2.5">
                <span className="text-xs font-semibold text-sv-on-surface">
                  Notifications ({unreadNotifs})
                </span>
                {unreadNotifs > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="text-[11px] font-medium text-sv-primary hover:underline cursor-pointer"
                  >
                    {t('mark_all_read')}
                  </button>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-sv-outline-variant">
                {notifications.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs text-sv-on-surface-variant">
                    You&apos;re all caught up.
                  </p>
                ) : (
                  notifications.slice(0, 5).map((n) => (
                    <Link
                      key={n.id}
                      href={n.href ?? '/dashboard/notifications'}
                      onClick={() => markNotificationRead(n.id)}
                      className={cn(
                        'block px-3.5 py-2.5 transition-colors hover:bg-sv-surface-high',
                        !n.read && 'bg-sv-primary-container/5',
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-sv-primary">
                          {n.category}
                        </span>
                        {!n.read && (
                          <span className="text-[10px] font-semibold text-sv-secondary">New</span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs font-medium text-sv-on-surface">{n.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-sv-on-surface-variant">
                        {n.message}
                      </p>
                    </Link>
                  ))
                )}
              </div>
              <div className="border-t border-sv-outline-variant p-2">
                <Link
                  href="/dashboard/notifications"
                  className="block rounded-lg py-1.5 text-center text-xs font-medium text-sv-primary hover:bg-sv-surface-high"
                >
                  View all notifications
                </Link>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Wallet Balance */}
          <Link
            href="/wallet"
            className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-sv-outline-variant bg-sv-surface-lowest px-3 py-1.5 text-xs transition-colors hover:border-sv-primary"
          >
            <Wallet className="h-3.5 w-3.5 text-sv-secondary" />
            <span className="font-semibold text-sv-secondary tabular-nums">
              {mounted && isAuthenticated
                ? privacy.maskBalanceInHeader
                  ? '••••••'
                  : formatUsd(walletAvailableUsd)
                : '—'}
            </span>
          </Link>

          {/* Deposit CTA */}
          <Button asChild size="sm" className="hidden sm:inline-flex h-9 px-3.5 text-xs">
            <Link href="/wallet/deposit">{t('nav_deposit')}</Link>
          </Button>

          {/* Cart Button */}
          <Link
            href="/cart"
            aria-label={`Shopping cart (${cartCount} items)`}
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl text-sv-on-surface-variant hover:bg-sv-surface-high hover:text-sv-on-surface transition-colors"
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

          {/* Account Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Account menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-sv-outline-variant bg-sv-surface-low text-xs font-semibold text-sv-on-surface hover:border-sv-primary transition-colors cursor-pointer"
              >
                {mounted && isAuthenticated && profile.avatarInitials ? (
                  profile.avatarInitials
                ) : (
                  <User className="h-4 w-4" />
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              {mounted && isAuthenticated ? (
                <>
                  <DropdownMenuLabel>
                    <p className="text-sm font-semibold text-sv-on-surface">{profile.fullName}</p>
                    <p className="text-[11px] font-normal text-sv-on-surface-variant truncate">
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
                  <DropdownMenuItem onClick={() => router.push('/dashboard/profile')}>
                    <User className="h-4 w-4" /> {t('dash_profile')}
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
                  <DropdownMenuItem onClick={() => router.push('/auth/sign-in')}>
                    <LogIn className="h-4 w-4" /> {t('nav_sign_in')}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push('/auth/register')}>
                    <User className="h-4 w-4" /> {t('nav_register')}
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-sv-on-surface-variant hover:bg-sv-surface-high lg:hidden cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-sv-outline-variant bg-sv-surface-low px-4 py-4 lg:hidden space-y-4">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sv-on-surface-variant" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t('search_placeholder')}
              className="h-10 w-full rounded-xl border border-sv-outline-variant bg-sv-surface-lowest pl-9 pr-3 text-sm text-sv-on-surface"
            />
          </form>
          <div className="grid grid-cols-2 gap-2">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  'rounded-xl border px-3 py-2 text-xs font-medium',
                  item.active
                    ? 'border-sv-primary bg-sv-primary-container/10 text-sv-primary'
                    : 'border-sv-outline-variant bg-sv-surface-container text-sv-on-surface',
                )}
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/wishlist"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl border border-sv-outline-variant bg-sv-surface-container px-3 py-2 text-xs font-medium text-sv-on-surface"
            >
              {t('dash_wishlist')}
            </Link>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sv-outline-variant pt-3">
            <div className="flex items-center gap-1">
              {LOCALES.map((loc) => (
                <button
                  key={loc.code}
                  type="button"
                  onClick={() => setLocale(loc.code)}
                  className={cn(
                    'rounded-lg border px-2 py-1 text-[11px] font-semibold uppercase cursor-pointer',
                    locale === loc.code
                      ? 'border-sv-primary bg-sv-primary-container/20 text-sv-primary'
                      : 'border-sv-outline-variant bg-sv-surface-container text-sv-on-surface-variant',
                  )}
                >
                  {loc.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1">
              {(['dark', 'light', 'system'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setTheme(mode)}
                  className={cn(
                    'rounded-lg border px-2 py-1 text-[11px] font-medium capitalize cursor-pointer',
                    theme === mode
                      ? 'border-sv-primary bg-sv-primary-container/20 text-sv-primary'
                      : 'border-sv-outline-variant bg-sv-surface-container text-sv-on-surface-variant',
                  )}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 pt-2 border-t border-sv-outline-variant">
            <Link
              href="/wallet"
              onClick={() => setMobileOpen(false)}
              className="text-xs font-semibold text-sv-secondary tabular-nums"
            >
              USD Wallet: {mounted && isAuthenticated ? formatUsd(walletAvailableUsd) : '—'}
            </Link>
            <Button asChild size="sm">
              <Link href="/wallet/deposit" onClick={() => setMobileOpen(false)}>
                {t('nav_deposit')}
              </Link>
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
