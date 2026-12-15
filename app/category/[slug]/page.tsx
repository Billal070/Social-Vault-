import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createSupabasePublicClient } from '@/lib/supabase/public';
import { CatalogView } from '@/components/products/catalog-view';

async function loadCategory(slug: string) {
  const supabase = createSupabasePublicClient();
  if (!supabase) return null;

  const { data } = await supabase
    .from('categories')
    .select('name, slug, description')
    .eq('slug', slug)
    .eq('is_visible', true)
    .maybeSingle();

  return data as { name: string; slug: string; description: string } | null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = await loadCategory(slug);
  if (!category) {
    return { title: 'Category Not Found' };
  }
  return {
    title: category.name,
    description: category.description,
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const category = await loadCategory(slug);
  if (!category) {
    notFound();
  }

  return (
    <CatalogView
      initialCategory={category.slug}
      pageTitle="Digital Asset Catalog"
      pageSubtitle="Browse Facebook Business Managers, aged profiles, ad accounts, and brand pages with clear specifications and downloadable order files."
    />
  );
}
