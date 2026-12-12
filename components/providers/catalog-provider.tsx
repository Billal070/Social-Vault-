'use client';

import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';

import { marketplaceService } from '@/services/marketplace-service';
import { useVaultStore } from '@/store/use-vault-store';

/**
 * Loads the Admin-created catalog once and keeps it available to cart,
 * wishlist, and recently-viewed views that work with product IDs.
 */
export function CatalogProvider({ children }: { children: React.ReactNode }) {
  const setCatalogProducts = useVaultStore((s) => s.setCatalogProducts);

  const { data } = useQuery({
    queryKey: ['catalog', 'all-products'],
    queryFn: () => marketplaceService.getAllProducts(),
    staleTime: 60_000,
  });

  useEffect(() => {
    if (data) setCatalogProducts(data);
  }, [data, setCatalogProducts]);

  return <>{children}</>;
}
