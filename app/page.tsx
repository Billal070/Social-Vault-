'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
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
  ShieldCheck,
  Sparkles,
  Truck,
  Users,
  Wallet,
  Zap,
} from 'lucide-react';
import { marketplaceService } from '@/services/marketplace-service';
import { useVaultStore } from '@/store/use-vault-store';
import { useT } from '@/hooks/use-t';
import { useMounted } from '@/hooks/use-mounted';
import { useWalletBalance } from '@/hooks/use-wallet-balance';
import { formatUsd } from '@/lib/marketplace-logic';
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

function SectionHeading({
  title,
  subtitle,
  href,
}: {
  title: string;
  subtitle: string;
  href?: string;
}) {
  const { t } = useT();
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="max-w-2xl">
        <h2 className="font-display text-2xl font-bold tracking-tight text-sv-on-surface sm:text-3xl">
          {title}
        </h2>
        <p className="mt-2 text-sm text-sv-on-surface-variant">{subtitle}</p>
      </div>
      {href && (
        <Link
          href={href}
          className="hidden shrink-0 items-center gap-1 text-sm font-semibold text-sv-primary hover:underline sm:inline-flex"
        >
          {t('view_all')}
          <ChevronRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}

export default function HomePage() {
  const { t } = useT();
  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);
  const { balanceUsd: walletAvailableUsd } = useWalletBalance();
  const recentlyViewedIds = useVaultStore((s) => s.recentlyViewed);
  const catalogProducts = useVaultStore((s) => s.catalogProducts);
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
        .map((id) => catalogProducts.find((p) => p.id === id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p))
        .slice(0, 4)
    : [];

  const trustItems = [
    { icon: Truck, title: t('trust_instant_title'), desc: t('trust_instant_desc') },
    { icon: ShieldCheck, title: t('trust_verified_title'), desc: t('trust_verified_desc') },
    { icon: Sparkles, title: t('trust_support_title'), desc: t('trust_support_desc') },
  ];

  return (
    <main className="flex-1">
      {/* ---------------------------------------------------------------- Hero */}
      <section className="relative overflow-hidden border-b border-sv-hairline">
        <div className="pointer-events-none absolute inset-0 vault-grid-pattern" aria-hidden />
        <div className="sv-shell relative py-20 sm:py-24 lg:py-28">
          <div className="max-w-3xl">
            <p className="sv-eyebrow text-sv-primary">
              <Shield className="h-4 w-4" />
              {t('hero_kicker')}
            </p>

            <h1 className="mt-5 font-display text-4xl font-bold leading-[1.08] text-sv-on-surface sm:text-5xl lg:text-6xl">
              {t('hero_title')}
            </h1>

            <p className="mt-6 max-w-2xl text-base leading-relaxed text-sv-on-surface-variant sm:text-lg">
              {t('hero_subtitle')}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Button asChild size="lg" className="h-12 px-6 text-sm">
                <Link href="/catalog">
                  {t('hero_cta_explore')}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Link
                href="/wallet/deposit"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-sv-on-surface-variant transition-colors hover:text-sv-primary"
              >
                <Wallet className="h-4 w-4" />
                {t('hero_cta_deposit')}
              </Link>
            </div>
          </div>

          <ul className="mt-14 grid max-w-3xl grid-cols-1 gap-px overflow-hidden rounded-2xl border border-sv-hairline bg-sv-hairline sm:grid-cols-3">
            {trustItems.map(({ icon: Icon, title, desc }) => (
              <li key={title} className="flex items-start gap-3 bg-sv-surface-container p-5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sv-primary-container/12 text-sv-primary">
                  <Icon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-sv-on-surface">{title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-sv-on-surface-variant">
                    {desc}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------------------------------------------------------- Categories */}
      <section className="sv-shell sv-section" id="categories">
        <SectionHeading
          title={t('home_categories_title')}
          subtitle={t('home_categories_sub')}
          href="/catalog"
        />
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <Link
              key={cat.slug}
              href={cat.isUpcoming ? '/catalog' : `/category/${cat.slug}`}
              className="sv-card sv-card-interactive group flex items-center justify-between p-5"
            >
              <div className="flex min-w-0 items-center gap-4">
                <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-sv-primary-container/12 text-sv-primary">
                  {cat.imageUrl ? (
                    <Image
                      src={cat.imageUrl}
                      alt=""
                      fill
                      sizes="44px"
                      className="object-cover"
                    />
                  ) : (
                    <CategoryIcon name={cat.iconName} />
                  )}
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
              <ArrowRight className="h-4 w-4 shrink-0 text-sv-on-surface-variant transition-transform group-hover:translate-x-0.5 group-hover:text-sv-primary" />
            </Link>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------------------ Featured */}
      <section className="sv-shell sv-section pt-0" id="featured">
        <SectionHeading
          title={t('home_featured_title')}
          subtitle={t('home_featured_sub')}
          href="/catalog"
        />

        {featured.length === 0 ? (
          <div className="sv-card mt-8 px-6 py-14 text-center">
            <p className="font-display text-base font-semibold text-sv-on-surface">
              No products available yet.
            </p>
            <p className="mt-1 text-xs text-sv-on-surface-variant">
              New listings will appear here as soon as they are published to the marketplace.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* -------------------------------------------------- Wallet / value band */}
      <section className="border-y border-sv-hairline bg-sv-surface-low">
        <div className="sv-shell grid grid-cols-1 items-center gap-10 py-16 lg:grid-cols-2">
          <div className="max-w-xl">
            <p className="sv-eyebrow text-sv-secondary">
              <Zap className="h-4 w-4" />
              {t('home_promo_kicker')}
            </p>
            <h2 className="mt-4 font-display text-2xl font-bold tracking-tight text-sv-on-surface sm:text-3xl">
              {t('home_promo_title')}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-sv-on-surface-variant">
              {t('home_promo_desc')}
            </p>
            <Button asChild size="lg" className="mt-6">
              <Link href="/wallet/deposit">{t('home_promo_cta')}</Link>
            </Button>
          </div>

          <div className="sv-card p-6">
            <div className="flex items-center justify-between border-b border-sv-hairline pb-4">
              <div>
                <p className="text-xs font-medium text-sv-on-surface-variant">
                  {t('wallet_card_label')}
                </p>
                <p className="mt-1 font-display text-3xl font-bold text-sv-on-surface tabular-nums">
                  {signedIn ? formatUsd(walletAvailableUsd) : '—'}
                </p>
              </div>
              <span className="rounded-lg border border-sv-secondary/30 bg-sv-secondary/10 px-2.5 py-1 text-xs font-semibold text-sv-secondary">
                {signedIn ? t('wallet_card_ready') : 'Sign in required'}
              </span>
            </div>

            <div className="mt-4 space-y-2">
              <Link
                href="/orders"
                className="flex items-center justify-between rounded-xl bg-sv-surface-low p-3.5 transition-colors hover:bg-sv-surface-high"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-sv-primary-container/12 text-sv-primary">
                    <FileSpreadsheet className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-sv-on-surface">
                      {t('wallet_card_xlsx_title')}
                    </p>
                    <p className="text-xs text-sv-on-surface-variant">
                      {t('wallet_card_xlsx_sub')}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-sv-on-surface-variant">.XLSX</span>
              </Link>

              <Link
                href="/wallet/deposit"
                className="flex items-center justify-between rounded-xl bg-sv-surface-low p-3.5 transition-colors hover:bg-sv-surface-high"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-sv-secondary/12 text-sv-secondary">
                    <Wallet className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-sv-on-surface">
                      {t('wallet_card_deposit_title')}
                    </p>
                    <p className="text-xs text-sv-on-surface-variant">
                      {t('wallet_card_deposit_sub')}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-sv-on-surface-variant">USD</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- Popular */}
      {popular.length > 0 && (
        <section className="sv-shell sv-section">
          <SectionHeading
            title={t('home_popular_title')}
            subtitle={t('home_popular_sub')}
            href="/catalog"
          />
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {popular.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* ----------------------------------------------------- Recently viewed */}
      {recentlyViewedProducts.length > 0 && (
        <section className="sv-shell sv-section pt-0">
          <SectionHeading
            title={t('home_recent_title')}
            subtitle="Pick up where you left off."
            href="/recently-viewed"
          />
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {recentlyViewedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
