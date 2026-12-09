'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { marketplaceService } from '@/services/marketplace-service';
import { useVaultStore } from '@/store/use-vault-store';
import { useT } from '@/hooks/use-t';
import { useMounted } from '@/hooks/use-mounted';
import { formatUsd } from '@/lib/marketplace-logic';
import type { CatalogFilterState } from '@/types';
import { ProductCard } from './product-card';
import { Button } from '@/components/ui/button';
import { Checkbox, Switch } from '@/components/ui/controls';

interface CatalogViewProps {
  initialCategory?: string;
  initialSearch?: string;
  pageTitle?: string;
  pageSubtitle?: string;
}

const ITEMS_PER_PAGE = 6;

export function CatalogView({
  initialCategory,
  initialSearch = '',
  pageTitle,
  pageSubtitle,
}: CatalogViewProps) {
  const { t } = useT();
  const mounted = useMounted();
  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);
  const walletAvailableUsd = useVaultStore((s) => s.walletAvailableUsd);
  const signedIn = mounted && isAuthenticated;
  const searchHistory = useVaultStore((s) => s.searchHistory);
  const addSearchHistory = useVaultStore((s) => s.addSearchHistory);
  const removeSearchHistoryItem = useVaultStore((s) => s.removeSearchHistoryItem);
  const clearSearchHistory = useVaultStore((s) => s.clearSearchHistory);

  const [filters, setFilters] = useState<CatalogFilterState>({
    search: initialSearch,
    categories: initialCategory ? [initialCategory] : [],
    minPrice: 0,
    maxPrice: 350,
    inStockOnly: false,
    sortBy: 'featured',
  });
  const [page, setPage] = useState(1);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => marketplaceService.getCategories(),
  });

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['products', filters],
    queryFn: () => marketplaceService.getProducts(filters),
  });

  const totalPages = Math.max(1, Math.ceil(products.length / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginatedProducts = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return products.slice(start, start + ITEMS_PER_PAGE);
  }, [products, safePage]);

  const toggleCategory = (slug: string) => {
    setPage(1);
    setFilters((prev) => ({
      ...prev,
      categories: prev.categories.includes(slug)
        ? prev.categories.filter((c) => c !== slug)
        : [...prev.categories, slug],
    }));
  };

  const clearFilters = () => {
    setPage(1);
    setFilters({
      search: '',
      categories: initialCategory ? [initialCategory] : [],
      minPrice: 0,
      maxPrice: 350,
      inStockOnly: false,
      sortBy: 'featured',
    });
  };

  const hasActiveFilters =
    filters.search.trim().length > 0 ||
    filters.categories.length > (initialCategory ? 1 : 0) ||
    filters.maxPrice < 350 ||
    filters.inStockOnly;

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="mb-1.5 text-xs font-medium text-sv-secondary">
            Social Vault · USD Digital Marketplace
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-sv-on-surface">
            {pageTitle ?? t('catalog_title')}
          </h1>
          {pageSubtitle && (
            <p className="mt-1.5 max-w-2xl text-sm text-sv-on-surface-variant">{pageSubtitle}</p>
          )}
        </div>

        <Link
          href="/wallet"
          className="inline-flex items-center gap-3 self-start rounded-xl border border-sv-outline-variant bg-sv-surface-low px-4 py-2.5 transition-colors hover:border-sv-primary md:self-auto"
        >
          <Wallet className="h-5 w-5 text-sv-secondary" />
          <div>
            <p className="text-[11px] font-medium text-sv-on-surface-variant">
              {t('wallet_available')}
            </p>
            <p className="text-sm font-bold text-sv-secondary tabular-nums">
              {signedIn ? formatUsd(walletAvailableUsd) : '—'}
            </p>
          </div>
        </Link>
      </div>

      {/* Main Split: 260px Sidebar + Results */}
      <div className="flex flex-col items-start gap-8 lg:flex-row">
        {/* Left Filter Sidebar */}
        <aside className="w-full shrink-0 space-y-6 rounded-xl border border-sv-outline-variant bg-sv-surface-low p-5 lg:sticky lg:top-24 lg:w-[270px]">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-sv-on-surface">
              <SlidersHorizontal className="h-3.5 w-3.5 text-sv-primary" />
              Filters
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 text-xs font-medium text-sv-primary hover:underline cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                {t('catalog_clear_filters')}
              </button>
            )}
          </div>

          {/* Keyword Filter */}
          <div>
            <label
              htmlFor="catalog-keyword"
              className="mb-2 block text-xs font-medium text-sv-on-surface-variant"
            >
              {t('catalog_filter_keywords')}
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sv-on-surface-variant" />
              <input
                id="catalog-keyword"
                type="text"
                value={filters.search}
                onChange={(e) => {
                  setPage(1);
                  setFilters((f) => ({ ...f, search: e.target.value }));
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && filters.search.trim()) {
                    addSearchHistory(filters.search.trim());
                  }
                }}
                placeholder="BM5, 2018, US, SKU..."
                className="h-9 w-full rounded-lg border border-sv-outline-variant bg-sv-surface-lowest pl-9 pr-3 text-sm text-sv-on-surface placeholder:text-sv-outline focus:border-sv-primary focus:outline-none"
              />
            </div>
            {mounted && searchHistory.length > 0 && (
              <div className="mt-2.5 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-sv-on-surface-variant">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    Recent
                  </span>
                  <button
                    type="button"
                    onClick={clearSearchHistory}
                    className="text-sv-primary hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {searchHistory.slice(0, 5).map((term) => (
                    <span
                      key={term}
                      className="inline-flex items-center gap-1 rounded-md border border-sv-outline-variant bg-sv-surface-container px-2 py-0.5 text-[11px] text-sv-on-surface"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setPage(1);
                          setFilters((f) => ({ ...f, search: term }));
                        }}
                        className="hover:text-sv-primary cursor-pointer"
                      >
                        {term}
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${term} from recent searches`}
                        onClick={() => removeSearchHistoryItem(term)}
                        className="text-sv-on-surface-variant hover:text-sv-on-surface cursor-pointer"
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <hr className="border-sv-outline-variant" />

          {/* Category Checkboxes */}
          <div>
            <h2 className="mb-3 text-xs font-semibold text-sv-on-surface-variant">
              {t('catalog_categories')}
            </h2>
            <div className="space-y-2.5">
              {categories
                .filter((c) => !c.isUpcoming)
                .map((cat) => {
                  const checked = filters.categories.includes(cat.slug);
                  return (
                    <label
                      key={cat.slug}
                      className="flex cursor-pointer items-center justify-between gap-2 text-sm"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Checkbox
                          checked={checked}
                          onCheckedChange={() => toggleCategory(cat.slug)}
                        />
                        <span className="truncate text-sv-on-surface">{cat.shortLabel}</span>
                      </span>
                      <span className="text-xs text-sv-outline tabular-nums">{cat.itemCount}</span>
                    </label>
                  );
                })}
            </div>
          </div>

          <hr className="border-sv-outline-variant" />

          {/* Price Range */}
          <div>
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-semibold text-sv-on-surface-variant">
                {t('catalog_price_range')}
              </span>
              <span className="font-semibold text-sv-primary tabular-nums">
                $0 – ${filters.maxPrice}
              </span>
            </div>
            <input
              aria-label="Maximum price in USD"
              type="range"
              min={20}
              max={350}
              step={5}
              value={filters.maxPrice}
              onChange={(e) => {
                setPage(1);
                setFilters((f) => ({ ...f, maxPrice: Number(e.target.value) }));
              }}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-sv-surface-high accent-sv-primary-container"
            />
            <div className="mt-1.5 flex justify-between text-[11px] text-sv-outline tabular-nums">
              <span>$0</span>
              <span>$350</span>
            </div>
          </div>

          <hr className="border-sv-outline-variant" />

          {/* In Stock Switch */}
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-sv-on-surface">{t('catalog_in_stock')}</p>
              <p className="text-xs text-sv-on-surface-variant">{t('catalog_in_stock_sub')}</p>
            </div>
            <Switch
              aria-label={t('catalog_in_stock')}
              checked={filters.inStockOnly}
              onCheckedChange={(checked) => {
                setPage(1);
                setFilters((f) => ({ ...f, inStockOnly: checked }));
              }}
            />
          </div>

          <hr className="border-sv-outline-variant" />

          {/* Order Downloads Note */}
          <div className="rounded-lg border border-sv-outline-variant bg-sv-surface-container p-3">
            <div className="flex items-center gap-2 text-xs font-medium text-sv-on-surface">
              <Zap className="h-4 w-4 text-sv-secondary" />
              <span>Order Downloads</span>
            </div>
            <p className="mt-1 text-[11px] text-sv-on-surface-variant">
              Access your purchased digital files anytime from your Order Details or Downloads page.
            </p>
          </div>
        </aside>

        {/* Right Product Grid Area */}
        <section className="w-full min-w-0 flex-1">
          {/* Sort & Results Count Bar */}
          <div className="mb-6 flex flex-col justify-between gap-3 rounded-xl border border-sv-outline-variant bg-sv-surface-low px-5 py-3.5 sm:flex-row sm:items-center">
            <p className="text-sm text-sv-on-surface-variant">
              Showing{' '}
              <span className="font-semibold text-sv-on-surface tabular-nums">
                {paginatedProducts.length}
              </span>{' '}
              of{' '}
              <span className="font-semibold text-sv-on-surface tabular-nums">
                {products.length}
              </span>{' '}
              digital products
            </p>
            <div className="flex items-center gap-2.5">
              <label
                htmlFor="catalog-sort"
                className="text-xs font-medium text-sv-on-surface-variant whitespace-nowrap"
              >
                {t('catalog_sort_by')}
              </label>
              <select
                id="catalog-sort"
                value={filters.sortBy}
                onChange={(e) => {
                  setPage(1);
                  setFilters((f) => ({
                    ...f,
                    sortBy: e.target.value as CatalogFilterState['sortBy'],
                  }));
                }}
                className="h-9 rounded-lg border border-sv-outline-variant bg-sv-surface-lowest px-3 text-sm text-sv-on-surface focus:border-sv-primary focus:outline-none"
              >
                <option value="featured">{t('sort_featured')}</option>
                <option value="popular">{t('sort_popular')}</option>
                <option value="newest">{t('sort_newest')}</option>
                <option value="rating">{t('sort_rating')}</option>
                <option value="price-asc">{t('sort_price_asc')}</option>
                <option value="price-desc">{t('sort_price_desc')}</option>
              </select>
            </div>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-[360px] animate-pulse rounded-xl border border-sv-outline-variant bg-sv-surface-container"
                />
              ))}
            </div>
          ) : paginatedProducts.length === 0 ? (
            <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-12 text-center">
              <p className="font-display text-lg font-semibold text-sv-on-surface">
                {hasActiveFilters
                  ? 'No products match your current filters.'
                  : 'No products available yet.'}
              </p>
              <p className="mt-1.5 text-sm text-sv-on-surface-variant">
                {hasActiveFilters
                  ? 'Try clearing your keyword, raising the maximum price, or turning off In Stock Only.'
                  : 'Products will appear here as soon as listings are added to the catalog.'}
              </p>
              {hasActiveFilters && (
                <Button className="mt-5" onClick={clearFilters}>
                  {t('catalog_clear_filters')}
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
              {paginatedProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <nav
              aria-label="Catalog pagination"
              className="mt-8 flex items-center justify-between rounded-xl border border-sv-outline-variant bg-sv-surface-low px-5 py-3"
            >
              <Button
                variant="ghost"
                size="sm"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              <div className="flex items-center gap-1.5 tabular-nums">
                {Array.from({ length: totalPages }).map((_, idx) => {
                  const num = idx + 1;
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setPage(num)}
                      className={`h-8 w-8 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        safePage === num
                          ? 'bg-sv-primary-container text-sv-on-primary-container'
                          : 'text-sv-on-surface-variant hover:bg-sv-surface-high hover:text-sv-on-surface'
                      }`}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>
              <Button
                variant="ghost"
                size="sm"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </nav>
          )}
        </section>
      </div>
    </main>
  );
}
