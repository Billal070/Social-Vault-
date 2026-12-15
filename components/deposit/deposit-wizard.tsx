'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  Info,
  LayoutDashboard,
  LifeBuoy,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Timer,
  Trash2,
  UploadCloud,
  Wallet,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatUsd } from '@/lib/marketplace-logic';
import { cn } from '@/lib/utils';
import {
  computeDepositFeeUsd,
  depositMethodLabel,
  depositStatusMeta,
  formatCoinRate,
  formatCountdown,
  formatDepositDateTime,
  formatProcessingTime,
  formatUsdt,
  validateTransactionReference,
} from '@/lib/deposit-logic';
import {
  cancelDepositQuote,
  createDepositLogoSignedUrl,
  createDepositQrSignedUrl,
  createDepositQuote,
  getDepositRequest,
  getPublicDepositConfig,
  submitDepositPayment,
  type DepositCancellation,
  type DepositPaymentResult,
  type DepositQuote,
  type DepositRequestDetail,
  type DepositStatus,
  type PublicDepositMethod,
} from '@/services/wallet-service';

type StepId = 1 | 2 | 3;

const STEPS: { id: StepId; label: string }[] = [
  { id: 1, label: 'Select method' },
  { id: 2, label: 'Send payment' },
  { id: 3, label: 'Status' },
];

const PRESETS = [20, 50, 100, 500];
const MAX_PROOF_BYTES = 10 * 1024 * 1024;
const ALLOWED_PROOF_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'];

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to the legacy path below.
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand('copy');
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}

function DepositProgress({ step }: { step: StepId }) {
  return (
    <div className="border-b border-sv-hairline bg-sv-surface-low/40 px-4 py-3.5 sm:px-6">
      <div className="flex items-center gap-2 sm:hidden">
        <span className="text-xs font-semibold text-sv-on-surface">Step {step} of 3</span>
        <span className="truncate text-xs text-sv-on-surface-variant">
          · {STEPS[step - 1].label}
        </span>
        <div className="ml-auto flex shrink-0 gap-1" aria-hidden="true">
          {STEPS.map((item) => (
            <span
              key={item.id}
              className={cn(
                'h-1.5 w-5 rounded-full',
                item.id < step
                  ? 'bg-sv-primary/50'
                  : item.id === step
                    ? 'bg-sv-primary'
                    : 'bg-sv-surface-bright',
              )}
            />
          ))}
        </div>
      </div>

      <ol className="hidden items-center gap-2 sm:flex" aria-label="Deposit progress">
        {STEPS.map((item, index) => (
          <li key={item.id} className="flex min-w-0 flex-1 items-center gap-2 last:flex-none">
            {index > 0 && (
              <span
                aria-hidden="true"
                className={cn(
                  'h-px min-w-3 flex-1',
                  item.id <= step ? 'bg-sv-primary/40' : 'bg-sv-outline-variant',
                )}
              />
            )}
            <span
              aria-current={step === item.id ? 'step' : undefined}
              className="flex min-w-0 items-center gap-2"
            >
              <span
                className={cn(
                  'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold',
                  step > item.id
                    ? 'bg-sv-primary/15 text-sv-primary'
                    : step === item.id
                      ? 'bg-sv-primary-container text-sv-on-primary-container'
                      : 'bg-sv-surface-high text-sv-on-surface-variant',
                )}
              >
                {step > item.id ? <Check className="h-3.5 w-3.5" /> : item.id}
              </span>
              <span
                className={cn(
                  'truncate text-[11px] font-semibold',
                  step === item.id ? 'text-sv-on-surface' : 'text-sv-on-surface-variant',
                )}
              >
                {item.label}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function StatusBadge({ status }: { status: DepositStatus }) {
  const meta = depositStatusMeta(status);
  const Icon =
    meta.tone === 'success' ? CheckCircle2 : meta.tone === 'danger' ? XCircle : Clock;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide',
        meta.tone === 'success' && 'border-sv-secondary/40 bg-sv-secondary/10 text-sv-secondary',
        meta.tone === 'danger' && 'border-sv-error/40 bg-sv-error/10 text-sv-error',
        meta.tone === 'warning' && 'border-sv-tertiary/40 bg-sv-tertiary/10 text-sv-tertiary',
        meta.tone === 'pending' && 'border-sv-tertiary/40 bg-sv-tertiary/10 text-sv-tertiary',
      )}
    >
      <Icon className="h-3 w-3" />
      {meta.label}
    </span>
  );
}

type CopyState = { key: string; ok: boolean } | null;

function TokenLogo({
  path,
  asset,
  fallback,
  size = 'md',
}: {
  path: string | null;
  asset: string;
  fallback?: string;
  size?: 'sm' | 'md';
}) {
  const { data: url } = useQuery({
    queryKey: ['deposit-logo-url', path],
    queryFn: async () => (path ? createDepositLogoSignedUrl(path) : null),
    enabled: Boolean(path),
    staleTime: 10 * 60 * 1000,
    retry: 0,
  });

  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-sv-outline-variant',
        url ? 'bg-white' : 'bg-sv-surface-high',
        size === 'md' ? 'h-10 w-10' : 'h-5 w-5',
      )}
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={`${asset} logo`} className="h-full w-full object-contain" />
      ) : (
        <span
          className={cn(
            'font-display font-bold text-sv-on-surface',
            size === 'md' ? 'text-base' : 'text-[9px]',
          )}
        >
          {fallback ?? (asset.slice(0, 1) || '?')}
        </span>
      )}
    </span>
  );
}

function CopyButton({
  copyKey,
  value,
  label,
  copyState,
  onCopy,
  className,
}: {
  copyKey: string;
  value: string;
  label: string;
  copyState: CopyState;
  onCopy: (key: string, value: string) => void;
  className?: string;
}) {
  const active = copyState?.key === copyKey;
  const copied = active && copyState.ok;
  const failed = active && !copyState.ok;

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => onCopy(copyKey, value)}
      className={cn(
        'shrink-0',
        copied && 'border-sv-secondary/50 text-sv-secondary',
        failed && 'border-sv-error/50 text-sv-error',
        className,
      )}
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? 'Copied' : failed ? 'Copy failed' : label}
    </Button>
  );
}

