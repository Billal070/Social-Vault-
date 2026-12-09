'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  BadgeCheck,
  ChevronRight,
  FileSpreadsheet,
  Globe,
  Layers,
  Megaphone,
  Shield,
  Users,
  Wallet,
  Zap,
} from 'lucide-react';
import { marketplaceService } from '@/services/marketplace-service';
import { useVaultStore } from '@/store/use-vault-store';
import { useT } from '@/hooks/use-t';
import { useMounted } from '@/hooks/use-mounted';
import { formatUsd } from '@/lib/marketplace-logic';
import { PRODUCTS } from '@/data/mock-data';
import { ProductCard } from '@/components/products/product-card';
import { Button } from '@/components/ui/button';
import type { Category } from '@/types';

function CategoryIcon({ name }: { name: Category['iconName'] }) {
  switch (name) {
    case 'shield':
      return <Shield className="h-5 w-5" />;
    case 'users':
      return <Users className="h-5 w-5" />;
    case 'megaphone':
      return <Megaphone className="h-5 w-5" />;
    case 'badge-check':
      return <BadgeCheck className="h-5 w-5" />;
    case 'globe':
      return <Globe className="h-5 w-5" />;
    default:
      return <Layers className="h-5 w-5" />;
  }
}

export default function HomePage() {
  const { t } = useT();
  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);
  const walletAvailableUsd = useVaultStore((s) => s.walletAvailableUsd);
  const recentlyViewedIds = useVaultStore((s) => s.recentlyViewed);
  const mounted = useMounted();
  const signedIn = mounted && isAuthenticated;

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => marketplaceService.getCategories(),
  });

  const { data: featured = [] } = useQuery({
    queryKey: ['featured-products'],
    queryFn: () => marketplaceService.getFeaturedProducts(),
  });

  const { data: popular = [] } = useQuery({
    queryKey: ['popular-products'],
    queryFn: () => marketplaceService.getPopularProducts(),
  });

  const recentlyViewedProducts = mounted
    ? recentlyViewedIds
        .map((id) => PRODUCTS.find((p) => p.id === id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p))
        .slice(0, 4)
    : [];

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 space-y-20 px-4 py-12 sm:px-6 lg:px-8">
      {/* Hero Section (Matches Stitch Homepage Reference) */}
      <section className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <p className="inline-flex items-center gap-2 text-xs font-semibold text-sv-secondary">
            <Shield className="h-4 w-4" />
            <span>{t('hero_kicker')}</span>
          </p>

          <h1 className="font-display text-4xl font-bold tracking-tight text-sv-on-surface sm:text-5xl leading-[1.12]">
            {t('hero_title')}
          </h1>

          <p className="max-w-2xl text-base leading-relaxed text-sv-on-surface-variant">
            {t('hero_subtitle')}
          </p>

          <div className="flex flex-wrap items-center gap-3.5 pt-2">
            <Button asChild size="lg">
              <Link href="/catalog">
                <span>{t('hero_cta_explore')}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href="/wallet/deposit">
                <Wallet className="h-4 w-4 text-sv-secondary" />
                <span>{t('hero_cta_deposit')}</span>
              </Link>
            </Button>
          </div>
        </div>

        {/* Hero Right: Live Wallet & Order Overview Card */}
        <div className="lg:col-span-5">
          <div className="space-y-5 rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6">
            <div className="flex items-center justify-between border-b border-sv-outline-variant pb-4">
              <div>
                <p className="text-xs font-medium text-sv-on-surface-variant">
                  {t('wallet_card_label')}
                </p>
                <p className="mt-1 font-display text-2xl font-bold text-sv-secondary tabular-nums">
                  {signedIn ? formatUsd(walletAvailableUsd) : '—'}
                </p>
              </div>
              <span className="rounded-lg border border-sv-secondary/35 bg-sv-secondary/10 px-2.5 py-1 text-xs font-semibold text-sv-secondary">
                {signedIn ? t('wallet_card_ready') : 'Sign In Required'}
              </span>
            </div>

            <div className="space-y-3">
              <Link
                href="/dashboard/downloads"
                className="flex items-center justify-between rounded-xl border border-sv-outline-variant bg-sv-surface-low p-3.5 transition-colors hover:border-sv-primary"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sv-primary-container/15 text-sv-primary">
                    <FileSpreadsheet className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-sv-on-surface">
                      {t('wallet_card_xlsx_title')}
                    </p>
                    <p className="text-xs text-sv-on-surface-variant">
                      {t('wallet_card_xlsx_sub')}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-sv-secondary tabular-nums">
                  .XLSX
                </span>
              </Link>

              <Link
                href="/wallet/deposit"
                className="flex items-center justify-between rounded-xl border border-sv-outline-variant bg-sv-surface-low p-3.5 transition-colors hover:border-sv-primary"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sv-secondary/15 text-sv-secondary">
                    <Wallet className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-sv-on-surface">
                      {t('wallet_card_deposit_title')}
                    </p>
                    <p className="text-xs text-sv-on-surface-variant">
                      {t('wallet_card_deposit_sub')}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-sv-secondary tabular-nums">
                  USD
                </span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 6-Card Digital Product Categories Grid */}
      <section className="space-y-6" id="categories">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-sv-on-surface sm:text-3xl">
              {t('home_categories_title')}
            </h2>
            <p className="mt-1 text-sm text-sv-on-surface-variant">
              {t('home_categories_sub')}
            </p>
          </div>
          <Link
            href="/catalog"
            className="hidden items-center gap-1 text-xs font-semibold text-sv-primary hover:underline sm:inline-flex"
          >
            <span>{t('view_all')}</span>
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <Link
              key={cat.slug}
              href={cat.isUpcoming ? '/catalog' : `/category/${cat.slug}`}
              className="group flex items-center justify-between rounded-xl border border-sv-outline-variant bg-sv-surface-container p-5 transition-all duration-200 hover:border-sv-primary/60 hover:bg-sv-surface-high"
            >
              <div className="flex items-center gap-4 min-w-0">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sv-primary-container/15 text-sv-primary transition-transform group-hover:scale-105">
                  <CategoryIcon name={cat.iconName} />
                </div>
                <div className="min-w-0">
                  <h3 className="truncate text-base font-semibold text-sv-on-surface">
                    {cat.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-sv-on-surface-variant tabular-nums">
                    {cat.isUpcoming
                      ? 'Planned for upcoming releases'
                      : cat.itemCount > 0
                        ? `${cat.itemCount} verified listings`
                        : 'Browse category'}
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-sv-on-surface-variant transition-transform group-hover:translate-x-0.5 group-hover:text-sv-on-surface" />
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className="space-y-6" id="featured">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-sv-on-surface sm:text-3xl">
              {t('home_featured_title')}
            </h2>
            <p className="mt-1 text-sm text-sv-on-surface-variant">
              {t('home_featured_sub')}
            </p>
          </div>
          <Link
            href="/catalog"
            className="inline-flex items-center gap-1 text-xs font-semibold text-sv-primary hover:underline"
          >
            <span>{t('view_all')}</span>
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        {featured.length === 0 ? (
          <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container px-6 py-12 text-center">
            <p className="font-display text-base font-semibold text-sv-on-surface">
              No products available yet.
            </p>
            <p className="mt-1 text-xs text-sv-on-surface-variant">
              New listings will appear here as soon as they are published to the marketplace.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Promotional Banner */}
      <section className="flex flex-col items-start justify-between gap-6 rounded-xl border border-sv-outline-variant bg-sv-surface-container p-8 md:flex-row md:items-center md:p-10">
        <div className="max-w-2xl space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-sv-secondary">
            <Zap className="h-4 w-4" />
            <span>{t('home_promo_kicker')}</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-sv-on-surface">
            {t('home_promo_title')}
          </h2>
          <p className="text-sm leading-relaxed text-sv-on-surface-variant">
            {t('home_promo_desc')}
          </p>
        </div>
        <Button asChild size="lg" className="shrink-0">
          <Link href="/wallet/deposit">{t('home_promo_cta')}</Link>
        </Button>
      </section>

      {/* Popular Products */}
      {popular.length > 0 && (
        <section className="space-y-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-sv-on-surface sm:text-3xl">
                {t('home_popular_title')}
              </h2>
              <p className="mt-1 text-sm text-sv-on-surface-variant">
                {t('home_popular_sub')}
              </p>
            </div>
            <Link
              href="/catalog"
              className="inline-flex items-center gap-1 text-xs font-semibold text-sv-primary hover:underline"
            >
              <span>{t('view_all')}</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {popular.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed Strip */}
      {recentlyViewedProducts.length > 0 && (
        <section className="space-y-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-sv-on-surface">
                {t('home_recent_title')}
              </h2>
            </div>
            <Link
              href="/recently-viewed"
              className="inline-flex items-center gap-1 text-xs font-semibold text-sv-primary hover:underline"
            >
              <span>{t('view_all')}</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {recentlyViewedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
