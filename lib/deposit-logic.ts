import type {
  DepositFeeType,
  DepositStatus,
} from '@/services/wallet-service';

export interface DepositFeeConfig {
  feeType: DepositFeeType;
  feeFixedUsd: number;
  feePercent: number;
  feeMinUsd: number;
  feeMaxUsd: number | null;
}

/**
 * Mirrors the SQL fee calculation in create_deposit_quote. The server quote is
 * authoritative; this is only for the live preview before a quote is created.
 */
export function computeDepositFeeUsd(method: DepositFeeConfig, usd: number): number {
  const usdCents = Math.round(usd * 100);
  if (!Number.isFinite(usdCents) || usdCents <= 0) return 0;

  let feeCents = 0;
  if (method.feeType === 'fixed') {
    feeCents = Math.round(method.feeFixedUsd * 100);
  } else if (method.feeType === 'percent') {
    feeCents = Math.round((usdCents * method.feePercent) / 100);
    const minCents = Math.round(method.feeMinUsd * 100);
    const maxCents =
      method.feeMaxUsd === null ? null : Math.round(method.feeMaxUsd * 100);
    if (minCents > 0) feeCents = Math.max(feeCents, minCents);
    if (maxCents !== null && maxCents > 0) feeCents = Math.min(feeCents, maxCents);
  }
  return feeCents / 100;
}

export function formatCountdown(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  const pad = (value: number) => String(value).padStart(2, '0');
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(rest)}` : `${pad(minutes)}:${pad(rest)}`;
}

/** Up to 6 decimals (the database precision), without trailing zeros. */
export function formatUsdt(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return value.toFixed(6).replace(/0+$/, '').replace(/\.$/, '') || '0';
}

export function validateTransactionReference(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return 'Enter the transaction ID or payment reference.';
  if (trimmed.length < 8) return 'Use at least 8 characters.';
  if (trimmed.length > 128) return 'Use at most 128 characters.';
  if (!/^[A-Za-z0-9_-]+$/.test(trimmed)) {
    return 'Use letters, numbers, underscores or hyphens only.';
  }
  return null;
}

export type DepositStatusTone = 'pending' | 'success' | 'danger' | 'warning';

export interface DepositStatusMeta {
  label: string;
  description: string;
  tone: DepositStatusTone;
}

export function depositStatusMeta(status: DepositStatus): DepositStatusMeta {
  switch (status) {
    case 'approved':
      return {
        label: 'Completed',
        description: 'Your deposit was completed and the amount was credited to your USD wallet.',
        tone: 'success',
      };
    case 'rejected':
      return {
        label: 'Rejected',
        description: 'This deposit was rejected. No funds were credited.',
        tone: 'danger',
      };
    case 'flagged':
      return {
        label: 'Processing',
        description: 'We are taking a closer look at your payment. No action is needed right now.',
        tone: 'warning',
      };
    case 'cancelled':
      return {
        label: 'Cancelled',
        description:
          'This deposit quote was cancelled and can no longer be paid or submitted. No funds were credited.',
        tone: 'danger',
      };
    default:
      return {
        label: 'Processing',
        description: 'Your payment was received and is being processed.',
        tone: 'pending',
      };
  }
}

export function formatCoinRate(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return value.toLocaleString('en-US', { maximumFractionDigits: 8 });
}

export function depositMethodLabel(method: {
  methodType: 'crypto' | 'binance_pay';
  asset: string;
  network: string;
  networkDisplayName?: string;
}): string {
  if (method.methodType === 'binance_pay') return 'Binance Pay';
  return `${method.asset} · ${method.network}`;
}

export function formatProcessingTime(minutes: number | null): string | null {
  if (!minutes || minutes <= 0) return null;
  if (minutes < 60) return `~${minutes} min`;
  const hours = Math.round((minutes / 60) * 10) / 10;
  return `~${hours} hr`;
}

export function formatDepositDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
}

export function truncateReference(value: string, head = 12, tail = 8): string {
  if (value.length <= head + tail + 1) return value;
  return `${value.slice(0, head)}…${value.slice(-tail)}`;
}
