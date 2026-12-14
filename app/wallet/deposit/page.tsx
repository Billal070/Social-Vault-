'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, ShieldCheck } from 'lucide-react';
import { useVaultStore } from '@/store/use-vault-store';
import { useMounted } from '@/hooks/use-mounted';
import { getMyProfile } from '@/services/profile-service';
import { Button } from '@/components/ui/button';
import { DepositWizard } from '@/components/deposit/deposit-wizard';

export default function CryptoDepositPage() {
  const mounted = useMounted();
  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);
  const signedIn = mounted && isAuthenticated;

  const profileQuery = useQuery({
    queryKey: ['buyer-profile'],
    queryFn: getMyProfile,
    enabled: signedIn,
    staleTime: 30_000,
  });

  const standing = profileQuery.data?.standing ?? 'active';
  const standingBlocked =
    signedIn && profileQuery.data !== null && standing !== 'active';

  if (mounted && !signedIn) {
    return (
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-sv-on-surface">
          Sign in to deposit funds
        </h1>
        <p className="mt-2 max-w-md text-sm text-sv-on-surface-variant">
          Your USD wallet is tied to your account. Sign in to choose a payment method, get a
          secure quote and submit your deposit for Owner review.
        </p>
        <Button asChild className="mt-6">
          <Link href="/auth/sign-in?next=/wallet/deposit">Sign in to Continue</Link>
        </Button>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <div className="mb-6 space-y-4">
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-sv-on-surface-variant">
          <Link href="/wallet" className="hover:text-sv-on-surface">
            Wallet
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-medium text-sv-primary">Crypto deposit</span>
        </div>

        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-display text-2xl font-bold text-sv-on-surface sm:text-3xl">
              Deposit Crypto
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-sv-on-surface-variant">
              Fund your USD wallet with a crypto transfer or Binance Pay. Every deposit is
              reviewed manually before it is credited.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 self-start rounded-lg border border-sv-outline-variant bg-sv-surface-low px-2.5 py-1.5 text-[11px] font-semibold text-sv-on-surface-variant sm:self-auto">
            <ShieldCheck className="h-3.5 w-3.5 text-sv-secondary" />
            Owner-verified deposits
          </span>
        </div>
      </div>

      <DepositWizard standingBlocked={standingBlocked} standing={standing} />
    </main>
  );
}
