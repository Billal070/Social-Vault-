'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronRight, Info, ShieldCheck, UploadCloud, Wallet } from 'lucide-react';
import { useVaultStore } from '@/store/use-vault-store';
import { useMounted } from '@/hooks/use-mounted';
import { useT } from '@/hooks/use-t';
import { formatUsd } from '@/lib/marketplace-logic';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const PRESET_AMOUNTS = [5, 10, 25, 50, 100, 250];

export default function CryptoDepositPage() {
  const { t } = useT();
  const mounted = useMounted();
  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);
  const walletAvailableUsd = useVaultStore((s) => s.walletAvailableUsd);

  const signedIn = mounted && isAuthenticated;

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      {/* Header */}
      <div className="mb-8 space-y-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-1.5 text-xs text-sv-on-surface-variant">
              <Link href="/wallet" className="hover:text-sv-on-surface">
                Wallet
              </Link>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="font-medium text-sv-primary">Crypto Deposit</span>
            </div>
            <h1 className="font-display text-3xl font-bold text-sv-on-surface">
              {t('wallet_deposit_title')}
            </h1>
            <p className="mt-1 text-sm text-sv-on-surface-variant">{t('wallet_deposit_sub')}</p>
          </div>

          <div className="flex items-center gap-3 self-start rounded-xl border border-sv-outline-variant bg-sv-surface-low px-4 py-3 sm:self-auto">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-sv-secondary/35 bg-sv-secondary/10 text-sv-secondary">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-sv-on-surface-variant">
                Available Balance
              </p>
              <p className="font-display text-lg font-bold text-sv-secondary tabular-nums">
                {signedIn ? `${formatUsd(walletAvailableUsd)} USD` : '—'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-sv-outline-variant bg-sv-surface-container p-4 text-sm">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-sv-primary" />
          <p className="text-sv-on-surface-variant">
            Wallet deposits are currently unavailable while payment processing channels are being
            Crypto deposits are temporarily unavailable. Verified deposit addresses will appear here
            when available.
          </p>
        </div>
      </div>

      {/* 2-Column Layout */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Step 1: Payment Channel */}
        <section className="space-y-6 rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6 lg:col-span-6">
          <div className="flex items-center justify-between border-b border-sv-outline-variant pb-4">
            <div className="flex items-center gap-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sv-primary-container text-xs font-bold text-sv-on-primary-container">
                1
              </span>
              <h2 className="font-display text-base font-semibold text-sv-on-surface">
                Step 1 — Select Payment Channel
              </h2>
            </div>
          </div>

          <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-lowest p-8 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-sv-outline-variant bg-sv-surface-container text-sv-on-surface-variant">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h3 className="font-display text-base font-semibold text-sv-on-surface">
              No payment channels available yet
            </h3>
            <p className="mx-auto max-w-sm text-xs leading-relaxed text-sv-on-surface-variant">
              Deposit networks, wallet addresses, and payment instructions are not yet configured.
              Do not transfer funds until active payment channels are displayed here.
            </p>
            <div className="pt-2">
              <Button asChild variant="outline" size="sm">
                <Link href="/wallet">Back to Wallet Overview</Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Step 2: Deposit Proof Submission */}
        <section className="space-y-6 rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6 lg:col-span-6">
          <div className="flex items-center gap-3 border-b border-sv-outline-variant pb-4">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sv-primary-container text-xs font-bold text-sv-on-primary-container">
              2
            </span>
            <h2 className="font-display text-base font-semibold text-sv-on-surface">
              Step 2 — Submit Deposit Details
            </h2>
          </div>

          <form onSubmit={(e) => e.preventDefault()} className="space-y-5">
            {/* Presets */}
            <div className="space-y-2">
              <Label>Quick Amount Presets (USD)</Label>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {PRESET_AMOUNTS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled
                    className="rounded-lg border border-sv-outline-variant bg-sv-surface-low py-2 text-xs font-semibold text-sv-on-surface-variant tabular-nums opacity-60 cursor-not-allowed"
                  >
                    ${preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Amount Input */}
            <div className="space-y-1.5">
              <Label htmlFor="deposit-amount">Deposit Amount (USD)</Label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-sv-on-surface-variant">
                  $
                </span>
                <Input
                  id="deposit-amount"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  disabled
                  className="pl-8 pr-14 font-mono tabular-nums"
                />
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-sv-on-surface-variant">
                  USD
                </span>
              </div>
            </div>

            {/* Transaction ID / Hash */}
            <div className="space-y-1.5">
              <Label htmlFor="deposit-txhash">Transaction ID / Hash</Label>
              <Input
                id="deposit-txhash"
                placeholder="Enter your transaction hash"
                disabled
                className="font-mono text-xs"
              />
            </div>

            {/* Screenshot / Proof Upload */}
            <div className="space-y-1.5">
              <Label htmlFor="deposit-proof">Payment Screenshot / Proof (Optional)</Label>
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-sv-outline-variant bg-sv-surface-lowest p-5 text-center opacity-60">
                <UploadCloud className="mb-1.5 h-6 w-6 text-sv-on-surface-variant" />
                <span className="text-xs font-medium text-sv-on-surface-variant">
                  Receipt upload available once payment channels are active
                </span>
              </div>
            </div>

            <Button type="submit" size="lg" className="w-full" disabled>
              Deposits Currently Unavailable
            </Button>
          </form>
        </section>
      </div>
    </main>
  );
}
