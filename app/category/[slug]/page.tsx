import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CATEGORIES } from '@/data/mock-data';
import { CatalogView } from '@/components/products/catalog-view';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = CATEGORIES.find((c) => c.slug === slug);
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
  const category = CATEGORIES.find((c) => c.slug === slug);
  if (!category) {
    notFound();
  }

  return (
    <CatalogView
      initialCategory={category.isUpcoming ? undefined : category.slug}
      pageTitle={category.name}
      pageSubtitle={category.description}
    />
  );
}
