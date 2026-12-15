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
  categories!inner(name, slug),
  product_images(storage_path, alt_text, sort_order, is_primary),
  product_specs(label, value, sort_order)
`;

const FALLBACK_IMAGE = '/images/products/vault-xlsx-box.jpg';
const PRODUCT_IMAGE_BUCKET = 'product-images';

interface DbCategoryRef {
  name: string;
  slug: string;
}

interface DbProductImage {
  storage_path: string;
  alt_text: string | null;
  sort_order: number;
  is_primary: boolean;
}

interface DbProductSpec {
  label: string;
  value: string;
  sort_order: number;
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
  product_images: DbProductImage[] | null;
  product_specs: DbProductSpec[] | null;
}

function firstCategory(row: DbProductRow): DbCategoryRef | null {
  if (!row.categories) return null;
  return Array.isArray(row.categories) ? (row.categories[0] ?? null) : row.categories;
}

function mapProduct(
  row: DbProductRow,
  stock: number,
  imageUrls: Map<string, string>,
): Product {
  const category = firstCategory(row);
  const price = row.price_usd_cents / 100;
  const variantId = `${row.id}-default`;

  const gallery = [...(row.product_images ?? [])]
    .sort((a, b) =>
      a.is_primary === b.is_primary ? a.sort_order - b.sort_order : a.is_primary ? -1 : 1,
    )
    .map((image) => imageUrls.get(image.storage_path))
    .filter((url): url is string => Boolean(url));

  const specs = [...(row.product_specs ?? [])]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((spec) => ({ label: spec.label, value: spec.value }));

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
    images: gallery.length > 0 ? gallery : [FALLBACK_IMAGE],
    specs,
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

async function signProductImages(paths: string[]): Promise<Map<string, string>> {
  const urls = new Map<string, string>();
  const unique = [...new Set(paths)];
  if (unique.length === 0) return urls;
  try {
    const supabase = createSupabaseBrowserClient();
    // RLS lets anonymous buyers sign only images of published storefront products.
    const { data, error } = await supabase.storage
      .from(PRODUCT_IMAGE_BUCKET)
      .createSignedUrls(unique, 3600);
    if (error || !data) return urls;
    for (const item of data) {
      if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl);
    }
  } catch {
    // Fall back to the placeholder image below.
  }
  return urls;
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
    const rows = data as unknown as DbProductRow[];
    const imageUrls = await signProductImages(
      rows.flatMap((row) => (row.product_images ?? []).map((image) => image.storage_path)),
    );
    return rows.map((row) => mapProduct(row, stock.get(row.id) ?? 0, imageUrls));
  } catch {
    return [];
  }
}

const CATEGORY_IMAGE_BUCKET = 'category-images';

async function signCategoryImages(paths: string[]): Promise<Map<string, string>> {
  const urls = new Map<string, string>();
  const unique = [...new Set(paths)];
  if (unique.length === 0) return urls;
  try {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.storage
      .from(CATEGORY_IMAGE_BUCKET)
      .createSignedUrls(unique, 3600);
    if (error || !data) return urls;
    for (const item of data) {
      if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl);
    }
  } catch {
    // Categories fall back to their configured icon.
  }
  return urls;
}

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
          .select('id, name, slug, description, sort_order, icon, image_path')
          .eq('is_visible', true)
          .order('sort_order', { ascending: true }),
        fetchAllProducts(),
      ]);

      if (error || !data) return [];
      const rows = data as Array<{
        id: string;
        name: string;
        slug: string;
        description: string;
        icon: string | null;
        image_path: string | null;
      }>;
      const imageUrls = await signCategoryImages(
        rows.map((row) => row.image_path).filter((path): path is string => Boolean(path)),
      );

      return rows.map((row) => ({
        slug: row.slug,
        name: row.name,
        shortLabel: row.name.replace('Facebook ', ''),
        description: row.description,
        itemCount: products.filter((p) => p.categorySlug === row.slug).length,
        iconName: row.icon ?? 'layers',
        imageUrl: row.image_path ? (imageUrls.get(row.image_path) ?? null) : null,
      }));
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
