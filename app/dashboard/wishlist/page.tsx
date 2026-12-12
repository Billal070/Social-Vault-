'use client';

import React from 'react';
import Link from 'next/link';
import { Heart } from 'lucide-react';
import { useVaultStore } from '@/store/use-vault-store';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { ProductCard } from '@/components/products/product-card';
import { Button } from '@/components/ui/button';

export default function DashboardWishlistPage() {
  const wishlist = useVaultStore((s) => s.wishlist);
  const products = useVaultStore((s) => s.catalogProducts);
  const items = products.filter((p) => wishlist.includes(p.id));

  return (
    <DashboardShell
      title="Saved Wishlist"
      subtitle="Keep track of verified Facebook assets you plan to acquire."
    >
      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-sv-outline-variant bg-sv-surface-container py-16 text-center">
          <Heart className="h-10 w-10 text-sv-on-surface-variant" />
          <p className="mt-3 font-display text-lg font-semibold text-sv-on-surface">
            Your wishlist is empty.
          </p>
          <p className="mt-1 text-sm text-sv-on-surface-variant">
            Save products from the catalog to keep track of items you plan to purchase.
          </p>
          <Button asChild className="mt-5">
            <Link href="/catalog">Explore Catalog</Link>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
