'use client';

import React from 'react';
import Link from 'next/link';
import { Clock } from 'lucide-react';
import { useVaultStore } from '@/store/use-vault-store';
import { ProductCard } from '@/components/products/product-card';
import { Button } from '@/components/ui/button';

export default function RecentlyViewedPage() {
  const recentlyViewed = useVaultStore((s) => s.recentlyViewed);
  const products = useVaultStore((s) => s.catalogProducts);
  const items = recentlyViewed
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-sv-on-surface">
          Recently Viewed Products
        </h1>
        <p className="mt-1 text-sm text-sv-on-surface-variant">
          Quickly return to Facebook digital assets you recently inspected.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-12 text-center">
          <Clock className="mx-auto h-8 w-8 text-sv-on-surface-variant" />
          <h2 className="mt-3 font-display text-lg font-semibold text-sv-on-surface">
            No recently viewed products.
          </h2>
          <p className="mt-1 text-sm text-sv-on-surface-variant">
            Products you view in the catalog will appear here for quick access.
          </p>
          <Button asChild className="mt-5">
            <Link href="/catalog">Browse Catalog</Link>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </main>
  );
}
