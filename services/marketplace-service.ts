import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { filterAndSortProducts } from '@/lib/marketplace-logic';
import type {
  CatalogFilterState,
  Category,
  Coupon,
  PlaceholderCryptoChannel,
  Product,
} from '@/types';

/**
 * Buyer data-access layer backed by Supabase.
 *
 * The catalog is owned by the Admin panel: only products with a storefront
 * status are returned, and RLS applies to every query. No demo products exist.
 */

const PRODUCT_SELECT = `
  id, title, slug, category_id, platform_name, price_usd_cents,
  warranty_hours, status, buyer_summary, created_at,
  categories!inner(name, slug)
`;

const FALLBACK_IMAGE = '/images/products/vault-xlsx-box.jpg';

interface DbCategoryRef {
  name: string;
  slug: string;
}

interface DbProductRow {
  id: string;
  title: string;
  slug: string;
  category_id: string;
  platform_name: string;
  price_usd_cents: number;
  warranty_hours: number;
  status: 'active' | 'draft' | 'out_of_stock' | 'archived';
  buyer_summary: string;
  created_at: string;
  categories: DbCategoryRef | DbCategoryRef[] | null;
}

function firstCategory(row: DbProductRow): DbCategoryRef | null {
  if (!row.categories) return null;
  return Array.isArray(row.categories) ? (row.categories[0] ?? null) : row.categories;
}

function mapProduct(row: DbProductRow, stock: number): Product {
  const category = firstCategory(row);
  const price = row.price_usd_cents / 100;
  const variantId = `${row.id}-default`;

  return {
    id: row.id,
    slug: row.slug,
    name: row.title,
    shortDescription: row.buyer_summary,
    description: row.buyer_summary,
    categorySlug: category?.slug ?? 'uncategorized',
    categoryName: category?.name ?? 'Uncategorized',
    tags: [row.platform_name],
    price,
    regularPrice: price,
    stock,
    rating: 0,
    reviewCount: 0,
    salesCount: 0,
    featured: false,
    popular: false,
    region: '',
    deliveryFormat: 'Digital File (.xlsx)',
    images: [FALLBACK_IMAGE],
    specs: [],
    variants: [
      {
        id: variantId,
        name: 'Default',
        price,
        regularPrice: price,
        stock,
        sku: row.slug.toUpperCase(),
        specHighlight: '',
      },
    ],
    xlsxPreviewColumns: [],
    xlsxPreviewSampleRow: [],
    faqs: [],
    createdAt: row.created_at,
  };
}

async function fetchStockCounts(): Promise<Map<string, number>> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.rpc('get_public_product_stock_counts');
  if (error) return new Map();
  const map = new Map<string, number>();
  for (const row of (data ?? []) as Array<{ product_id: string; available_count: number }>) {
    map.set(String(row.product_id), Number(row.available_count));
  }
  return map;
}

async function fetchAllProducts(): Promise<Product[]> {
  try {
    const supabase = createSupabaseBrowserClient();
    const [{ data, error }, stock] = await Promise.all([
      supabase
        .from('products')
        .select(PRODUCT_SELECT)
        .in('status', ['active', 'out_of_stock'])
        .order('created_at', { ascending: false })
        .limit(200),
      fetchStockCounts(),
    ]);

    if (error || !data) return [];
    return (data as unknown as DbProductRow[]).map((row) =>
      mapProduct(row, stock.get(row.id) ?? 0),
    );
  } catch {
    return [];
  }
}

const CATEGORY_ICONS: Record<string, Category['iconName']> = {
  'facebook-business-managers': 'shield',
  'facebook-aged-profiles': 'users',
  'facebook-ad-accounts': 'megaphone',
  'facebook-pages': 'badge-check',
  'facebook-reinstated-assets': 'globe',
};

export const marketplaceService = {
  async getAllProducts(): Promise<Product[]> {
    return fetchAllProducts();
  },

  async getCategories(): Promise<Category[]> {
    try {
      const supabase = createSupabaseBrowserClient();
      const [{ data, error }, products] = await Promise.all([
        supabase
          .from('categories')
          .select('id, name, slug, description, sort_order')
          .eq('is_visible', true)
          .order('sort_order', { ascending: true }),
        fetchAllProducts(),
      ]);

      if (error || !data) return [];
      return (data as Array<{ id: string; name: string; slug: string; description: string }>).map(
        (row) => ({
          slug: row.slug,
          name: row.name,
          shortLabel: row.name.replace('Facebook ', ''),
          description: row.description,
          itemCount: products.filter((p) => p.categorySlug === row.slug).length,
          iconName: CATEGORY_ICONS[row.slug] ?? 'layers',
        }),
      );
    } catch {
      return [];
    }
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
    return filterAndSortProducts(await fetchAllProducts(), merged);
  },

  async getFeaturedProducts(): Promise<Product[]> {
    // No featured flag exists in the Admin product schema yet; show newest.
    return (await fetchAllProducts()).slice(0, 8);
  },

  async getPopularProducts(): Promise<Product[]> {
    // No sales aggregate is exposed to the Buyer yet; show newest.
    return (await fetchAllProducts()).slice(0, 4);
  },

  async getProductBySlug(slug: string): Promise<Product | null> {
    return (await fetchAllProducts()).find((p) => p.slug === slug) ?? null;
  },

  async getRelatedProducts(productId: string, categorySlug: string): Promise<Product[]> {
    const products = (await fetchAllProducts()).filter((p) => p.id !== productId);
    const sameCategory = products.filter((p) => p.categorySlug === categorySlug);
    const others = products.filter((p) => p.categorySlug !== categorySlug);
    return [...sameCategory, ...others].slice(0, 4);
  },

  async searchSuggestions(query: string): Promise<Product[]> {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return (await fetchAllProducts())
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q) ||
          p.tags.some((tag) => tag.toLowerCase().includes(q)),
      )
      .slice(0, 5);
  },

  async getCoupons(): Promise<Coupon[]> {
    // Coupons are Owner-only; validation happens inside the checkout RPC.
    return [];
  },

  async getCryptoChannels(): Promise<PlaceholderCryptoChannel[]> {
    return [];
  },
};
