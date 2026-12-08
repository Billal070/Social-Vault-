import {
  CATEGORIES,
  COUPONS,
  PLACEHOLDER_CRYPTO_CHANNELS,
  PRODUCTS,
} from '@/data/mock-data';
import { filterAndSortProducts } from '@/lib/marketplace-logic';
import type {
  CatalogFilterState,
  Category,
  Coupon,
  PlaceholderCryptoChannel,
  Product,
} from '@/types';

/**
 * Clean async data-access layer designed for TanStack Query.
 * Swap these mock functions for real Next.js API / Supabase calls in future phases
 * without modifying frontend UI components.
 */
const SIMULATED_DELAY_MS = 80;

function delay<T>(value: T): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), SIMULATED_DELAY_MS));
}

export const marketplaceService = {
  async getCategories(): Promise<Category[]> {
    return delay(CATEGORIES);
  },

  async getProducts(filters?: Partial<CatalogFilterState>): Promise<Product[]> {
    const merged: CatalogFilterState = {
      search: filters?.search ?? '',
      categories: filters?.categories ?? [],
      minPrice: filters?.minPrice ?? 0,
      maxPrice: filters?.maxPrice ?? 1000,
      inStockOnly: filters?.inStockOnly ?? false,
      sortBy: filters?.sortBy ?? 'featured',
    };
    return delay(filterAndSortProducts(PRODUCTS, merged));
  },

  async getFeaturedProducts(): Promise<Product[]> {
    return delay(PRODUCTS.filter((p) => p.featured));
  },

  async getPopularProducts(): Promise<Product[]> {
    return delay(PRODUCTS.filter((p) => p.popular).slice(0, 4));
  },

  async getProductBySlug(slug: string): Promise<Product | null> {
    const found = PRODUCTS.find((p) => p.slug === slug) ?? null;
    return delay(found);
  },

  async getRelatedProducts(productId: string, categorySlug: string): Promise<Product[]> {
    const sameCategory = PRODUCTS.filter(
      (p) => p.id !== productId && p.categorySlug === categorySlug,
    );
    const others = PRODUCTS.filter(
      (p) => p.id !== productId && p.categorySlug !== categorySlug,
    );
    return delay([...sameCategory, ...others].slice(0, 4));
  },

  async searchSuggestions(query: string): Promise<Product[]> {
    const q = query.trim().toLowerCase();
    if (!q) return delay([]);
    const matches = PRODUCTS.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q)),
    ).slice(0, 5);
    return delay(matches);
  },

  async getCoupons(): Promise<Coupon[]> {
    return delay(COUPONS);
  },

  async getCryptoChannels(): Promise<PlaceholderCryptoChannel[]> {
    return delay(PLACEHOLDER_CRYPTO_CHANNELS);
  },
};
