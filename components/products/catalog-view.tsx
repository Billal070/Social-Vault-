'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, SlidersHorizontal, Wallet, X } from 'lucide-react';
import { marketplaceService } from '@/services/marketplace-service';
import { useVaultStore } from '@/store/use-vault-store';
import { useT } from '@/hooks/use-t';
import { useMounted } from '@/hooks/use-mounted';
import { useWalletBalance } from '@/hooks/use-wallet-balance';
import { formatUsd } from '@/lib/marketplace-logic';
import type { CatalogFilterState } from '@/types';
import { ProductCard } from './product-card';
import { CatalogFilterPanel } from './catalog-filters';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet';

interface CatalogViewProps {
  initialCategory?: string;
  initialSearch?: string;
  pageTitle?: string;
  pageSubtitle?: string;
}

const ITEMS_PER_PAGE = 6;
const MAX_PRICE = 350;

export function CatalogView({
  initialCategory,
  initialSearch = '',
  pageTitle,
  pageSubtitle,
}: CatalogViewProps) {
  const { t } = useT();
  const mounted = useMounted();
  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);
  const { balanceUsd: walletAvailableUsd } = useWalletBalance();
  const signedIn = mounted && isAuthenticated;
  const addSearchHistory = useVaultStore((s) => s.addSearchHistory);

  const [filters, setFilters] = useState<CatalogFilterState>({
    search: initialSearch,
    categories: initialCategory ? [initialCategory] : [],
    minPrice: 0,
    maxPrice: MAX_PRICE,
    inStockOnly: false,
    sortBy: 'featured',
  });
  const [page, setPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);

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

  const syncCategoryRoute = (nextCategories: string[]) => {
    if (!initialCategory) return;
    if (nextCategories.includes(initialCategory)) return;
    if (typeof window === 'undefined') return;
    window.history.replaceState(null, '', '/catalog');
  };

  const toggleCategory = (slug: string) => {
    setPage(1);
    const nextCategories = filters.categories.includes(slug)
      ? filters.categories.filter((c) => c !== slug)
      : [...filters.categories, slug];
    // Leaving a /category/<slug> route? Drop the route from the URL so a
    // refresh never restores a category the Buyer just removed.
    syncCategoryRoute(nextCategories);
    setFilters((prev) => ({ ...prev, categories: nextCategories }));
  };

  const setKeyword = (value: string) => {
    setPage(1);
    setFilters((f) => ({ ...f, search: value }));
  };

  const setMaxPrice = (value: number) => {
    setPage(1);
    setFilters((f) => ({ ...f, maxPrice: value }));
  };

  const setInStockOnly = (value: boolean) => {
    setPage(1);
    setFilters((f) => ({ ...f, inStockOnly: value }));
  };

  const clearFilters = () => {
    setPage(1);
    syncCategoryRoute([]);
    setFilters({
      search: '',
      categories: [],
      minPrice: 0,
      maxPrice: MAX_PRICE,
      inStockOnly: false,
      sortBy: 'featured',
    });
  };

  const hasActiveFilters =
    filters.search.trim().length > 0 ||
    filters.categories.length > 0 ||
    filters.maxPrice < MAX_PRICE ||
    filters.inStockOnly;

  const activeFilterCount =
    (filters.search.trim() ? 1 : 0) +
    filters.categories.length +
    (filters.maxPrice < MAX_PRICE ? 1 : 0) +
    (filters.inStockOnly ? 1 : 0);

  const activeChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; onRemove: () => void }> = [];
    if (filters.search.trim()) {
      chips.push({
        key: 'search',
        label: `“${filters.search.trim()}”`,
        onRemove: () => setKeyword(''),
      });
    }
    filters.categories.forEach((slug) => {
      const cat = categories.find((c) => c.slug === slug);
      chips.push({
        key: `category-${slug}`,
        label: cat?.shortLabel ?? slug,
        onRemove: () => toggleCategory(slug),
      });
    });
    if (filters.maxPrice < MAX_PRICE) {
      chips.push({
        key: 'price',
        label: `Under $${filters.maxPrice}`,
        onRemove: () => setMaxPrice(MAX_PRICE),
      });
    }
    if (filters.inStockOnly) {
      chips.push({
        key: 'stock',
        label: t('catalog_in_stock'),
        onRemove: () => setInStockOnly(false),
      });
    }
    return chips;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, categories]);

  const renderFilterPanel = (showTitle: boolean, showNote = false) => (
    <CatalogFilterPanel
      filters={filters}
      categories={categories}
      hasActiveFilters={hasActiveFilters}
      showTitle={showTitle}
      showNote={showNote}
      onKeywordChange={setKeyword}
      onKeywordCommit={(term) => addSearchHistory(term)}
      onToggleCategory={toggleCategory}
      onMaxPriceChange={setMaxPrice}
      onInStockChange={setInStockOnly}
      onClear={clearFilters}
    />
  );

  return (
    <main className="sv-shell flex-1 py-7 sm:py-9">
      {/* Page header */}
      <header className="border-b border-sv-hairline pb-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-sv-secondary">
              Social Vault · USD Digital Marketplace
            </p>
            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-sv-on-surface sm:text-3xl">
              {pageTitle ?? t('catalog_title')}
            </h1>
            {pageSubtitle && (
              <p className="mt-1.5 line-clamp-2 max-w-xl text-sm text-sv-on-surface-variant lg:line-clamp-none lg:max-w-2xl">
                {pageSubtitle}
              </p>
            )}
          </div>

          {/* Mobile: compact balance pill */}
          <Link
            href="/wallet"
            className="inline-flex items-center gap-2.5 rounded-lg border border-sv-hairline bg-sv-surface-low px-3 py-2 transition-colors hover:border-sv-outline-variant lg:hidden"
          >
            <Wallet className="h-4 w-4 text-sv-secondary" />
            <span className="text-xs text-sv-on-surface-variant">{t('wallet_available')}</span>
            <span className="text-sm font-semibold text-sv-on-surface tabular-nums">
              {signedIn ? formatUsd(walletAvailableUsd) : '—'}
            </span>
          </Link>

          {/* Desktop: original balance card */}
          <Link
            href="/wallet"
            className="hidden items-center gap-3 self-start rounded-xl border border-sv-outline-variant bg-sv-surface-low px-4 py-2.5 transition-colors hover:border-sv-primary lg:inline-flex"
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
      </header>

      <div className="flex items-start gap-8">
        {/* Desktop sidebar */}
        <aside className="sticky top-24 hidden w-[270px] shrink-0 lg:block">
          <div className="sv-card p-5">{renderFilterPanel(true, true)}</div>
        </aside>

        {/* Results */}
        <section className="min-w-0 flex-1">
          {/* Mobile toolbar — sticky under the site header */}
          <div className="sticky top-16 z-30 -mx-4 mb-4 border-b border-sv-hairline bg-sv-surface/90 px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:hidden">
            <div className="flex items-center gap-3">
              <Button variant="outline" size="sm" onClick={() => setFiltersOpen(true)}>
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>{t('catalog_filters')}</span>
                {activeFilterCount > 0 && (
                  <span className="ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-sv-primary-container px-1 text-[10px] font-bold text-sv-on-primary-container tabular-nums">
                    {activeFilterCount}
                  </span>
                )}
              </Button>

              <div className="ml-auto flex items-center gap-2">
                <label htmlFor="catalog-sort-mobile" className="sr-only">
                  {t('catalog_sort_by')}
                </label>
                <select
                  id="catalog-sort-mobile"
                  value={filters.sortBy}
                  onChange={(e) => {
                    setPage(1);
                    setFilters((f) => ({
                      ...f,
                      sortBy: e.target.value as CatalogFilterState['sortBy'],
                    }));
                  }}
                  className="h-9 rounded-lg border border-sv-outline-variant bg-sv-surface-lowest pl-3 pr-8 text-sm text-sv-on-surface focus:border-sv-primary focus:outline-none"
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

            <p className="mt-2 text-xs text-sv-on-surface-variant">
              Showing{' '}
              <span className="font-semibold text-sv-on-surface tabular-nums">
                {paginatedProducts.length}
              </span>{' '}
              of{' '}
              <span className="font-semibold text-sv-on-surface tabular-nums">
                {products.length}
              </span>{' '}
              products
            </p>

            {activeChips.length > 0 && (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                {activeChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={chip.onRemove}
                    className="inline-flex items-center gap-1 rounded-full border border-sv-hairline bg-sv-surface-high px-2.5 py-1 text-[11px] font-medium text-sv-on-surface transition-colors hover:border-sv-outline-variant cursor-pointer"
                  >
                    {chip.label}
                    <X className="h-3 w-3 text-sv-outline" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={clearFilters}
                  className="px-1 text-[11px] font-semibold text-sv-primary transition-colors hover:text-sv-primary/80 cursor-pointer"
                >
                  {t('catalog_clear_filters')}
                </button>
              </div>
            )}
          </div>

          {/* Desktop sort & results bar — original layout */}
          <div className="mb-6 hidden justify-between rounded-xl border border-sv-outline-variant bg-sv-surface-low px-5 py-3.5 lg:flex lg:flex-row lg:items-center">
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
                className="whitespace-nowrap text-xs font-medium text-sv-on-surface-variant"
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

          {activeChips.length > 0 && (
            <div className="mb-5 hidden flex-wrap items-center gap-1.5 lg:flex">
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onRemove}
                  className="inline-flex items-center gap-1 rounded-full border border-sv-hairline bg-sv-surface-high px-2.5 py-1 text-[11px] font-medium text-sv-on-surface transition-colors hover:border-sv-outline-variant cursor-pointer"
                >
                  {chip.label}
                  <X className="h-3 w-3 text-sv-outline" />
                </button>
              ))}
              <button
                type="button"
                onClick={clearFilters}
                className="px-1 text-[11px] font-semibold text-sv-primary transition-colors hover:text-sv-primary/80 cursor-pointer"
              >
                {t('catalog_clear_filters')}
              </button>
            </div>
          )}

          {/* Products */}
          {isLoading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:gap-6 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="sv-card overflow-hidden">
                  <div className="aspect-[4/3] w-full animate-pulse bg-sv-surface-high" />
                  <div className="space-y-3 p-5">
                    <div className="h-3 w-1/3 animate-pulse rounded bg-sv-surface-high" />
                    <div className="h-4 w-4/5 animate-pulse rounded bg-sv-surface-high" />
                    <div className="h-3 w-2/3 animate-pulse rounded bg-sv-surface-high" />
                    <div className="h-9 w-full animate-pulse rounded-lg bg-sv-surface-high" />
                  </div>
                </div>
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
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:gap-6 xl:grid-cols-3">
              {paginatedProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {/* Pagination — compact on mobile, original card on desktop */}
          {totalPages > 1 && (
            <>
              <nav
                aria-label="Catalog pagination"
                className="mt-7 flex items-center justify-between gap-2 lg:hidden"
              >
                <Button
                  variant="outline"
                  size="sm"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span className="hidden sm:inline">Previous</span>
                </Button>
                <div className="flex items-center gap-1 tabular-nums">
                  {Array.from({ length: totalPages }).map((_, idx) => {
                    const num = idx + 1;
                    return (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setPage(num)}
                        aria-current={safePage === num ? 'page' : undefined}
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
                  variant="outline"
                  size="sm"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  <span className="hidden sm:inline">Next</span>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </nav>

              <nav
                aria-label="Catalog pagination"
                className="mt-8 hidden items-center justify-between rounded-xl border border-sv-outline-variant bg-sv-surface-low px-5 py-3 lg:flex"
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
                        aria-current={safePage === num ? 'page' : undefined}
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
            </>
          )}
        </section>
      </div>

      {/* Mobile filter sheet */}
      <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
        <SheetContent side="bottom" className="p-0">
          <div className="flex items-center justify-between gap-3 border-b border-sv-hairline px-5 py-4 pr-14">
            <SheetTitle>{t('catalog_filters')}</SheetTitle>
            {activeFilterCount > 0 && (
              <span className="text-xs text-sv-on-surface-variant tabular-nums">
                {activeFilterCount} active
              </span>
            )}
          </div>
          <SheetDescription className="sr-only">
            Refine the catalog by keyword, category, price and availability.
          </SheetDescription>

          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">{renderFilterPanel(false)}</div>

          <div className="border-t border-sv-hairline bg-sv-surface-container px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                disabled={!hasActiveFilters}
              >
                {t('catalog_clear_filters')}
              </Button>
              <SheetClose asChild>
                <Button size="sm" className="flex-1">
                  {products.length === 1
                    ? 'Show 1 result'
                    : `Show ${products.length} results`}
                </Button>
              </SheetClose>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </main>
  );
}
