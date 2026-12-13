'use client';

import { useQuery } from '@tanstack/react-query';
import { useMounted } from '@/hooks/use-mounted';
import { getWalletSummary } from '@/services/wallet-service';
import { useVaultStore } from '@/store/use-vault-store';

/**
 * Single source of truth for the signed-in buyer's USD wallet balance.
 * The header, catalog, cart, and wallet pages all read from the same query key
 * so the displayed balance always matches the database.
 */
export function useWalletBalance() {
  const mounted = useMounted();
  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);
  const signedIn = mounted && isAuthenticated;

  const { data, isPending } = useQuery({
    queryKey: ['buyer-wallet'],
    queryFn: () => getWalletSummary(),
    enabled: signedIn,
    staleTime: 10_000,
  });

  return {
    signedIn,
    balanceUsd: data?.balanceUsd ?? 0,
    isPending: signedIn && isPending,
  };
}