function MethodCard({
  method,
  effectiveMinUsd,
  selected,
  onSelect,
}: {
  method: PublicDepositMethod;
  effectiveMinUsd: number;
  selected: boolean;
  onSelect: () => void;
}) {
  const processing = formatProcessingTime(method.avgProcessingMinutes);
  const rateUnavailable = method.activeRateUsd === null;
  const feeLabel =
    method.feeType === 'fixed' && method.feeFixedUsd > 0
      ? `Fee ${formatUsd(method.feeFixedUsd)}`
      : method.feeType === 'percent' && method.feePercent > 0
        ? `Fee ${method.feePercent}%`
        : null;

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      disabled={rateUnavailable}
      className={cn(
        'flex w-full flex-col rounded-xl border p-4 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60',
        selected
          ? 'border-sv-primary bg-sv-primary/5'
          : 'border-sv-outline-variant bg-sv-surface-low hover:border-sv-primary/60 hover:bg-sv-surface-high/40',
      )}
    >
      <span className="flex items-start justify-between gap-3">
        <span className="flex min-w-0 items-center gap-3">
          <TokenLogo
            path={method.logoImagePath}
            asset={method.asset}
            fallback={method.methodType === 'binance_pay' ? 'B' : '₮'}
          />
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-sv-on-surface">
              {method.methodType === 'binance_pay'
                ? 'Binance Pay'
                : `${method.asset} · ${method.network}`}
            </span>
            <span className="block truncate text-[11px] text-sv-on-surface-variant">
              {method.methodType === 'binance_pay'
                ? 'Pay with your Binance account'
                : method.networkDisplayName}
            </span>
          </span>
        </span>
        <span
          className={cn(
            'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border',
            selected
              ? 'border-sv-primary bg-sv-primary text-sv-on-primary-container'
              : 'border-sv-outline-variant',
          )}
        >
          {selected && <Check className="h-3 w-3" />}
        </span>
      </span>

      <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-sv-on-surface-variant">
        {processing && (
          <span className="inline-flex items-center gap-1 font-medium text-sv-secondary">
            <Clock className="h-3 w-3" />
            {processing}
          </span>
        )}
        {feeLabel && <span className="font-medium text-sv-on-surface">{feeLabel}</span>}
        <span>Min {formatUsd(effectiveMinUsd)}</span>
        {rateUnavailable && (
          <span className="font-medium text-sv-on-surface-variant">Temporarily unavailable</span>
        )}
      </span>
    </button>
  );
}

type TimelineState = 'done' | 'current' | 'failed' | 'upcoming';

