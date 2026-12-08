import React from 'react';
import type { Metadata } from 'next';
import { CatalogView } from '@/components/products/catalog-view';

export const metadata: Metadata = {
  title: 'Digital Asset Catalog',
  description:
    'Browse Facebook Business Managers, aged profiles, ad accounts, and brand pages with transparent USD pricing on Social Vault.',
};

export default function CatalogPage() {
  return (
    <CatalogView
      pageTitle="Digital Asset Catalog"
      pageSubtitle="Browse Facebook Business Managers, aged profiles, ad accounts, and brand pages with clear specifications and downloadable order files."
    />
  );
}
