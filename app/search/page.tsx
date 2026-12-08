import React from 'react';
import type { Metadata } from 'next';
import { CatalogView } from '@/components/products/catalog-view';

export const metadata: Metadata = {
  title: 'Search Digital Assets',
  description:
    'Search and filter Facebook Business Managers, aged profiles, ad accounts, and pages across the Social Vault catalog.',
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = '' } = await searchParams;
  return (
    <CatalogView
      initialSearch={q}
      pageTitle={q ? `Search Results: "${q}"` : 'Search Digital Assets'}
      pageSubtitle="Filter by category, price range, and stock availability across the Social Vault catalog."
    />
  );
}
