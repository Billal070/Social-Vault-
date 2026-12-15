'use client';

import React, { useId } from 'react';
import { Clock, RotateCcw, Search, X, Zap } from 'lucide-react';
import type { CatalogFilterState, Category } from '@/types';
import { useT } from '@/hooks/use-t';
import { useMounted } from '@/hooks/use-mounted';
import { useVaultStore } from '@/store/use-vault-store';
import { Checkbox, Switch } from '@/components/ui/controls';
import { cn } from '@/lib/utils';

interface CatalogFilterPanelProps {
  filters: CatalogFilterState;
  categories: Category[];
  hasActiveFilters: boolean;
  onKeywordChange: (value: string) => void;
  onKeywordCommit: (value: string) => void;
  onToggleCategory: (slug: string) => void;
  onMaxPriceChange: (value: number) => void;
  onInStockChange: (value: boolean) => void;
  onClear: () => void;
  className?: string;
  showTitle?: boolean;
  showNote?: boolean;
}

/**
 * Shared filter controls — rendered once in the desktop sidebar and once inside
 * the mobile bottom sheet. Keeps a single source of truth for filter UI.
 */
export function CatalogFilterPanel({
  filters,
  categories,
  hasActiveFilters,
  onKeywordChange,
  onKeywordCommit,
  onToggleCategory,
  onMaxPriceChange,
  onInStockChange,
  onClear,
  className,
  showTitle = true,
  showNote = false,
}: CatalogFilterPanelProps) {
  const { t } = useT();
  const inputId = useId();
  const mounted = useMounted();
  const searchHistory = useVaultStore((s) => s.searchHistory);
  const addSearchHistory = useVaultStore((s) => s.addSearchHistory);
  const removeSearchHistoryItem = useVaultStore((s) => s.removeSearchHistoryItem);
  const clearSearchHistory = useVaultStore((s) => s.clearSearchHistory);

  const visibleCategories = categories.filter((c) => !c.isUpcoming);
  const pricePercent = Math.round(((filters.maxPrice - 0) / 350) * 100);

  return (
    <div className={cn('space-y-5', className)}>
      {showTitle && (
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-sv-on-surface">{t('catalog_filters')}</h2>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1 text-xs font-medium text-sv-primary transition-colors hover:text-sv-primary/80 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              {t('catalog_clear_filters')}
            </button>
          )}
        </div>
      )}

      {/* Keyword */}
      <div>
        <label
          htmlFor={inputId}
          className="mb-2 block text-xs font-medium text-sv-on-surface-variant"
        >
          {t('catalog_filter_keywords')}
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sv-outline" />
          <input
            id={inputId}
            type="text"
            value={filters.search}
            onChange={(e) => onKeywordChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && filters.search.trim()) onKeywordCommit(filters.search.trim());
            }}
            placeholder="BM5, 2018, US, aged..."
            className="h-10 w-full rounded-lg border border-sv-outline-variant bg-sv-surface-lowest pl-9 pr-9 text-sm text-sv-on-surface placeholder:text-sv-outline focus:border-sv-primary focus:outline-none focus:ring-1 focus:ring-sv-primary"
          />
          {filters.search && (
            <button
              type="button"
              aria-label="Clear keyword"
              onClick={() => onKeywordChange('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-sv-outline transition-colors hover:text-sv-on-surface cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {mounted && searchHistory.length > 0 && (
          <div className="mt-2.5">
            <div className="flex items-center justify-between text-[11px] text-sv-outline">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" />
                Recent
              </span>
              <button
                type="button"
                onClick={clearSearchHistory}
                className="transition-colors hover:text-sv-on-surface cursor-pointer"
              >
                Clear
              </button>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {searchHistory.slice(0, 4).map((term) => (
                <span
                  key={term}
                  className="inline-flex items-center gap-1 rounded-md bg-sv-surface-high px-2 py-1 text-[11px] text-sv-on-surface-variant"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onKeywordChange(term);
                      addSearchHistory(term);
                    }}
                    className="transition-colors hover:text-sv-on-surface cursor-pointer"
                  >
                    {term}
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${term} from recent searches`}
                    onClick={() => removeSearchHistoryItem(term)}
                    className="text-sv-outline transition-colors hover:text-sv-on-surface cursor-pointer"
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="sv-divider" />

      {/* Categories */}
      <fieldset>
        <legend className="mb-2.5 text-xs font-medium text-sv-on-surface-variant">
          {t('catalog_categories')}
        </legend>
        <div className="space-y-0.5">
          {visibleCategories.map((cat) => {
            const checked = filters.categories.includes(cat.slug);
            return (
              <label
                key={cat.slug}
                className="-mx-2 flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-sv-surface-high/60"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Checkbox
                    checked={checked}
                    onCheckedChange={() => onToggleCategory(cat.slug)}
                  />
                  <span className="truncate text-sm text-sv-on-surface">{cat.shortLabel}</span>
                </span>
                <span className="text-xs text-sv-outline tabular-nums">{cat.itemCount}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="sv-divider" />

      {/* Price */}
      <div>
        <div className="mb-3 flex items-center justify-between text-xs">
          <span className="font-medium text-sv-on-surface-variant">
            {t('catalog_price_range')}
          </span>
          <span className="font-semibold text-sv-on-surface tabular-nums">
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
          onChange={(e) => onMaxPriceChange(Number(e.target.value))}
          className="h-1.5 w-full cursor-pointer appearance-none rounded-full accent-[var(--sv-primary-container)]"
          style={{
            background: `linear-gradient(to right, var(--sv-primary-container) 0%, var(--sv-primary-container) ${pricePercent}%, var(--sv-surface-high) ${pricePercent}%, var(--sv-surface-high) 100%)`,
          }}
        />
        <div className="mt-2 flex justify-between text-[11px] text-sv-outline tabular-nums">
          <span>$0</span>
          <span>$350</span>
        </div>
      </div>

      <div className="sv-divider" />

      {/* In stock */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-sv-on-surface">{t('catalog_in_stock')}</p>
          <p className="text-xs text-sv-on-surface-variant">{t('catalog_in_stock_sub')}</p>
        </div>
        <Switch
          aria-label={t('catalog_in_stock')}
          checked={filters.inStockOnly}
          onCheckedChange={onInStockChange}
        />
      </div>

      {showNote && (
        <>
          <div className="sv-divider" />
          <div className="rounded-lg border border-sv-outline-variant bg-sv-surface-container p-3">
            <div className="flex items-center gap-2 text-xs font-medium text-sv-on-surface">
              <Zap className="h-4 w-4 text-sv-secondary" />
              <span>Order Downloads</span>
            </div>
            <p className="mt-1 text-[11px] text-sv-on-surface-variant">
              Access your purchased digital files anytime from your Order Details or Downloads
              page.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
