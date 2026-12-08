'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  QrCode,
  ShieldCheck,
  UploadCloud,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { PLACEHOLDER_CRYPTO_CHANNELS } from '@/data/mock-data';
import { useVaultStore } from '@/store/use-vault-store';
import { useT } from '@/hooks/use-t';
import {
  calculateDepositPreview,
  formatUsd,
  MINIMUM_DEPOSIT_USD,
} from '@/lib/marketplace-logic';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const PRESET_AMOUNTS = [5, 10, 25, 50, 100, 250];

const depositSchema = z.object({
  amountUsd: z
    .number({ message: 'Enter a valid USD amount' })
    .min(MINIMUM_DEPOSIT_USD, `Minimum deposit is $${MINIMUM_DEPOSIT_USD.toFixed(2)} USD`)
    .max(50000, 'Maximum single simulated deposit is $50,000'),
  txHash: z
    .string()
    .trim()
    .min(8, 'Enter a simulated Transaction ID / Hash (min 8 characters)'),
});

type DepositFormValues = z.infer<typeof depositSchema>;

export default function CryptoDepositPage() {
  const { t } = useT();
  const walletAvailableUsd = useVaultStore((s) => s.walletAvailableUsd);
  const submitSimulatedDeposit = useVaultStore((s) => s.submitSimulatedDeposit);

  const [selectedChannelId, setSelectedChannelId] = useState(
    PLACEHOLDER_CRYPTO_CHANNELS[0].id,
  );
  const [copied, setCopied] = useState(false);
  const [proofFileName, setProofFileName] = useState<string | undefined>(undefined);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const activeChannel =
    PLACEHOLDER_CRYPTO_CHANNELS.find((c) => c.id === selectedChannelId) ??
    PLACEHOLDER_CRYPTO_CHANNELS[0];

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<DepositFormValues>({
    resolver: zodResolver(depositSchema),
    defaultValues: {
      amountUsd: 50,
      txHash: '',
    },
  });

  const amountWatch = watch('amountUsd');
  const preview = calculateDepositPreview(Number(amountWatch), activeChannel);

  const handleCopyAddress = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(activeChannel.placeholderAddress).catch(() => {});
    }
    setCopied(true);
    toast.info('Placeholder demo address copied');
    setTimeout(() => setCopied(false), 1800);
  };

  const onSubmit = (values: DepositFormValues) => {
    const res = submitSimulatedDeposit({
      channelId: activeChannel.id,
      amountUsd: values.amountUsd,
      txHash: values.txHash,
      proofFileName,
    });
    if (!res.ok || !res.deposit) {
      toast.error(res.error ?? 'Could not submit deposit');
      return;
    }
    setSubmittedId(res.deposit.id);
    setProofFileName(undefined);
    reset({ amountUsd: 50, txHash: '' });
    toast.success(`Simulated deposit ${res.deposit.id} submitted for verification!`);
  };

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      {/* Header (Matches Stitch Crypto Deposit Reference) */}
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
            <p className="mt-1 text-sm text-sv-on-surface-variant">
              {t('wallet_deposit_sub')}
            </p>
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
                {formatUsd(walletAvailableUsd)} USD
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-sv-outline-variant bg-sv-surface-container p-4 text-sm">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-sv-primary" />
          <p className="text-sv-on-surface">
            All deposits are manually verified by the Social Vault Owner.{' '}
            <span className="text-sv-tertiary font-medium">
              Frontend Demo Notice: Payment channels and addresses below are clearly marked
              placeholders — no real cryptocurrency networks or wallet addresses are live yet.
            </span>
          </p>
        </div>
      </div>

      {/* 2-Column Layout */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Step 1: Select Placeholder Channel & Payment Instructions */}
        <section className="space-y-6 rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6 lg:col-span-6">
          <div className="flex items-center justify-between border-b border-sv-outline-variant pb-4">
            <div className="flex items-center gap-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sv-primary-container text-xs font-bold text-sv-on-primary-container">
                1
              </span>
              <h2 className="font-display text-base font-semibold text-sv-on-surface">
                Step 1 — Select Placeholder Payment Channel
              </h2>
            </div>
            <span className="rounded border border-sv-tertiary/40 bg-sv-tertiary-container/15 px-2 py-0.5 text-[11px] font-semibold text-sv-tertiary">
              Demo Placeholder
            </span>
          </div>

          <div className="space-y-2.5">
            {PLACEHOLDER_CRYPTO_CHANNELS.map((ch) => {
              const active = ch.id === activeChannel.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setSelectedChannelId(ch.id)}
                  className={`flex w-full items-center justify-between rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                    active
                      ? 'border-sv-primary bg-sv-primary-container/10'
                      : 'border-sv-outline-variant bg-sv-surface-low hover:bg-sv-surface-high'
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold text-sv-on-surface">{ch.label}</p>
                    <p className="text-xs text-sv-on-surface-variant">
                      {ch.networkLabel} · Simulated Fee: {ch.feePercent}%
                    </p>
                  </div>
                  {active && <CheckCircle2 className="h-5 w-5 text-sv-primary shrink-0" />}
                </button>
              );
            })}
          </div>

          {/* Placeholder Payment Instructions & QR */}
          <div className="space-y-4 rounded-xl border border-sv-outline-variant bg-sv-surface-lowest p-5">
            <div className="flex flex-col items-center gap-5 sm:flex-row">
              <div className="flex h-32 w-32 shrink-0 flex-col items-center justify-center rounded-xl border border-dashed border-sv-outline-variant bg-sv-surface-container p-3 text-center">
                <QrCode className="h-14 w-14 text-sv-primary" />
                <span className="mt-1.5 text-[10px] font-semibold text-sv-on-surface-variant">
                  PLACEHOLDER QR
                </span>
              </div>

              <div className="w-full flex-1 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-sv-on-surface-variant">
                    Owner Deposit Address (Placeholder)
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-xl border border-sv-outline-variant bg-sv-surface-container p-3">
                  <code className="break-all font-mono text-xs text-sv-on-surface">
                    {activeChannel.placeholderAddress}
                  </code>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={handleCopyAddress}
                    className="shrink-0"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </Button>
                </div>
                <p className="text-xs text-sv-on-surface-variant tabular-nums">
                  {t('wallet_min_notice')} · Est. review: {activeChannel.estimatedMinutes}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-sv-tertiary/40 bg-sv-tertiary-container/15 p-3.5 text-xs text-sv-tertiary">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{activeChannel.warningNote}</p>
            </div>
          </div>
        </section>

        {/* Step 2: Submit Transaction for Manual Verification */}
        <section className="space-y-6 rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6 lg:col-span-6">
          <div className="flex items-center gap-3 border-b border-sv-outline-variant pb-4">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sv-primary-container text-xs font-bold text-sv-on-primary-container">
              2
            </span>
            <h2 className="font-display text-base font-semibold text-sv-on-surface">
              Step 2 — Submit Simulated Deposit Proof
            </h2>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Presets */}
            <div className="space-y-2">
              <Label>Quick Amount Presets (USD)</Label>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {PRESET_AMOUNTS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setValue('amountUsd', preset, { shouldValidate: true })}
                    className={`rounded-lg border py-2 text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                      Number(amountWatch) === preset
                        ? 'border-sv-primary bg-sv-primary-container/15 text-sv-primary'
                        : 'border-sv-outline-variant bg-sv-surface-low text-sv-on-surface hover:bg-sv-surface-high'
                    }`}
                  >
                    ${preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Amount Input */}
            <div className="space-y-1.5">
              <Label htmlFor="deposit-amount">Custom Amount (USD · Min $0.20)</Label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-sv-on-surface-variant">
                  $
                </span>
                <Input
                  id="deposit-amount"
                  type="number"
                  step="0.01"
                  className="pl-8 pr-14 font-mono tabular-nums"
                  {...register('amountUsd', { valueAsNumber: true })}
                />
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-sv-on-surface-variant">
                  USD
                </span>
              </div>
              {errors.amountUsd && (
                <p className="text-xs text-sv-error">{errors.amountUsd.message}</p>
              )}
            </div>

            {/* Fee & Credited Amount Preview */}
            <div className="space-y-2 rounded-xl border border-sv-outline-variant bg-sv-surface-lowest p-4 text-xs">
              <div className="flex justify-between">
                <span className="text-sv-on-surface-variant">Deposit Amount</span>
                <span className="font-semibold text-sv-on-surface tabular-nums">
                  {formatUsd(preview.amountUsd)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sv-on-surface-variant">
                  Channel Fee ({activeChannel.feePercent}%)
                </span>
                <span className="tabular-nums text-sv-on-surface-variant">
                  -{formatUsd(preview.feeUsd)}
                </span>
              </div>
              <div className="flex justify-between border-t border-sv-outline-variant pt-2 text-sm font-bold">
                <span className="text-sv-on-surface">Estimated Credited USD</span>
                <span className="text-sv-secondary tabular-nums">
                  {formatUsd(preview.creditedUsd)}
                </span>
              </div>
            </div>

            {/* Transaction ID / Hash */}
            <div className="space-y-1.5">
              <Label htmlFor="deposit-txhash">Transaction ID / Hash (Simulated)</Label>
              <Input
                id="deposit-txhash"
                placeholder="e.g. DEMO-TX-8839201948"
                className="font-mono text-xs"
                {...register('txHash')}
              />
              {errors.txHash && (
                <p className="text-xs text-sv-error">{errors.txHash.message}</p>
              )}
            </div>

            {/* Screenshot / Proof Upload */}
            <div className="space-y-1.5">
              <Label htmlFor="deposit-proof">Payment Screenshot / Proof (Optional)</Label>
              <label
                htmlFor="deposit-proof"
                className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-sv-outline-variant bg-sv-surface-lowest p-5 text-center transition-colors hover:border-sv-primary"
              >
                <UploadCloud className="mb-1.5 h-6 w-6 text-sv-primary" />
                <span className="text-xs font-medium text-sv-on-surface">
                  {proofFileName
                    ? `Selected file: ${proofFileName}`
                    : 'Click to upload receipt screenshot (PNG, JPG, PDF)'}
                </span>
                <span className="mt-0.5 text-[11px] text-sv-on-surface-variant">
                  Stored locally as filename metadata in this frontend demo
                </span>
                <input
                  id="deposit-proof"
                  type="file"
                  accept="image/*,.pdf"
                  className="hidden"
                  onChange={(e) => setProofFileName(e.target.files?.[0]?.name)}
                />
              </label>
            </div>

            <Button type="submit" size="lg" className="w-full">
              <CheckCircle2 className="h-4 w-4" />
              <span>{t('wallet_submit_deposit')}</span>
            </Button>

            {submittedId && (
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-sv-secondary/35 bg-sv-secondary/10 p-4 text-xs sm:flex-row sm:items-center">
                <div>
                  <p className="font-semibold text-sv-secondary">
                    Deposit {submittedId} Queued (Under Review)
                  </p>
                  <p className="mt-0.5 text-sv-on-surface">
                    Inspect or simulate owner approval inside Deposit History.
                  </p>
                </div>
                <Button asChild size="sm" variant="emerald">
                  <Link href="/wallet/deposits">View History</Link>
                </Button>
              </div>
            )}
          </form>
        </section>
      </div>
    </main>
  );
}
