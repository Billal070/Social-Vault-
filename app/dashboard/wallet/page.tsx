'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Lock, Plus, Wallet } from 'lucide-react';
import { useVaultStore } from '@/store/use-vault-store';
import { formatUsd } from '@/lib/marketplace-logic';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { Button } from '@/components/ui/button';

export default function DashboardWalletPage() {
  const walletAvailableUsd = useVaultStore((s) => s.walletAvailableUsd);
  const walletReservedUsd = useVaultStore((s) => s.walletReservedUsd);
  const deposits = useVaultStore((s) => s.deposits);

  return (
    <DashboardShell
      title="Internal USD Wallet"
      subtitle="Available and reserved USD funds used for Social Vault checkout."
      headerRight={
        <Button asChild>
          <Link href="/wallet/deposit">
            <Plus className="h-4 w-4" />
            Deposit Crypto
          </Link>
        </Button>
      }
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] uppercase tracking-widest text-sv-on-surface-variant">
              Available Balance (USD)
            </span>
            <Wallet className="h-4 w-4 text-sv-secondary" />
          </div>
          <p className="font-display text-3xl font-bold text-sv-secondary tabular-nums">
            {formatUsd(walletAvailableUsd)}
          </p>
          <p className="text-xs text-sv-on-surface-variant">
            Ready for immediate digital asset checkout. Minimum crypto deposit is $0.20 USD.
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
            {formatUsd(walletReservedUsd)}
          </p>
          <p className="text-xs text-sv-on-surface-variant">
            Temporarily reserved for orders currently being processed.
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
            Manage Deposit History <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="divide-y divide-sv-outline-variant">
          {deposits.slice(0, 5).map((dep) => (
            <div key={dep.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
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
      </div>
    </DashboardShell>
  );
}
