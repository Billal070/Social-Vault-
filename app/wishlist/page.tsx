'use client';

import React from 'react';
import Link from 'next/link';
import { Heart } from 'lucide-react';
import { useVaultStore } from '@/store/use-vault-store';
import { ProductCard } from '@/components/products/product-card';
import { Button } from '@/components/ui/button';

export default function WishlistPage() {
  const wishlist = useVaultStore((s) => s.wishlist);
  const products = useVaultStore((s) => s.catalogProducts);
  const items = wishlist
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold text-sv-on-surface">Saved Wishlist</h1>
          <p className="mt-1 text-sm text-sv-on-surface-variant">
            Track preferred Facebook assets and restocking batches ({items.length} saved).
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/catalog">Explore More Assets</Link>
        </Button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-12 text-center">
          <Heart className="mx-auto h-8 w-8 text-sv-on-surface-variant" />
          <h2 className="mt-3 font-display text-lg font-semibold text-sv-on-surface">
            Your wishlist is empty.
          </h2>
          <p className="mt-1 text-sm text-sv-on-surface-variant">
            Save products you want to track and they will appear here.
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