function DepositTimeline({
  status,
  approvedUsd,
}: {
  status: DepositStatus;
  approvedUsd: number | null;
}) {
  const approved = status === 'approved';
  const rejected = status === 'rejected';

  const entries: { title: string; detail: string; state: TimelineState }[] = [
    {
      title: 'Deposit request created',
      detail: 'Your deposit details were recorded securely.',
      state: 'done',
    },
    {
      title: 'Payment reference submitted',
      detail: 'The transaction reference was recorded.',
      state: 'done',
    },
    {
      title: 'Processing',
      detail: approved
        ? 'Processing completed.'
        : rejected
          ? 'This deposit was rejected.'
          : 'We are checking your payment.',
      state: approved ? 'done' : rejected ? 'failed' : 'current',
    },
    {
      title: 'Wallet credited',
      detail:
        approved && approvedUsd !== null
          ? `${formatUsd(approvedUsd)} credited to your USD wallet.`
          : 'Your wallet is credited when processing completes.',
      state: approved ? 'done' : 'upcoming',
    },
  ];

  return (
    <ol className="mt-4">
      {entries.map((entry, index) => {
        const isLast = index === entries.length - 1;
        return (
          <li key={entry.title} className="relative flex gap-3 pb-5 last:pb-0">
            {!isLast && (
              <span
                aria-hidden="true"
                className={cn(
                  'absolute bottom-0 left-[11px] top-6 w-px',
                  entry.state === 'done' ? 'bg-sv-secondary/40' : 'bg-sv-outline-variant',
                )}
              />
            )}
            <span
              className={cn(
                'relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border',
                entry.state === 'done'
                  ? 'border-sv-secondary/50 bg-sv-secondary/15 text-sv-secondary'
                  : entry.state === 'current'
                    ? 'border-sv-tertiary/50 bg-sv-tertiary/15 text-sv-tertiary'
                    : entry.state === 'failed'
                      ? 'border-sv-error/50 bg-sv-error/15 text-sv-error'
                      : 'border-sv-outline-variant bg-sv-surface-high text-sv-on-surface-variant',
              )}
            >
              {entry.state === 'done' && <Check className="h-3.5 w-3.5" />}
              {entry.state === 'current' && (
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sv-tertiary" />
              )}
              {entry.state === 'failed' && <XCircle className="h-3.5 w-3.5" />}
              {entry.state === 'upcoming' && <Wallet className="h-3 w-3" />}
            </span>
            <div className="min-w-0 pt-0.5">
              <p
                className={cn(
                  'text-xs font-semibold',
                  entry.state === 'current'
                    ? 'text-sv-tertiary'
                    : entry.state === 'failed'
                      ? 'text-sv-error'
                      : entry.state === 'upcoming'
                        ? 'text-sv-on-surface-variant'
                        : 'text-sv-on-surface',
                )}
              >
                {entry.title}
              </p>
              <p className="mt-0.5 text-[11px] text-sv-on-surface-variant">{entry.detail}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function ReceiptRow({
  label,
  value,
  accent,
  mono,
}: {
  label: string;
  value: string;
  accent?: boolean;
  mono?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <span className="text-[11px] text-sv-on-surface-variant">{label}</span>
      <span
        className={cn(
          'break-all text-right text-xs font-medium',
          mono && 'font-mono',
          accent ? 'text-sv-secondary' : 'text-sv-on-surface',
        )}
      >
        {value}
      </span>
    </div>
  );
}

export function DepositWizard({
  standingBlocked,
  standing,
}: {
  standingBlocked: boolean;
  standing: 'active' | 'restricted' | 'suspended';
}) {
  const [step, setStep] = useState<StepId>(1);
  const [selectedMethodId, setSelectedMethodId] = useState<string | null>(null);
  const [amount, setAmount] = useState('');
  const [quote, setQuote] = useState<DepositQuote | null>(null);
  const [quoteDeadline, setQuoteDeadline] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [creatingQuote, setCreatingQuote] = useState(false);
  const [txReference, setTxReference] = useState('');
  const [txTouched, setTxTouched] = useState(false);
  const [txSubmitError, setTxSubmitError] = useState<string | null>(null);
  const [proof, setProof] = useState<{ file: File; previewUrl: string | null } | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<DepositPaymentResult | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [copyState, setCopyState] = useState<CopyState>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [cancellation, setCancellation] = useState<DepositCancellation | null>(null);
  const [failedQrPath, setFailedQrPath] = useState<string | null>(null);

  const proofInputRef = useRef<HTMLInputElement | null>(null);
  const proofUrlRef = useRef<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const configQuery = useQuery({
    queryKey: ['public-deposit-config'],
    queryFn: getPublicDepositConfig,
    staleTime: 15_000,
    refetchOnWindowFocus: true,
    retry: 1,
  });
  const config = configQuery.data ?? null;
  const methods = config?.methods ?? [];
  const selectedMethod: PublicDepositMethod | null =
    methods.find((method) => method.id === selectedMethodId) ?? null;

  const rateAvailable = (selectedMethod?.activeRateUsd ?? 0) > 0;
  const minAmount = Math.max(config?.minUsd ?? 0, selectedMethod?.minUsd ?? 0);
  const maxAmount = Math.min(
    config?.maxUsd ?? Number.POSITIVE_INFINITY,
    selectedMethod?.maxUsd ?? Number.POSITIVE_INFINITY,
  );
  const amountNumber = amount.trim() === '' ? Number.NaN : Number(amount);
  const amountValid =
    Number.isFinite(amountNumber) && amountNumber >= minAmount && amountNumber <= maxAmount;
  const amountError =
    amount.trim() === '' || !Number.isFinite(amountNumber)
      ? null
      : amountNumber < minAmount
        ? `Minimum is ${formatUsd(minAmount)}.`
        : amountNumber > maxAmount
          ? `Maximum is ${formatUsd(maxAmount)}.`
          : null;

  const previewFee =
    selectedMethod && amountValid
      ? computeDepositFeeUsd(selectedMethod, amountNumber)
      : 0;
  const previewTotal = amountValid ? amountNumber + previewFee : 0;

  const secondsLeft =
    quoteDeadline === null ? 0 : Math.max(0, Math.ceil((quoteDeadline - now) / 1000));
  const quoteExpired = step === 2 && quote !== null && secondsLeft <= 0;

  useEffect(() => {
    if (step !== 2 || quoteDeadline === null) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [step, quoteDeadline]);

  useEffect(
    () => () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      if (proofUrlRef.current) URL.revokeObjectURL(proofUrlRef.current);
    },
    [],
  );

  const requestQuery = useQuery({
    queryKey: ['deposit-request', submitted?.requestId],
    queryFn: async () => {
      if (!submitted) return null;
      return getDepositRequest(submitted.requestId);
    },
    enabled: Boolean(submitted?.requestId),
    refetchInterval: (query) => {
      const data = query.state.data as DepositRequestDetail | null | undefined;
      return data && (data.status === 'pending_review' || data.status === 'flagged')
        ? 15_000
        : false;
    },
  });
  const requestDetail = requestQuery.data ?? null;

  // Owner-uploaded QR images live in a private bucket; Buyers receive a
  // short-lived signed URL tied to the quote snapshot.
  const qrImagePath =
    quote?.method.qrMode === 'custom' ? quote.method.qrImagePath : null;
  const qrImageQuery = useQuery({
    queryKey: ['deposit-qr-url', qrImagePath],
    queryFn: async () => (qrImagePath ? createDepositQrSignedUrl(qrImagePath) : null),
    enabled: Boolean(qrImagePath),
    staleTime: 10 * 60 * 1000,
    retry: 0,
  });
  const qrImageUrl = qrImagePath ? (qrImageQuery.data ?? null) : null;
  const qrImagePending = Boolean(qrImagePath) && qrImageQuery.isPending;
  const qrImageFailed =
    Boolean(qrImagePath) &&
    (qrImageQuery.isError ||
      failedQrPath === qrImagePath ||
      (!qrImageQuery.isPending && qrImageQuery.data === null));

  const txLiveError = txTouched ? validateTransactionReference(txReference) : null;
  const txError = txSubmitError ?? txLiveError;

  const setProofFile = (next: { file: File; previewUrl: string | null } | null) => {
    if (proofUrlRef.current) URL.revokeObjectURL(proofUrlRef.current);
    proofUrlRef.current = next?.previewUrl ?? null;
    setProof(next);
  };

  const removeProof = () => {
    setProofFile(null);
    setFileError(null);
    if (proofInputRef.current) proofInputRef.current.value = '';
  };

  const handleProofFile = (file: File | undefined) => {
    setFileError(null);
    if (!file) return;
    if (!ALLOWED_PROOF_TYPES.includes(file.type)) {
      setFileError('Use a PNG, JPG, WebP or PDF file.');
      if (proofInputRef.current) proofInputRef.current.value = '';
      return;
    }
    if (file.size > MAX_PROOF_BYTES) {
      setFileError('That file is larger than the 10 MB limit.');
      if (proofInputRef.current) proofInputRef.current.value = '';
      return;
    }
    setProofFile({
      file,
      previewUrl: file.type.startsWith('image/') ? URL.createObjectURL(file) : null,
    });
  };

  const handleCopy = async (key: string, value: string) => {
    const ok = await copyText(value);
    setCopyState({ key, ok });
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopyState(null), 2200);
  };

  const applyQuote = (next: DepositQuote) => {
    const createdAt = new Date(next.createdAt).getTime();
    const expiresAt = new Date(next.expiresAt).getTime();
    const lifetime = Math.max(0, expiresAt - createdAt);
    setQuote(next);
    // Clock reads happen only from the click handler after the quote RPC resolves.
    // eslint-disable-next-line react-hooks/purity
    setQuoteDeadline(Date.now() + lifetime);
    // eslint-disable-next-line react-hooks/purity
    setNow(Date.now());
    setCancellation(null);
    setTxReference('');
    setTxTouched(false);
    setTxSubmitError(null);
    setSubmitError(null);
    setFileError(null);
    setProofFile(null);
    if (proofInputRef.current) proofInputRef.current.value = '';
  };

  const handleCreateQuote = async () => {
    if (!selectedMethod || !amountValid || standingBlocked || !rateAvailable) return;
    setCreatingQuote(true);
    setQuoteError(null);
    const result = await createDepositQuote(selectedMethod.id, amountNumber);
    setCreatingQuote(false);
    if (!result.ok) {
      setQuoteError(result.message);
      return;
    }
    applyQuote(result.quote);
    setStep(2);
  };

  const handleRefreshQuote = async () => {
    if (!quote) return;
    setCreatingQuote(true);
    setQuoteError(null);
    const result = await createDepositQuote(quote.method.methodId, quote.usd);
    setCreatingQuote(false);
    if (!result.ok) {
      setQuoteError(result.message);
      return;
    }
    applyQuote(result.quote);
  };

  const handleConfirmCancel = async () => {
    if (!quote || cancelling) return;
    setCancelling(true);
    setCancelError(null);
    const result = await cancelDepositQuote(quote.quoteId);
    setCancelling(false);

    if (!result.ok) {
      setCancelError(result.message);
      return;
    }

    // Invalidate locally: the quote is cancelled server-side and can never be
    // submitted, so stop the countdown and return to method selection.
    setCancellation(result.cancellation);
    setCancelOpen(false);
    setQuote(null);
    setQuoteDeadline(null);
    setQuoteError(null);
    setSubmitError(null);
    setTxReference('');
    setTxTouched(false);
    setTxSubmitError(null);
    removeProof();
    setStep(1);
  };

  const handleSubmit = async () => {
    if (!quote || quoteExpired) return;
    setTxTouched(true);
    setTxSubmitError(null);
    setSubmitError(null);

    const txErrorValue = validateTransactionReference(txReference);
    if (txErrorValue) {
      setTxSubmitError(txErrorValue);
      return;
    }
    if (quote.method.proofRequired && !proof) {
      setFileError('A payment proof is required for this method.');
      return;
    }

    setSubmitting(true);
    const result = await submitDepositPayment({
      quoteId: quote.quoteId,
      txReference,
      proofFile: proof?.file ?? null,
    });
    setSubmitting(false);

    if (!result.ok) {
      setSubmitError(result.message);
      return;
    }

    setSubmitted(result.payment);
    setStep(3);
    if (proofUrlRef.current) {
      URL.revokeObjectURL(proofUrlRef.current);
      proofUrlRef.current = null;
    }
    setProof(null);
  };

  const stepTransition = 'animate-in fade-in slide-in-from-bottom-1 duration-200';

  return (
    <section className="sv-card overflow-hidden" aria-label="Crypto deposit wizard">
      <DepositProgress step={step} />
      <div className="p-4 sm:p-6 lg:p-8">
        {standingBlocked && (
          <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-sv-tertiary/40 bg-sv-tertiary/10 p-3.5 text-xs">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-sv-tertiary" />
            <p className="leading-relaxed text-sv-on-surface-variant">
              <strong className="font-semibold text-sv-on-surface">
                {standing === 'suspended' ? 'Suspended account.' : 'Restricted account.'}
              </strong>{' '}
              New deposits are blocked right now. Contact support to resolve the open issue.
            </p>
          </div>
        )}

        {/* ------------------------------ step 1 ------------------------------ */}
        {step === 1 && (
          <div key="step-1" className={cn('space-y-6', stepTransition)}>
            {cancellation && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-sv-outline-variant bg-sv-surface-low p-3.5 text-xs"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sv-secondary" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-sv-on-surface">Deposit cancelled</p>
                  <p className="mt-0.5 leading-relaxed text-sv-on-surface-variant">
                    Your deposit quote of {formatUsd(cancellation.usd)} was cancelled and can no
                    longer be paid or submitted. No funds were charged or credited. If you already
                    sent crypto outside the platform, that payment is not reversed by cancelling
                    the quote.
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-sv-on-surface-variant">
                    Reference {cancellation.reference}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Dismiss cancellation message"
                  onClick={() => setCancellation(null)}
                  className="shrink-0"
                >
                  <XCircle className="h-4 w-4" />
                </Button>
              </div>
            )}
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="sv-eyebrow">Step 1</p>
                <h2 className="mt-1 font-display text-xl font-semibold text-sv-on-surface sm:text-2xl">
                  Choose how to pay
                </h2>
                <p className="mt-1 max-w-xl text-sm text-sv-on-surface-variant">
                  Select a payment method and enter the USD amount you want to deposit.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-sv-secondary/40 bg-sv-secondary/10 px-2.5 py-1.5 text-[11px] font-semibold text-sv-secondary">
                <ShieldCheck className="h-3.5 w-3.5" />
                Secure payment details
              </span>
            </div>

            {configQuery.isPending ? (
              <div className="space-y-3" aria-label="Loading payment methods">
                <div className="h-24 animate-pulse rounded-xl bg-sv-surface-low" />
                <div className="h-24 animate-pulse rounded-xl bg-sv-surface-low" />
                <div className="h-32 animate-pulse rounded-xl bg-sv-surface-low" />
              </div>
            ) : !config || methods.length === 0 ? (
              <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-low p-8 text-center">
                <Wallet className="mx-auto h-8 w-8 text-sv-on-surface-variant" />
                <h3 className="mt-2 font-display text-base font-semibold text-sv-on-surface">
                  Deposits are unavailable right now
                </h3>
                <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-sv-on-surface-variant">
                  No payment method is enabled yet, or the deposit configuration could not be
                  loaded. Please try again shortly.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-4"
                  onClick={() => void configQuery.refetch()}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retry
                </Button>
              </div>
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  {methods.map((method) => (
                    <MethodCard
                      key={method.id}
                      method={method}
                      effectiveMinUsd={Math.max(config?.minUsd ?? 0, method.minUsd)}
                      selected={selectedMethodId === method.id}
                      onSelect={() => {
                        setSelectedMethodId(method.id);
                        setQuoteError(null);
                      }}
                    />
                  ))}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="deposit-amount">Deposit amount (USD)</Label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-display text-lg font-semibold text-sv-on-surface-variant">
                      $
                    </span>
                    <Input
                      id="deposit-amount"
                      type="number"
                      inputMode="decimal"
                      min={minAmount}
                      step="0.01"
                      placeholder="0.00"
                      value={amount}
                      onChange={(event) => {
                        setAmount(event.target.value);
                        setQuoteError(null);
                      }}
                      aria-invalid={Boolean(amountError)}
                      aria-describedby="deposit-amount-help"
                      className="h-14 pl-9 pr-14 font-display text-xl font-bold tabular-nums"
                    />
                    <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-sv-on-surface-variant">
                      USD
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setAmount(String(preset))}
                        aria-pressed={amount === String(preset)}
                        className={cn(
                          'min-h-11 rounded-lg border text-[11px] font-semibold tabular-nums transition-colors sm:text-xs',
                          amount === String(preset)
                            ? 'border-sv-primary bg-sv-primary/10 text-sv-primary'
                            : 'border-sv-outline-variant bg-sv-surface-low text-sv-on-surface-variant hover:border-sv-primary/60 hover:text-sv-on-surface',
                        )}
                      >
                        ${preset}
                      </button>
                    ))}
                  </div>
                  <p id="deposit-amount-help" className="text-[11px] text-sv-on-surface-variant">
                    {selectedMethod
                      ? Number.isFinite(maxAmount)
                        ? `This method accepts ${formatUsd(minAmount)} – ${formatUsd(maxAmount)}.`
                        : `This method accepts a minimum of ${formatUsd(minAmount)}.`
                      : 'Select a payment method to see its limits.'}
                  </p>
                  {amountError && (
                    <p role="alert" className="text-xs font-medium text-sv-error">
                      {amountError}
                    </p>
                  )}
                </div>

                {selectedMethod && amountValid && previewFee > 0 && (
                  <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-low p-4">
                    <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
                      <div>
                        <p className="text-sv-on-surface-variant">Deposit</p>
                        <p className="mt-0.5 font-semibold tabular-nums text-sv-on-surface">
                          {formatUsd(amountNumber)}
                        </p>
                      </div>
                      <div>
                        <p className="text-sv-on-surface-variant">Fee</p>
                        <p className="mt-0.5 font-semibold tabular-nums text-sv-on-surface">
                          {formatUsd(previewFee)}
                        </p>
                      </div>
                      <div>
                        <p className="text-sv-on-surface-variant">Total payable</p>
                        <p className="mt-0.5 font-semibold tabular-nums text-sv-secondary">
                          {formatUsd(previewTotal)}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {quoteError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-sv-error/40 bg-sv-error/5 p-3 text-xs"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-sv-error" />
                    <span className="text-sv-on-surface-variant">{quoteError}</span>
                  </div>
                )}

                <div className="flex flex-col-reverse gap-2 border-t border-sv-hairline pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-[11px] text-sv-on-surface-variant">
                    A secure quote is created before payment details are shown.
                  </p>
                  <Button
                    type="button"
                    onClick={() => void handleCreateQuote()}
                    disabled={
                      !selectedMethod || !amountValid || standingBlocked || creatingQuote || !rateAvailable
                    }
                    className="sm:min-w-52"
                  >
                    {creatingQuote ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Creating quote…
                      </>
                    ) : (
                      <>
                        Continue to payment
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </Button>
                </div>
              </>
            )}
          </div>
        )}

        {/* ------------------------------ step 2 ------------------------------ */}
        {step === 2 && quote && (
          <div key="step-2" className={cn('space-y-6', stepTransition)}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="sv-eyebrow">Step 2</p>
                <h2 className="mt-1 font-display text-xl font-semibold text-sv-on-surface sm:text-2xl">
                  Send payment
                </h2>
                <p className="mt-1 max-w-xl text-sm text-sv-on-surface-variant">
                  Send the exact amount using the details below, then submit the payment
                  reference.
                </p>
              </div>
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold tabular-nums',
                  quoteExpired
                    ? 'border-sv-error/40 bg-sv-error/10 text-sv-error'
                    : 'border-sv-tertiary/40 bg-sv-tertiary/10 text-sv-tertiary',
                )}
              >
                <Timer className="h-3.5 w-3.5" />
                {quoteExpired ? 'Quote expired' : `Expires in ${formatCountdown(secondsLeft)}`}
              </span>
            </div>

            {quoteExpired && (
              <div
                role="alert"
                className="flex flex-wrap items-center gap-2 rounded-xl border border-sv-error/40 bg-sv-error/5 p-3 text-xs text-sv-on-surface"
              >
                <Clock className="h-4 w-4 shrink-0 text-sv-error" />
                <span>This quote expired before submission.</span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void handleRefreshQuote()}
                  disabled={creatingQuote}
                >
                  {creatingQuote ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  Get a new quote
                </Button>
              </div>
            )}

            {quoteError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-sv-error/40 bg-sv-error/5 p-3 text-xs"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-sv-error" />
                <span className="text-sv-on-surface-variant">{quoteError}</span>
              </div>
            )}

            <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-low p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 rounded-md border border-sv-primary/40 bg-sv-primary/5 px-2 py-1 text-[11px] font-bold text-sv-primary">
                  <TokenLogo
                    path={quote.method.logoImagePath}
                    asset={quote.method.asset}
                    size="sm"
                  />
                  {depositMethodLabel(quote.method)}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wide text-sv-on-surface-variant">
                    You send
                  </p>
                  <p className="mt-0.5 font-display text-2xl font-bold tabular-nums text-sv-on-surface">
                    {formatUsdt(quote.usdtAmount)} {quote.method.asset}
                  </p>
                </div>
                <CopyButton
                  copyKey="quote-usdt"
                  value={formatUsdt(quote.usdtAmount)}
                  label="Copy amount"
                  copyState={copyState}
                  onCopy={handleCopy}
                />
              </div>

              <div className="mt-3 space-y-1.5 border-t border-sv-hairline pt-2.5 text-xs">
                <div className="flex justify-between gap-3">
                  <span className="text-sv-on-surface-variant">Deposit amount</span>
                  <span className="tabular-nums text-sv-on-surface">
                    {formatUsd(quote.usd)}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-sv-on-surface-variant">Exchange rate</span>
                  <span className="tabular-nums text-sv-on-surface">
                    1 {quote.method.asset} = ${formatCoinRate(quote.rate)}
                  </span>
                </div>
                {quote.feeUsd > 0 && (
                  <div className="flex justify-between gap-3">
                    <span className="text-sv-on-surface-variant">Fee</span>
                    <span className="tabular-nums text-sv-on-surface">
                      {formatUsd(quote.feeUsd)}
                    </span>
                  </div>
                )}
                {quote.feeUsd > 0 && (
                  <div className="flex justify-between gap-3 border-t border-sv-hairline pt-1.5 font-semibold">
                    <span>Total payable</span>
                    <span className="tabular-nums text-sv-on-surface">
                      {formatUsd(quote.totalUsd)}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-lowest p-4">
              <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
                {qrImagePath && !qrImageFailed ? (
                  <div className="flex h-[196px] w-[196px] shrink-0 items-center justify-center rounded-xl border border-sv-outline-variant bg-white p-2.5 sm:h-[212px] sm:w-[212px]">
                    {qrImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={qrImageUrl}
                        alt="Scan this QR code to pay your deposit"
                        className="h-full w-full object-contain"
                        onError={() => setFailedQrPath(qrImagePath)}
                      />
                    ) : (
                      <span className="flex flex-col items-center gap-2 text-center text-[10px] text-sv-on-surface-variant">
                        {qrImagePending ? (
                          <>
                            <Loader2 className="h-5 w-5 animate-spin" />
                            Loading QR…
                          </>
                        ) : (
                          <>
                            <AlertTriangle className="h-5 w-5 text-sv-tertiary" />
                            QR unavailable — use the address below
                          </>
                        )}
                      </span>
                    )}
                  </div>
                ) : quote.method.qrPayload ? (
                  <div className="shrink-0 rounded-xl border border-sv-outline-variant bg-white p-2.5">
                    <QRCodeSVG
                      value={quote.method.qrPayload}
                      size={184}
                      level="M"
                      bgColor="#ffffff"
                      fgColor="#0b0e15"
                      marginSize={2}
                      className="h-auto w-[184px] max-w-full"
                    />
                  </div>
                ) : (
                  <div className="flex h-[196px] w-[196px] shrink-0 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-sv-outline-variant bg-sv-surface-low px-3 text-center">
                    <Wallet className="h-7 w-7 text-sv-on-surface-variant" />
                    <span className="text-[10px] text-sv-on-surface-variant">
                      {qrImagePath
                        ? 'QR unavailable — copy the address below'
                        : 'QR not configured — copy the address below'}
                    </span>
                  </div>
                )}

                <div className="w-full min-w-0 flex-1 space-y-3">
                  {quote.method.methodType === 'binance_pay' ? (
                    <div className="space-y-2.5">
                      {quote.method.payIdentifier && (
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wide text-sv-on-surface-variant">
                            Binance ID
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <code className="min-w-0 break-all rounded-lg border border-sv-outline-variant bg-sv-surface-low px-3 py-2 font-mono text-[11px] text-sv-on-surface">
                              {quote.method.payIdentifier}
                            </code>
                            <CopyButton
                              copyKey="binance-id"
                              value={quote.method.payIdentifier}
                              label="Copy ID"
                              copyState={copyState}
                              onCopy={handleCopy}
                            />
                          </div>
                        </div>
                      )}
                      {quote.method.payEmail && (
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wide text-sv-on-surface-variant">
                            Binance email
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <code className="min-w-0 break-all rounded-lg border border-sv-outline-variant bg-sv-surface-low px-3 py-2 font-mono text-[11px] text-sv-on-surface">
                              {quote.method.payEmail}
                            </code>
                            <CopyButton
                              copyKey="binance-email"
                              value={quote.method.payEmail}
                              label="Copy email"
                              copyState={copyState}
                              onCopy={handleCopy}
                            />
                          </div>
                        </div>
                      )}
                      {!quote.method.payIdentifier && !quote.method.payEmail && (
                        <p className="text-xs text-sv-error">
                          Payment details are missing. Contact support before paying.
                        </p>
                      )}
                    </div>
                  ) : (
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wide text-sv-on-surface-variant">
                        Deposit wallet address
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <code className="min-w-0 flex-1 break-all rounded-lg border border-sv-outline-variant bg-sv-surface-low px-3 py-2 font-mono text-[11px] leading-relaxed text-sv-on-surface">
                          {quote.method.walletAddress ?? 'Not configured'}
                        </code>
                        <CopyButton
                          copyKey="wallet-address"
                          value={quote.method.walletAddress ?? ''}
                          label="Copy address"
                          copyState={copyState}
                          onCopy={handleCopy}
                          className={cn(!quote.method.walletAddress && 'hidden')}
                        />
                      </div>
                    </div>
                  )}

                  {quote.method.memo && (
                    <p className="text-[11px] text-sv-on-surface-variant">
                      Memo / tag: <span className="font-mono text-sv-on-surface">{quote.method.memo}</span>
                    </p>
                  )}

                  <div className="flex items-start gap-2 rounded-lg border border-sv-tertiary/40 bg-sv-tertiary/10 p-2.5 text-[11px] leading-relaxed text-sv-on-surface-variant">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sv-tertiary" />
                    <span>
                      {quote.method.methodType === 'binance_pay'
                        ? 'Send only through Binance Pay to this account. Other transfers cannot be matched.'
                        : `Send only ${quote.method.asset} on ${quote.method.network}. A different asset or network can be lost permanently.`}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-low p-4">
              <h3 className="text-xs font-semibold text-sv-on-surface">Payment instructions</h3>
              <p className="mt-2 whitespace-pre-line text-[11px] leading-relaxed text-sv-on-surface-variant">
                {quote.method.instructions || 'Send the exact amount to the payment details above.'}
              </p>
              {quote.method.avgProcessingMinutes && (
                <p className="mt-2 flex items-center gap-1.5 border-t border-sv-hairline pt-2 text-[11px] font-medium text-sv-secondary">
                  <Clock className="h-3 w-3" />
                  Usually takes {formatProcessingTime(quote.method.avgProcessingMinutes)}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label htmlFor="deposit-tx">
                  {quote.method.methodType === 'binance_pay'
                    ? 'Binance Pay order ID / reference'
                    : 'Transaction ID (TXID)'}
                </Label>
                <span className="text-[10px] text-sv-on-surface-variant">
                  Required · 8–128 characters
                </span>
              </div>
              <Input
                id="deposit-tx"
                value={txReference}
                onChange={(event) => {
                  setTxReference(event.target.value);
                  setTxSubmitError(null);
                }}
                onBlur={() => setTxTouched(true)}
                placeholder={
                  quote.method.methodType === 'binance_pay'
                    ? 'Paste the Binance Pay order ID'
                    : 'Paste the blockchain transaction hash'
                }
                spellCheck={false}
                aria-invalid={Boolean(txError)}
                aria-describedby="deposit-tx-help"
                className="font-mono text-xs"
              />
              <p
                id="deposit-tx-help"
                role={txError ? 'alert' : undefined}
                className={cn(
                  'text-[11px]',
                  txError ? 'font-medium text-sv-error' : 'text-sv-on-surface-variant',
                )}
              >
                {txError ?? 'This reference is checked against existing deposits on the server.'}
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="deposit-proof">
                Payment proof{' '}
                <span className="font-normal text-sv-on-surface-variant">
                  ({quote.method.proofRequired ? 'required' : 'optional'})
                </span>
              </Label>

              {proof ? (
                <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-low p-3">
                  <div className="flex items-start gap-3">
                    {proof.previewUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={proof.previewUrl}
                        alt={`Local preview of ${proof.file.name}`}
                        className="h-14 w-14 shrink-0 rounded-lg border border-sv-outline-variant object-cover"
                      />
                    ) : (
                      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-sv-outline-variant bg-sv-surface-container text-sv-on-surface-variant">
                        <FileText className="h-6 w-6" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-sv-on-surface">
                        {proof.file.name}
                      </p>
                      <p className="mt-0.5 text-[11px] text-sv-on-surface-variant">
                        {(proof.file.size / 1024).toFixed(1)} KB
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={removeProof}
                      aria-label={`Remove ${proof.file.name}`}
                      className="shrink-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ) : (
                <label
                  htmlFor="deposit-proof"
                  className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-sv-outline-variant bg-sv-surface-lowest p-5 text-center transition-colors hover:border-sv-primary/60"
                >
                  <UploadCloud className="mb-1.5 h-6 w-6 text-sv-on-surface-variant" />
                  <span className="text-xs font-medium text-sv-on-surface">
                    PNG, JPG, WebP or PDF · up to 10 MB
                  </span>
                  <span className="mt-0.5 text-[11px] text-sv-on-surface-variant">
                    Stored privately and never shared publicly.
                  </span>
                  <input
                    ref={proofInputRef}
                    id="deposit-proof"
                    type="file"
                    accept="image/png,image/jpeg,image/webp,application/pdf"
                    className="sr-only"
                    onChange={(event) => handleProofFile(event.target.files?.[0])}
                  />
                </label>
              )}
              {fileError && (
                <p role="alert" className="text-xs font-medium text-sv-error">
                  {fileError}
                </p>
              )}
            </div>

            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-sv-error/40 bg-sv-error/5 p-3 text-xs"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-sv-error" />
                <span className="text-sv-on-surface-variant">{submitError}</span>
              </div>
            )}

            <div className="flex flex-col-reverse gap-2 border-t border-sv-hairline pt-5 sm:flex-row sm:items-center sm:justify-between">
              <Button
                type="button"
                variant="destructive"
                onClick={() => {
                  setCancelError(null);
                  setCancelOpen(true);
                }}
                disabled={submitting}
              >
                <XCircle className="h-4 w-4" />
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => void handleSubmit()}
                disabled={submitting || quoteExpired || cancelling}
                className="sm:min-w-56"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Submitting…
                  </>
                ) : (
                  <>
                    I have sent the payment
                    <Check className="h-4 w-4" />
                  </>
                )}
              </Button>
            </div>
          </div>
        )}

        {/* ------------------------------ step 3 ------------------------------ */}
        {step === 3 && submitted && (
          <div key="step-3" className={cn('space-y-6', stepTransition)}>
            {(() => {
              const status = requestDetail?.status ?? submitted.status;
              const meta = depositStatusMeta(status);
              const methodSnapshot = requestDetail?.methodSnapshot ?? quote?.method ?? null;
              const methodLabel = methodSnapshot
                ? depositMethodLabel(methodSnapshot)
                : requestDetail
                  ? `${requestDetail.asset} · ${requestDetail.network}`
                  : 'Deposit';
              const reference = requestDetail?.reference || submitted.reference;
              const amountUsd = requestDetail?.expectedUsd ?? quote?.usd ?? 0;
              const feeUsd = requestDetail?.feeUsd ?? quote?.feeUsd ?? 0;
              const totalUsd = requestDetail?.totalUsd ?? quote?.totalUsd ?? null;
              const usdtAmount = requestDetail?.usdtAmount ?? quote?.usdtAmount ?? null;
              const approvedUsd = requestDetail?.approvedUsd ?? null;
              const creditedUsd =
                approvedUsd ?? (status === 'approved' ? amountUsd : null);

              return (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="sv-eyebrow">Step 3</p>
                      <h2 className="mt-1 font-display text-xl font-semibold text-sv-on-surface sm:text-2xl">
                        Deposit status
                      </h2>
                      <p className="mt-1 max-w-xl text-sm text-sv-on-surface-variant">
                        Your deposit stays open until processing finishes. There is no further
                        expiry after submission.
                      </p>
                    </div>
                    <StatusBadge status={status} />
                  </div>

                  <div
                    className={cn(
                      'flex items-start gap-3 rounded-xl border p-4',
                      meta.tone === 'success'
                        ? 'border-sv-secondary/40 bg-sv-secondary/5'
                        : meta.tone === 'danger'
                          ? 'border-sv-error/40 bg-sv-error/5'
                          : 'border-sv-tertiary/40 bg-sv-tertiary/5',
                    )}
                  >
                    {meta.tone === 'success' ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-sv-secondary" />
                    ) : meta.tone === 'danger' ? (
                      <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-sv-error" />
                    ) : (
                      <Clock className="mt-0.5 h-5 w-5 shrink-0 text-sv-tertiary" />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-sv-on-surface">{meta.label}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-sv-on-surface-variant">
                        {meta.description}
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-low p-4">
                      <div className="flex items-center justify-between gap-2 border-b border-sv-hairline pb-2.5">
                        <h3 className="text-sm font-semibold text-sv-on-surface">Progress</h3>
                        <span className="text-[10px] font-bold uppercase tracking-wide text-sv-on-surface-variant">
                          Processing
                        </span>
                      </div>
                      <DepositTimeline status={status} approvedUsd={creditedUsd} />
                    </div>

                    <div className="space-y-3 rounded-xl border border-sv-outline-variant bg-sv-surface-low p-4">
                      <div className="flex items-center justify-between gap-2 border-b border-sv-hairline pb-2.5">
                        <h3 className="text-sm font-semibold text-sv-on-surface">Receipt</h3>
                        <span className="font-mono text-[11px] font-semibold text-sv-primary">
                          {reference}
                        </span>
                      </div>

                      <ReceiptRow label="Payment method" value={methodLabel} />
                      <ReceiptRow label="Deposit amount" value={formatUsd(amountUsd)} />
                      {feeUsd > 0 && <ReceiptRow label="Fee" value={formatUsd(feeUsd)} />}
                      {totalUsd !== null && (
                        <ReceiptRow label="Total paid" value={formatUsd(totalUsd)} />
                      )}
                      {usdtAmount !== null && (
                        <ReceiptRow
                          label={`${methodSnapshot?.asset ?? 'Coin'} amount`}
                          value={`${formatUsdt(usdtAmount)} ${methodSnapshot?.asset ?? ''}`}
                          accent
                        />
                      )}
                      <ReceiptRow
                        label="Submitted"
                        value={formatDepositDateTime(submitted.submittedAt)}
                      />
                      <div className="border-t border-sv-hairline pt-2.5">
                        <p className="text-[11px] text-sv-on-surface-variant">
                          Transaction reference
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <code className="min-w-0 break-all rounded-md border border-sv-outline-variant bg-sv-surface-lowest px-2 py-1 font-mono text-[11px] text-sv-on-surface">
                            {requestDetail?.txHash ?? 'Loading…'}
                          </code>
                          {requestDetail?.txHash && (
                            <CopyButton
                              copyKey="receipt-tx"
                              value={requestDetail.txHash}
                              label="Copy"
                              copyState={copyState}
                              onCopy={handleCopy}
                            />
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {requestDetail?.ownerReviewNote && status !== 'pending_review' && (
                    <div
                      className={cn(
                        'rounded-xl border p-4',
                        status === 'rejected'
                          ? 'border-sv-error/40 bg-sv-error/5'
                          : 'border-sv-tertiary/40 bg-sv-tertiary/5',
                      )}
                    >
                      <p
                        className={cn(
                          'flex items-center gap-2 text-xs font-bold uppercase tracking-wide',
                          status === 'rejected' ? 'text-sv-error' : 'text-sv-tertiary',
                        )}
                      >
                        {status === 'rejected' ? (
                          <XCircle className="h-4 w-4" />
                        ) : (
                          <AlertTriangle className="h-4 w-4" />
                        )}
                        Deposit note
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-sv-on-surface-variant">
                        {requestDetail.ownerReviewNote}
                      </p>
                    </div>
                  )}

                  {requestDetail?.proofStoragePath && (
                    <p className="flex items-center gap-1.5 text-[11px] text-sv-on-surface-variant">
                      <FileText className="h-3.5 w-3.5" />
                      Payment proof attached and stored privately.
                    </p>
                  )}

                  {(status === 'pending_review' || status === 'flagged') && (
                    <p className="flex items-center gap-1.5 text-[11px] text-sv-on-surface-variant">
                      <RefreshCw
                        className={cn('h-3.5 w-3.5', requestQuery.isFetching && 'animate-spin')}
                      />
                      Status refreshes automatically every 15 seconds while processing.
                    </p>
                  )}

                  <div className="flex flex-col gap-2 border-t border-sv-hairline pt-5 sm:flex-row sm:flex-wrap">
                    <Button asChild>
                      <Link href="/dashboard">
                        <LayoutDashboard className="h-4 w-4" />
                        Back to Dashboard
                      </Link>
                    </Button>
                    <Button asChild variant="outline">
                      <Link href="/dashboard/support">
                        <LifeBuoy className="h-4 w-4" />
                        Contact Support
                      </Link>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => void requestQuery.refetch()}
                      disabled={requestQuery.isFetching}
                    >
                      <RefreshCw
                        className={cn('h-4 w-4', requestQuery.isFetching && 'animate-spin')}
                      />
                      Refresh status
                    </Button>
                  </div>

                  {requestQuery.isError && (
                    <div className="flex items-start gap-2 rounded-xl border border-sv-tertiary/40 bg-sv-tertiary/10 p-3 text-xs text-sv-on-surface-variant">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-sv-tertiary" />
                      Could not refresh the latest status. Your submitted request is safe - try
                      Refresh status again.
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        )}
      </div>

      <Dialog
        open={cancelOpen}
        onOpenChange={(open) => {
          if (!open && !cancelling) {
            setCancelOpen(false);
            setCancelError(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel this deposit?</DialogTitle>
            <DialogDescription>
              Are you sure you want to cancel this deposit? Your current payment quote will be
              cancelled and cannot be used again.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 rounded-xl border border-sv-tertiary/40 bg-sv-tertiary/10 p-3 text-[11px] leading-relaxed text-sv-on-surface-variant">
            <p className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sv-tertiary" />
              Cancelling the quote does not reverse an external blockchain payment. If you already
              sent funds, contact support instead.
            </p>
            {quote && (
              <p className="border-t border-sv-hairline pt-2 text-sv-on-surface">
                {formatUsdt(quote.usdtAmount)} {quote.method.asset} · {formatUsd(quote.usd)}
              </p>
            )}
          </div>

          {cancelError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-sv-error/40 bg-sv-error/5 p-3 text-xs"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-sv-error" />
              <span className="text-sv-on-surface-variant">{cancelError}</span>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setCancelOpen(false);
                setCancelError(null);
              }}
              disabled={cancelling}
            >
              Keep Deposit
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => void handleConfirmCancel()}
              disabled={cancelling}
            >
              {cancelling ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Cancelling…
                </>
              ) : (
                'Yes, Cancel Deposit'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
