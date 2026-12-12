import type { MetadataRoute } from 'next';
import { createSupabasePublicClient } from '@/lib/supabase/public';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.APP_URL || 'https://socialvault.example';
  const now = new Date();

  const staticRoutes = [
    '',
    '/catalog',
    '/search',
    '/about',
    '/faq',
    '/contact',
    '/privacy',
    '/terms',
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: path === '' ? 1 : 0.8,
  }));

  const supabase = createSupabasePublicClient();
  if (!supabase) return staticRoutes;

  const [{ data: categories }, { data: products }] = await Promise.all([
    supabase.from('categories').select('slug').eq('is_visible', true),
    supabase
      .from('products')
      .select('slug, created_at')
      .in('status', ['active', 'out_of_stock']),
  ]);

  const categoryRoutes = (categories ?? []).map((cat) => ({
    url: `${baseUrl}/category/${cat.slug as string}`,
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }));

  const productRoutes = (products ?? []).map((product) => ({
    url: `${baseUrl}/product/${product.slug as string}`,
    lastModified: new Date(product.created_at as string),
    changeFrequency: 'weekly' as const,
    priority: 0.85,
  }));

  return [...staticRoutes, ...categoryRoutes, ...productRoutes];
}
