'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Info, Lock, Plus, Wallet } from 'lucide-react';
import { useVaultStore } from '@/store/use-vault-store';
import { useMounted } from '@/hooks/use-mounted';
import { formatUsd } from '@/lib/marketplace-logic';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { Button } from '@/components/ui/button';

export default function DashboardWalletPage() {
  const mounted = useMounted();
  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);
  const walletAvailableUsd = useVaultStore((s) => s.walletAvailableUsd);
  const walletReservedUsd = useVaultStore((s) => s.walletReservedUsd);
  const deposits = useVaultStore((s) => s.deposits);

  const signedIn = mounted && isAuthenticated;

  return (
    <DashboardShell
      title="USD Wallet"
      subtitle="Available and reserved USD funds for Social Vault checkout."
      headerRight={
        <Button asChild>
          <Link href="/wallet/deposit">
            <Plus className="h-4 w-4" />
            Crypto Deposit
          </Link>
        </Button>
      }
    >
      {!signedIn && (
        <div className="flex items-start gap-3 rounded-xl border border-sv-outline-variant bg-sv-surface-container p-4 text-sm">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-sv-primary" />
          <p className="text-sv-on-surface-variant">
            Account wallet information is currently unavailable until customer account and payment
            Sign in to view wallet activity.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] uppercase tracking-widest text-sv-on-surface-variant">
              Available Balance (USD)
            </span>
            <Wallet className="h-4 w-4 text-sv-secondary" />
          </div>
          <p className="font-display text-3xl font-bold text-sv-secondary tabular-nums">
            {signedIn ? formatUsd(walletAvailableUsd) : '—'}
          </p>
          <p className="text-xs text-sv-on-surface-variant">
            {signedIn
              ? 'Available for digital asset checkout in USD.'
              : 'Wallet balance unavailable until signed in.'}
          </p>
        </div>

        <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] uppercase tracking-widest text-sv-on-surface-variant">
              Reserved Balance (USD)
            </span>
            <Lock className="h-4 w-4 text-sv-tertiary" />
          </div>
          <p className="font-display text-3xl font-bold text-sv-on-surface tabular-nums">
            {signedIn ? formatUsd(walletReservedUsd) : '—'}
          </p>
          <p className="text-xs text-sv-on-surface-variant">
            Temporarily reserved for orders currently in progress.
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-sv-on-surface">
            Recent Crypto Deposits
          </h2>
          <Link
            href="/wallet/deposits"
            className="inline-flex items-center gap-1 text-xs font-semibold text-sv-primary hover:underline"
          >
            Deposit History <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        {!signedIn || deposits.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm font-medium text-sv-on-surface">No deposits yet.</p>
            <p className="mt-1 text-xs text-sv-on-surface-variant">
              Submitted deposit requests will appear here once payment channels are active.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-sv-outline-variant">
            {deposits.slice(0, 5).map((dep) => (
              <div
                key={dep.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
              >
                <div>
                  <p className="font-semibold text-sv-on-surface">
                    {dep.id} · {dep.channelLabel}
                  </p>
                  <p className="font-mono text-xs text-sv-on-surface-variant">{dep.txHash}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="rounded border border-sv-outline-variant bg-sv-surface-low px-2 py-0.5 text-xs font-medium">
                    {dep.status}
                  </span>
                  <span className="font-mono font-semibold text-sv-secondary tabular-nums">
                    +{formatUsd(dep.creditedUsd)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
