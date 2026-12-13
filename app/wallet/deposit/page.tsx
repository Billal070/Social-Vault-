'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Clock,
  Info,
  ShieldCheck,
  UploadCloud,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { useVaultStore } from '@/store/use-vault-store';
import { useMounted } from '@/hooks/use-mounted';
import { useT } from '@/hooks/use-t';
import { formatUsd } from '@/lib/marketplace-logic';
import {
  getEffectiveUsdtRate,
  getPublicDepositSettings,
  getWalletSummary,
  submitDepositRequest,
} from '@/services/wallet-service';
import { getMyProfile } from '@/services/profile-service';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const PRESET_AMOUNTS = [10, 25, 50, 100, 250, 500];

interface ChannelOption {
  label: string;
  asset: string;
  network: string;
}

/** Splits "USDT (TRC20), BTC" into explicit asset/network options. */
function parseChannels(raw: string): ChannelOption[] {
  return raw
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((label) => {
      const match = label.match(/^(.+?)\s*\((.+)\)$/);
      if (match) {
        return { label, asset: match[1].trim(), network: match[2].trim() };
      }
      return { label, asset: label, network: label === 'BTC' ? 'Bitcoin' : label };
    });
}

export default function CryptoDepositPage() {
  const { t } = useT();
  const mounted = useMounted();
  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);
  const signedIn = mounted && isAuthenticated;

  const settingsQuery = useQuery({
    queryKey: ['deposit-settings'],
    queryFn: () => getPublicDepositSettings(),
    staleTime: 60_000,
  });
  const rateQuery = useQuery({
    queryKey: ['deposit-rate'],
    queryFn: () => getEffectiveUsdtRate(),
    enabled: signedIn,
    staleTime: 30_000,
  });
  const walletQuery = useQuery({
    queryKey: ['buyer-wallet'],
    queryFn: () => getWalletSummary(),
    enabled: signedIn,
    staleTime: 10_000,
  });
  const profileQuery = useQuery({
    queryKey: ['buyer-profile'],
    queryFn: getMyProfile,
    enabled: signedIn,
    staleTime: 30_000,
  });

  const standing = profileQuery.data?.standing ?? 'active';
  const standingBlocked = signedIn && profileQuery.data !== null && standing !== 'active';

  const channels = useMemo(
    () => parseChannels(settingsQuery.data?.acceptedCryptoAssets ?? ''),
    [settingsQuery.data?.acceptedCryptoAssets],
  );
  const minUsd = settingsQuery.data?.minCryptoDepositUsd ?? 10;
  const maxUsd = settingsQuery.data?.maxCryptoDepositUsd ?? 5000;
  const rate = rateQuery.data?.rate ?? null;
  const rateStale = rateQuery.data?.isStale ?? true;

  const [channelLabel, setChannelLabel] = useState('');
  const [amount, setAmount] = useState('');
  const [destinationAddress, setDestinationAddress] = useState('');
  const [txHash, setTxHash] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const selectedChannel =
    channels.find((channel) => channel.label === channelLabel) ?? channels[0] ?? null;
  const amountNumber = Number(amount);
  const estimatedUsdt =
    rate && Number.isFinite(amountNumber) && amountNumber > 0
      ? amountNumber / rate
      : null;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!signedIn) return;
    if (standingBlocked) {
      toast.error('Your account cannot submit new deposit requests right now.', {
        description: 'Contact support to resolve the open issue on your account.',
      });
      return;
    }

    if (!selectedChannel) {
      toast.error('Select a payment channel to continue.');
      return;
    }
    if (!Number.isFinite(amountNumber) || amountNumber < minUsd || amountNumber > maxUsd) {
      toast.error(`Enter a deposit amount between ${formatUsd(minUsd)} and ${formatUsd(maxUsd)}.`);
      return;
    }
    if (destinationAddress.trim().length < 10) {
      toast.error('Enter the wallet address you sent the funds to.');
      return;
    }
    if (txHash.trim().length < 8) {
      toast.error('Enter the full transaction hash from your transfer.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitDepositRequest({
        cryptoAsset: selectedChannel.asset,
        network: selectedChannel.network,
        txHash,
        destinationAddress,
        expectedUsd: amountNumber,
        rateUsdtUsd: rate,
        rateSource: rateQuery.data?.source ?? null,
        rateSnapshotAt: rateQuery.data?.asOf ?? null,
        expectedUsdtAmount: estimatedUsdt,
        proofFile,
      });

      if (!result.ok) {
        toast.error('Deposit request not submitted', { description: result.message });
        return;
      }

      setSubmittedId(result.id);
      setAmount('');
      setTxHash('');
      setDestinationAddress('');
      setProofFile(null);
      toast.success('Deposit request submitted for review.');
    } catch {
      toast.error('Deposit request not submitted. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (mounted && !signedIn) {
    return (
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-sv-on-surface">
          Sign in to deposit funds
        </h1>
        <p className="mt-2 max-w-md text-sm text-sv-on-surface-variant">
          Your USD wallet is tied to your account. Sign in to submit a crypto deposit request and
          track its review status.
        </p>
        <Button asChild className="mt-6">
          <Link href="/auth/sign-in?next=/wallet/deposit">Sign in to Continue</Link>
        </Button>
      </main>
    );
  }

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
                {signedIn ? `${formatUsd(walletQuery.data?.balanceUsd ?? 0)} USD` : '—'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-sv-outline-variant bg-sv-surface-container p-4 text-sm">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-sv-primary" />
          <p className="text-sv-on-surface-variant">
            Send your crypto transfer first, then submit the transaction hash here. Every deposit
            is reviewed manually before it is credited to your USD wallet.
          </p>
        </div>
      </div>

      {submittedId ? (
        <div className="rounded-xl border border-sv-secondary/40 bg-sv-secondary/5 p-8 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-sv-secondary" />
          <h2 className="mt-3 font-display text-xl font-semibold text-sv-on-surface">
            Deposit request received
          </h2>
          <p className="mt-2 text-sm text-sv-on-surface-variant">
            Reference <span className="font-mono font-semibold">{submittedId.slice(0, 8).toUpperCase()}</span> is
            now pending review. You will see the credited amount in your wallet after approval.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <Button asChild>
              <Link href="/wallet/deposits">View Deposit History</Link>
            </Button>
            <Button type="button" variant="outline" onClick={() => setSubmittedId(null)}>
              Submit Another Deposit
            </Button>
          </div>
        </div>
      ) : (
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

            {settingsQuery.isPending ? (
              <p className="text-sm text-sv-on-surface-variant">Loading payment channels…</p>
            ) : channels.length === 0 ? (
              <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-lowest p-8 text-center space-y-3">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-sv-outline-variant bg-sv-surface-container text-sv-on-surface-variant">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <h3 className="font-display text-base font-semibold text-sv-on-surface">
                  No payment channels available yet
                </h3>
                <p className="mx-auto max-w-sm text-xs leading-relaxed text-sv-on-surface-variant">
                  Deposit networks and wallet addresses are not yet configured. Do not transfer
                  funds until active payment channels are displayed here.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="space-y-1.5">
                  <Label htmlFor="deposit-channel">Cryptocurrency &amp; Network</Label>
                  <select
                    id="deposit-channel"
                    value={selectedChannel?.label ?? ''}
                    onChange={(event) => setChannelLabel(event.target.value)}
                    className="w-full rounded-lg border border-sv-outline-variant bg-sv-surface-lowest px-3 py-2.5 text-sm text-sv-on-surface focus:border-sv-primary focus:outline-none"
                  >
                    {channels.map((channel) => (
                      <option key={channel.label} value={channel.label}>
                        {channel.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-sv-outline-variant bg-sv-surface-low p-3">
                    <p className="text-[11px] font-semibold text-sv-on-surface-variant">
                      Deposit Limits
                    </p>
                    <p className="mt-1 text-sm font-semibold text-sv-on-surface tabular-nums">
                      {formatUsd(minUsd)} – {formatUsd(maxUsd)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-sv-outline-variant bg-sv-surface-low p-3">
                    <p className="text-[11px] font-semibold text-sv-on-surface-variant">
                      Current USDT Rate
                    </p>
                    <p className="mt-1 text-sm font-semibold text-sv-on-surface tabular-nums">
                      {rate !== null ? `1 USDT ≈ ${formatUsd(rate)}` : 'Unavailable'}
                    </p>
                  </div>
                </div>

                {rateStale && (
                  <div className="flex items-start gap-2 rounded-lg border border-sv-tertiary/40 bg-sv-tertiary-container/15 p-3 text-xs text-sv-tertiary">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <p>
                      The market rate is currently stale. Your requested USD amount will be
                      confirmed manually during review.
                    </p>
                  </div>
                )}
              </div>
            )}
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

            <form onSubmit={handleSubmit} className="space-y-5">
              {standingBlocked && (
                <div className="flex items-start gap-2 rounded-lg border border-sv-tertiary/40 bg-sv-tertiary-container/15 p-3 text-xs text-sv-on-surface">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-sv-tertiary" />
                  <p>
                    <strong className="font-semibold">
                      {standing === 'suspended' ? 'Suspended' : 'Restricted'} account.
                    </strong>{' '}
                    New deposit requests cannot be submitted right now. Previous requests stay
                    visible in your deposit history and your wallet balance is unchanged. Contact
                    support to resolve the open issue.
                  </p>
                </div>
              )}

              {/* Presets */}
              <div className="space-y-2">
                <Label>Quick Amount Presets (USD)</Label>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {PRESET_AMOUNTS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAmount(String(preset))}
                      className={`rounded-lg border py-2 text-xs font-semibold tabular-nums transition-colors ${
                        amount === String(preset)
                          ? 'border-sv-primary bg-sv-primary-container text-sv-on-primary-container'
                          : 'border-sv-outline-variant bg-sv-surface-low text-sv-on-surface-variant hover:border-sv-primary/60'
                      }`}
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
                    min={0}
                    placeholder="0.00"
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    className="pl-8 pr-14 font-mono tabular-nums"
                  />
                  <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-sv-on-surface-variant">
                    USD
                  </span>
                </div>
                {estimatedUsdt !== null && (
                  <p className="text-xs text-sv-on-surface-variant tabular-nums">
                    ≈ {estimatedUsdt.toFixed(2)} USDT at the current rate
                  </p>
                )}
              </div>

              {/* Destination Address */}
              <div className="space-y-1.5">
                <Label htmlFor="deposit-address">Destination Wallet Address</Label>
                <Input
                  id="deposit-address"
                  placeholder="Address you transferred the funds to"
                  value={destinationAddress}
                  onChange={(event) => setDestinationAddress(event.target.value)}
                  className="font-mono text-xs"
                />
              </div>

              {/* Transaction ID / Hash */}
              <div className="space-y-1.5">
                <Label htmlFor="deposit-txhash">Transaction ID / Hash</Label>
                <Input
                  id="deposit-txhash"
                  placeholder="Enter your transaction hash"
                  value={txHash}
                  onChange={(event) => setTxHash(event.target.value)}
                  className="font-mono text-xs"
                />
              </div>

              {/* Screenshot / Proof Upload */}
              <div className="space-y-1.5">
                <Label htmlFor="deposit-proof">Payment Screenshot / Proof (Optional)</Label>
                <label
                  htmlFor="deposit-proof"
                  className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-sv-outline-variant bg-sv-surface-lowest p-5 text-center transition-colors hover:border-sv-primary/60"
                >
                  <UploadCloud className="mb-1.5 h-6 w-6 text-sv-on-surface-variant" />
                  <span className="text-xs font-medium text-sv-on-surface-variant">
                    {proofFile
                      ? proofFile.name
                      : 'PNG, JPG, WebP, or PDF up to 10 MB'}
                  </span>
                  <input
                    id="deposit-proof"
                    type="file"
                    accept="image/png,image/jpeg,image/webp,application/pdf"
                    className="sr-only"
                    onChange={(event) => setProofFile(event.target.files?.[0] ?? null)}
                  />
                </label>
              </div>

              <div className="flex items-start gap-2 rounded-lg border border-sv-outline-variant bg-sv-surface-low p-3 text-[11px] text-sv-on-surface-variant">
                <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <p>
                  Manual review usually completes after the transfer is confirmed on-chain. Do not
                  submit the same transaction hash twice.
                </p>
              </div>

              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={
                  submitting ||
                  standingBlocked ||
                  !selectedChannel ||
                  settingsQuery.isPending
                }
              >
                {submitting ? 'Submitting Deposit…' : 'Submit Deposit for Review'}
              </Button>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
