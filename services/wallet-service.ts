import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import {
  buildFinalizedTransactionHistory,
  type FinalizedHistoryEntry,
} from '@/lib/transaction-history';

/**
 * Buyer wallet & deposit data-access layer backed by Supabase.
 * RLS scopes every query to the signed-in buyer.
 */

export interface WalletSummary {
  balanceUsd: number;
}

export interface WalletLedgerEntry {
  id: string;
  publicReference: string;
  type:
    | 'crypto_deposit'
    | 'order_purchase'
    | 'order_refund'
    | 'dispute_refund'
    | 'owner_adjustment';
  amountUsd: number;
  balanceAfterUsd: number;
  reference: string;
  note: string;
  orderId: string | null;
  createdAt: string;
}

export type { FinalizedHistoryEntry };

export type DepositStatus =
  | 'pending_review'
  | 'approved'
  | 'rejected'
  | 'flagged'
  | 'cancelled';

export interface DepositRequest {
  id: string;
  /** Provider reference for a request, cancellation reference for a cancelled quote. */
  reference: string | null;
  cryptoAsset: string;
  network: string;
  txHash: string;
  destinationAddress: string;
  expectedUsd: number;
  coinAmount: number | null;
  approvedUsd: number | null;
  status: DepositStatus;
  /** Submission time, or the cancellation time for a cancelled quote. */
  submittedAt: string;
  cancelledAt: string | null;
  ownerReviewNote: string | null;
  proofStoragePath: string | null;
}

export interface DepositSubmitInput {
  cryptoAsset: string;
  network: string;
  txHash: string;
  destinationAddress: string;
  expectedUsd: number;
  rateUsdtUsd: number | null;
  rateSource: string | null;
  rateSnapshotAt: string | null;
  expectedUsdtAmount: number | null;
  proofFile?: File | null;
}

const PROOF_BUCKET = 'deposit-proofs';
const QR_BUCKET = 'deposit-qr';
const LOGO_BUCKET = 'deposit-logos';
const MAX_PROOF_BYTES = 10 * 1024 * 1024;
const ALLOWED_PROOF_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'];

export async function getWalletSummary(): Promise<WalletSummary | null> {
  const supabase = createSupabaseBrowserClient();
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) return null;

  const { data, error } = await supabase
    .from('wallets')
    .select('balance_usd_cents')
    .eq('user_id', userId)
    .maybeSingle();

  if (error || !data) return null;
  return { balanceUsd: Number(data.balance_usd_cents) / 100 };
}

export async function listWalletTransactions(limit = 100): Promise<WalletLedgerEntry[]> {
  const supabase = createSupabaseBrowserClient();
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) return [];

  const { data, error } = await supabase
    .from('wallet_transactions')
    .select(
      'id, public_reference, type, amount_usd_cents, balance_after_usd_cents, reference, note, order_id, created_at',
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error || !data) return [];

  return data.map((row) => ({
    id: row.id as string,
    publicReference: (row.public_reference as string) ?? '',
    type: row.type as WalletLedgerEntry['type'],
    amountUsd: Number(row.amount_usd_cents) / 100,
    balanceAfterUsd: Number(row.balance_after_usd_cents) / 100,
    reference: row.reference as string,
    note: (row.note as string) ?? '',
    orderId: (row.order_id as string | null) ?? null,
    createdAt: row.created_at as string,
  }));
}

/**
 * One visible entry per purchase: internal debit and refund credits are grouped
 * by checkout. Pending purchases stay in Order History only.
 */
export async function listFinalizedTransactionHistory(): Promise<FinalizedHistoryEntry[]> {
  const supabase = createSupabaseBrowserClient();
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) return [];

  const [{ data: txRows }, { data: orderRows }, { data: cancelRows }] = await Promise.all([
    supabase
      .from('wallet_transactions')
      .select(
        'id, public_reference, type, amount_usd_cents, note, order_id, created_at',
      )
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(250),
    supabase
      .from('orders')
      .select(
        'id, reference, fulfillment_status, order_items(product_title_snapshot, quantity, refunded_quantity)',
      )
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('deposit_cancellations')
      .select('id, public_reference, usd_cents, asset, network, method_snapshot, cancelled_at')
      .eq('user_id', userId)
      .order('cancelled_at', { ascending: false })
      .limit(100),
  ]);

  const orders = (orderRows ?? []).map((row) => {
    const items = Array.isArray(row.order_items) ? row.order_items : [];
    return {
      id: row.id as string,
      publicOrderReference: row.reference as string,
      fulfillmentStatus: row.fulfillment_status as string,
      items: items.map((item) => ({
        productTitle: (item as { product_title_snapshot?: string }).product_title_snapshot ?? 'Product',
        quantity: Number((item as { quantity?: number }).quantity ?? 0),
        refundedQuantity: Number((item as { refunded_quantity?: number }).refunded_quantity ?? 0),
      })),
    };
  });

  return buildFinalizedTransactionHistory({
    walletTransactions: (txRows ?? []).map((row) => ({
      id: row.id as string,
      publicReference: (row.public_reference as string) ?? '',
      type: row.type as string,
      amountUsd: Number(row.amount_usd_cents) / 100,
      note: (row.note as string) ?? '',
      orderId: (row.order_id as string | null) ?? null,
      createdAt: row.created_at as string,
    })),
    orders,
    depositCancellations: (cancelRows ?? []).map((row) => {
      const snapshot = asRecord(row.method_snapshot);
      return {
        id: row.id as string,
        publicReference: (row.public_reference as string) ?? '',
        usd: Number(row.usd_cents) / 100,
        asset: (row.asset as string) ?? 'USDT',
        network: (row.network as string) ?? '',
        methodType: parseMethodType(snapshot?.methodType),
        cancelledAt: row.cancelled_at as string,
      };
    }),
  });
}

export async function listDepositRequests(limit = 50): Promise<DepositRequest[]> {
  const supabase = createSupabaseBrowserClient();
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) return [];

  const [{ data: requestRows, error: requestError }, { data: cancelRows }] = await Promise.all([
    supabase
      .from('crypto_deposit_requests')
      .select(
        'id, public_deposit_reference, crypto_asset, network, tx_hash, destination_address, expected_usd_cents, approved_usd_cents, expected_usdt_amount, status, submitted_at, owner_review_note, proof_storage_path',
      )
      .eq('user_id', userId)
      .order('submitted_at', { ascending: false })
      .limit(limit),
    supabase
      .from('deposit_cancellations')
      .select('id, public_reference, usd_cents, coin_amount, asset, network, cancelled_at')
      .eq('user_id', userId)
      .order('cancelled_at', { ascending: false })
      .limit(limit),
  ]);

  if (requestError) return [];

  const requests: DepositRequest[] = (requestRows ?? []).map((row) => ({
    id: row.id as string,
    reference: (row.public_deposit_reference as string | null) ?? null,
    cryptoAsset: row.crypto_asset as string,
    network: row.network as string,
    txHash: row.tx_hash as string,
    destinationAddress: row.destination_address as string,
    expectedUsd: Number(row.expected_usd_cents) / 100,
    coinAmount:
      row.expected_usdt_amount === null || row.expected_usdt_amount === undefined
        ? null
        : Number(row.expected_usdt_amount),
    approvedUsd:
      row.approved_usd_cents === null || row.approved_usd_cents === undefined
        ? null
        : Number(row.approved_usd_cents) / 100,
    status: row.status as DepositStatus,
    submittedAt: row.submitted_at as string,
    cancelledAt: null,
    ownerReviewNote: (row.owner_review_note as string | null) ?? null,
    proofStoragePath: (row.proof_storage_path as string | null) ?? null,
  }));

  // Cancelled quotes never reach crypto_deposit_requests: they are recorded in
  // deposit_cancellations. Merge them so both live in one history list.
  const cancellations: DepositRequest[] = (cancelRows ?? []).map((row) => ({
    id: row.id as string,
    reference: (row.public_reference as string | null) ?? null,
    cryptoAsset: row.asset as string,
    network: row.network as string,
    txHash: '',
    destinationAddress: '',
    expectedUsd: Number(row.usd_cents) / 100,
    coinAmount: row.coin_amount === null ? null : Number(row.coin_amount),
    approvedUsd: null,
    status: 'cancelled',
    submittedAt: row.cancelled_at as string,
    cancelledAt: row.cancelled_at as string,
    ownerReviewNote: null,
    proofStoragePath: null,
  }));

  return [...requests, ...cancellations]
    .sort((a, b) => Date.parse(b.submittedAt) - Date.parse(a.submittedAt))
    .slice(0, limit);
}

export async function getEffectiveUsdtRate(): Promise<{
  rate: number | null;
  source: string | null;
  asOf: string | null;
  isStale: boolean;
}> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.rpc('get_effective_usdt_usd_rate');
  if (error || !data) return { rate: null, source: null, asOf: null, isStale: true };

  const row = (Array.isArray(data) ? data[0] : data) as
    | { effective_rate: number | string | null; rate_source: string | null; as_of: string | null; is_stale: boolean }
    | undefined;

  return {
    rate: row?.effective_rate === null || row?.effective_rate === undefined ? null : Number(row.effective_rate),
    source: row?.rate_source ?? null,
    asOf: row?.as_of ?? null,
    isStale: Boolean(row?.is_stale),
  };
}

export async function getPublicDepositSettings(): Promise<{
  acceptedCryptoAssets: string;
  minCryptoDepositUsd: number;
  maxCryptoDepositUsd: number;
} | null> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.rpc('get_public_storefront_settings');
  if (error || !data) return null;
  const row = (Array.isArray(data) ? data[0] : data) as
    | {
        accepted_crypto_assets: string;
        min_crypto_deposit_usd: number;
        max_crypto_deposit_usd: number;
      }
    | undefined;
  if (!row) return null;
  return {
    acceptedCryptoAssets: row.accepted_crypto_assets,
    minCryptoDepositUsd: Number(row.min_crypto_deposit_usd),
    maxCryptoDepositUsd: Number(row.max_crypto_deposit_usd),
  };
}

export async function submitDepositRequest(input: DepositSubmitInput): Promise<
  { ok: true; id: string } | { ok: false; message: string }
> {
  const supabase = createSupabaseBrowserClient();
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) return { ok: false, message: 'Please sign in again to submit a deposit.' };

  const txHash = input.txHash.trim();
  if (txHash.length < 8) {
    return { ok: false, message: 'Enter the full transaction hash from your transfer.' };
  }

  let proofPath: string | null = null;
  const file = input.proofFile;
  if (file) {
    if (file.size > MAX_PROOF_BYTES) {
      return { ok: false, message: 'Payment proof must be 10 MB or smaller.' };
    }
    if (!ALLOWED_PROOF_TYPES.includes(file.type)) {
      return { ok: false, message: 'Payment proof must be a PNG, JPG, WebP, or PDF file.' };
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80);
    const path = `${userId}/${Date.now()}-${safeName}`;
    const { error: uploadError } = await supabase.storage
      .from(PROOF_BUCKET)
      .upload(path, file, { upsert: false, contentType: file.type || undefined });

    if (uploadError) {
      return { ok: false, message: 'Could not upload payment proof. Please try again.' };
    }
    proofPath = path;
  }

  const { data, error } = await supabase
    .from('crypto_deposit_requests')
    .insert({
      user_id: userId,
      crypto_asset: input.cryptoAsset,
      network: input.network,
      tx_hash: txHash,
      destination_address: input.destinationAddress.trim(),
      expected_usd_cents: Math.round(input.expectedUsd * 100),
      status: 'pending_review',
      rate_usdt_usd_snapshot: input.rateUsdtUsd,
      rate_source_snapshot: input.rateSource,
      rate_snapshot_at: input.rateSnapshotAt,
      expected_usdt_amount: input.expectedUsdtAmount,
      proof_storage_path: proofPath,
    })
    .select('id')
    .single();

  if (error) {
    if (proofPath) {
      await supabase.storage.from(PROOF_BUCKET).remove([proofPath]);
    }
    if (error.code === '23505') {
      return {
        ok: false,
        message: 'This transaction hash has already been submitted for this network.',
      };
    }
    if (error.code === '42501') {
      return {
        ok: false,
        message:
          'New deposit requests are blocked while your account is restricted or suspended. Contact support.',
      };
    }
    return { ok: false, message: error.message };
  }

  return { ok: true, id: data.id as string };
}

export async function createDepositProofSignedUrl(
  path: string,
  expiresInSeconds = 300,
): Promise<string | null> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.storage
    .from(PROOF_BUCKET)
    .createSignedUrl(path, expiresInSeconds);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}

/** Short-lived URL for an Owner-uploaded QR image stored in the private bucket. */
export async function createDepositQrSignedUrl(
  path: string,
  expiresInSeconds = 3600,
): Promise<string | null> {
  if (!path.trim()) return null;
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.storage
    .from(QR_BUCKET)
    .createSignedUrl(path, expiresInSeconds);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}

/** Short-lived URL for an Owner-uploaded token logo stored in the private bucket. */
export async function createDepositLogoSignedUrl(
  path: string,
  expiresInSeconds = 3600,
): Promise<string | null> {
  if (!path.trim()) return null;
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.storage
    .from(LOGO_BUCKET)
    .createSignedUrl(path, expiresInSeconds);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}

/* ------------------------------------------------------------------------- */
/* Deposit wizard: public config, secure quotes and submission               */
/* ------------------------------------------------------------------------- */

export type DepositMethodType = 'crypto' | 'binance_pay';
export type DepositFeeType = 'none' | 'fixed' | 'percent';

export interface PublicDepositMethod {
  id: string;
  methodType: DepositMethodType;
  asset: string;
  network: string;
  networkDisplayName: string;
  logoImagePath: string | null;
  minUsd: number;
  maxUsd: number;
  avgProcessingMinutes: number | null;
  feeType: DepositFeeType;
  feeFixedUsd: number;
  feePercent: number;
  feeMinUsd: number;
  feeMaxUsd: number | null;
  proofRequired: boolean;
  instructions: string;
  sortOrder: number;
  rateSource: 'manual' | 'live';
  manualRateUsd: number;
  activeRateUsd: number | null;
  rateAsOf: string | null;
  rateStale: boolean;
  binanceSymbol: string | null;
  liveRateEnabled: boolean;
}

export interface PublicDepositConfig {
  rate: number;
  quoteDurationSeconds: number;
  minUsd: number;
  maxUsd: number;
  methods: PublicDepositMethod[];
}

export interface DepositMethodSnapshot {
  methodId: string;
  methodType: DepositMethodType;
  asset: string;
  network: string;
  networkDisplayName: string;
  walletAddress: string | null;
  payIdentifier: string | null;
  payEmail: string | null;
  memo: string | null;
  instructions: string;
  avgProcessingMinutes: number | null;
  qrPayload: string | null;
  qrMode: 'auto' | 'custom';
  qrImagePath: string | null;
  logoImagePath: string | null;
  feeType: DepositFeeType;
  proofRequired: boolean;
}

export interface DepositQuote {
  quoteId: string;
  createdAt: string;
  expiresAt: string;
  rate: number;
  rateSource: string | null;
  rateAsOf: string | null;
  usd: number;
  feeUsd: number;
  totalUsd: number;
  usdtAmount: number;
  method: DepositMethodSnapshot;
}

export interface DepositPaymentResult {
  requestId: string;
  reference: string;
  status: DepositStatus;
  submittedAt: string;
  idempotent: boolean;
}

export interface DepositRequestDetail {
  id: string;
  reference: string;
  status: DepositStatus;
  asset: string;
  network: string;
  txHash: string;
  destinationAddress: string;
  expectedUsd: number;
  approvedUsd: number | null;
  feeUsd: number;
  totalUsd: number | null;
  usdtAmount: number | null;
  rateUsdtUsd: number | null;
  submittedAt: string;
  reviewedAt: string | null;
  ownerReviewNote: string | null;
  proofStoragePath: string | null;
  quoteExpiresAt: string | null;
  methodSnapshot: DepositMethodSnapshot | null;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null;
}

function asNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function centsToUsd(value: unknown): number {
  const cents = asNumber(value);
  return cents === null ? 0 : cents / 100;
}

function parseFeeType(value: unknown): DepositFeeType {
  return value === 'fixed' || value === 'percent' ? value : 'none';
}

function parseMethodType(value: unknown): DepositMethodType {
  return value === 'binance_pay' ? 'binance_pay' : 'crypto';
}

function parsePublicMethod(value: unknown): PublicDepositMethod | null {
  const raw = asRecord(value);
  const id = asString(raw?.id);
  if (!raw || !id) return null;
  return {
    id,
    methodType: parseMethodType(raw.methodType),
    asset: asString(raw.asset) ?? 'USDT',
    network: asString(raw.network) ?? '',
    networkDisplayName: asString(raw.networkDisplayName) ?? '',
    logoImagePath: asString(raw.logoImagePath),
    minUsd: centsToUsd(raw.minUsdCents),
    maxUsd: centsToUsd(raw.maxUsdCents),
    avgProcessingMinutes: asNumber(raw.avgProcessingMinutes),
    feeType: parseFeeType(raw.feeType),
    feeFixedUsd: centsToUsd(raw.feeFixedUsdCents),
    feePercent: asNumber(raw.feePercent) ?? 0,
    feeMinUsd: centsToUsd(raw.feeMinUsdCents),
    feeMaxUsd: raw.feeMaxUsdCents === null ? null : centsToUsd(raw.feeMaxUsdCents),
    proofRequired: raw.proofRequired === true,
    instructions: asString(raw.instructions) ?? '',
    sortOrder: asNumber(raw.sortOrder) ?? 0,
    rateSource: raw.rateSource === 'live' ? 'live' : 'manual',
    manualRateUsd: asNumber(raw.manualRateUsd) ?? 1,
    activeRateUsd: asNumber(raw.activeRateUsd),
    rateAsOf: asString(raw.rateAsOf),
    rateStale: raw.rateStale === true,
    binanceSymbol: asString(raw.binanceSymbol),
    liveRateEnabled: raw.liveRateEnabled === true,
  };
}

function parseMethodSnapshot(value: unknown): DepositMethodSnapshot | null {
  const raw = asRecord(value);
  const methodId = asString(raw?.methodId);
  if (!raw || !methodId) return null;
  return {
    methodId,
    methodType: parseMethodType(raw.methodType),
    asset: asString(raw.asset) ?? 'USDT',
    network: asString(raw.network) ?? '',
    networkDisplayName: asString(raw.networkDisplayName) ?? '',
    walletAddress: asString(raw.walletAddress),
    payIdentifier: asString(raw.payIdentifier),
    payEmail: asString(raw.payEmail),
    memo: asString(raw.memo),
    instructions: asString(raw.instructions) ?? '',
    avgProcessingMinutes: asNumber(raw.avgProcessingMinutes),
    qrPayload: asString(raw.qrPayload),
    qrMode: raw.qrMode === 'custom' ? 'custom' : 'auto',
    qrImagePath: asString(raw.qrImagePath),
    logoImagePath: asString(raw.logoImagePath),
    feeType: parseFeeType(raw.feeType),
    proofRequired: raw.proofRequired === true,
  };
}

/** Public methods + rate + quote duration. Contains no addresses or IDs. */
export async function getPublicDepositConfig(): Promise<PublicDepositConfig | null> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.rpc('get_public_deposit_config');
  if (error || !data) return null;

  const raw = asRecord(data);
  if (!raw) return null;

  const methods = Array.isArray(raw.methods)
    ? raw.methods
        .map(parsePublicMethod)
        .filter((method): method is PublicDepositMethod => method !== null)
    : [];

  return {
    rate: asNumber(raw.rate) ?? 1,
    quoteDurationSeconds: asNumber(raw.quoteDurationSeconds) ?? 600,
    minUsd: centsToUsd(raw.minUsdCents),
    maxUsd: centsToUsd(raw.maxUsdCents),
    methods: methods.sort((a, b) => a.sortOrder - b.sortOrder),
  };
}

function friendlyDepositError(message: string): string {
  const normalized = message.toLowerCase();
  if (normalized.includes('expired')) {
    return 'This deposit quote expired. Start a new deposit.';
  }
  if (
    normalized.includes('already been submitted') ||
    normalized.includes('duplicate') ||
    normalized.includes('23505')
  ) {
    return 'This transaction reference has already been submitted.';
  }
  if (normalized.includes('restricted or suspended')) {
    return 'Deposits are blocked while your account is restricted or suspended. Contact support.';
  }
  if (normalized.includes('proof')) {
    return 'Attach a valid payment proof and try again.';
  }
  if (normalized.includes('no longer available')) {
    return 'This payment method is no longer available. Choose another method.';
  }
  if (normalized.includes('already been used')) {
    return 'This quote was already used. Start a new deposit.';
  }
  return message;
}

export async function createDepositQuote(
  paymentMethodId: string,
  usd: number,
): Promise<{ ok: true; quote: DepositQuote } | { ok: false; message: string }> {
  const supabase = createSupabaseBrowserClient();
  const usdCents = Math.round(usd * 100);
  if (!Number.isFinite(usdCents) || usdCents <= 0) {
    return { ok: false, message: 'Enter a deposit amount greater than zero.' };
  }

  const { data, error } = await supabase.rpc('create_deposit_quote', {
    p_payment_method_id: paymentMethodId,
    p_usd_cents: usdCents,
  });

  if (error) return { ok: false, message: friendlyDepositError(error.message) };

  const raw = asRecord(data);
  const method = parseMethodSnapshot(raw?.method);
  const quoteId = asString(raw?.quoteId);
  const createdAt = asString(raw?.createdAt);
  const expiresAt = asString(raw?.expiresAt);

  if (!raw || !method || !quoteId || !createdAt || !expiresAt) {
    return { ok: false, message: 'Could not read the deposit quote. Please try again.' };
  }

  return {
    ok: true,
    quote: {
      quoteId,
      createdAt,
      expiresAt,
      rate: asNumber(raw.rate) ?? 1,
      rateSource: asString(raw.rateSource),
      rateAsOf: asString(raw.rateAsOf),
      usd: centsToUsd(raw.usdCents),
      feeUsd: centsToUsd(raw.feeUsdCents),
      totalUsd: centsToUsd(raw.totalUsdCents),
      usdtAmount: asNumber(raw.usdtAmount) ?? 0,
      method,
    },
  };
}

export interface DepositPaymentInput {
  quoteId: string;
  txReference: string;
  proofFile?: File | null;
}

export async function submitDepositPayment(
  input: DepositPaymentInput,
): Promise<{ ok: true; payment: DepositPaymentResult } | { ok: false; message: string }> {
  const supabase = createSupabaseBrowserClient();
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) return { ok: false, message: 'Please sign in again to submit a deposit.' };

  const txReference = input.txReference.trim();
  if (!/^[A-Za-z0-9_-]{8,128}$/.test(txReference)) {
    return {
      ok: false,
      message:
        'Enter a valid transaction ID or reference (8-128 letters, numbers, underscores or hyphens).',
    };
  }

  let proofPath: string | null = null;
  const file = input.proofFile;
  if (file) {
    if (file.size > MAX_PROOF_BYTES) {
      return { ok: false, message: 'Payment proof must be 10 MB or smaller.' };
    }
    if (!ALLOWED_PROOF_TYPES.includes(file.type)) {
      return { ok: false, message: 'Payment proof must be a PNG, JPG, WebP, or PDF file.' };
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80);
    const path = `${userId}/${Date.now()}-${safeName}`;
    const { error: uploadError } = await supabase.storage
      .from(PROOF_BUCKET)
      .upload(path, file, { upsert: false, contentType: file.type || undefined });

    if (uploadError) {
      return { ok: false, message: 'Could not upload payment proof. Please try again.' };
    }
    proofPath = path;
  }

  const { data, error } = await supabase.rpc('submit_deposit_payment', {
    p_quote_id: input.quoteId,
    p_tx_reference: txReference,
    p_proof_path: proofPath,
  });

  if (error) {
    if (proofPath) await supabase.storage.from(PROOF_BUCKET).remove([proofPath]);
    return { ok: false, message: friendlyDepositError(error.message) };
  }

  const raw = asRecord(data);
  const requestId = asString(raw?.requestId);
  const reference = asString(raw?.reference);
  if (!raw || !requestId || !reference) {
    return { ok: false, message: 'The deposit was submitted, but the response was unreadable.' };
  }

  return {
    ok: true,
    payment: {
      requestId,
      reference,
      status: (asString(raw.status) as DepositStatus | null) ?? 'pending_review',
      submittedAt: asString(raw.submittedAt) ?? new Date().toISOString(),
      idempotent: raw.idempotent === true,
    },
  };
}

export interface DepositCancellation {
  quoteId: string;
  cancellationId: string;
  reference: string;
  cancelledAt: string;
  alreadyCancelled: boolean;
  usd: number;
  coinAmount: number;
  asset: string;
  network: string;
}

function friendlyCancelError(message: string): string {
  const normalized = message.toLowerCase();
  if (normalized.includes('under review') || normalized.includes('already submitted')) {
    return 'This deposit payment was already submitted and is under review. It cannot be cancelled.';
  }
  if (normalized.includes('not found')) {
    return 'This deposit quote could not be found. Start a new deposit.';
  }
  if (normalized.includes('sign in')) {
    return 'Please sign in again to cancel this deposit.';
  }
  return message;
}

/**
 * Cancels an unpaid deposit quote. The database records the cancellation
 * permanently and invalidates the quote; wallet balances are never touched.
 */
export async function cancelDepositQuote(quoteId: string): Promise<
  { ok: true; cancellation: DepositCancellation } | { ok: false; message: string }
> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.rpc('cancel_deposit_quote', {
    p_quote_id: quoteId,
  });

  if (error) return { ok: false, message: friendlyCancelError(error.message) };

  const raw = asRecord(data);
  const cancellationId = asString(raw?.cancellationId);
  const reference = asString(raw?.reference);
  const cancelledAt = asString(raw?.cancelledAt);

  if (!raw || !cancellationId || !reference || !cancelledAt) {
    return { ok: false, message: 'The quote was cancelled, but the response was unreadable.' };
  }

  return {
    ok: true,
    cancellation: {
      quoteId: asString(raw.quoteId) ?? quoteId,
      cancellationId,
      reference,
      cancelledAt,
      alreadyCancelled: raw.alreadyCancelled === true,
      usd: centsToUsd(raw.usdCents),
      coinAmount: asNumber(raw.coinAmount) ?? 0,
      asset: asString(raw.asset) ?? 'USDT',
      network: asString(raw.network) ?? '',
    },
  };
}


export async function getDepositRequest(id: string): Promise<DepositRequestDetail | null> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from('crypto_deposit_requests')
    .select(
      'id, public_deposit_reference, status, crypto_asset, network, tx_hash, destination_address, expected_usd_cents, approved_usd_cents, fee_usd_cents, total_usd_cents, expected_usdt_amount, rate_usdt_usd_snapshot, submitted_at, reviewed_at, owner_review_note, proof_storage_path, payment_method_snapshot, quote_expires_at',
    )
    .eq('id', id)
    .maybeSingle();

  if (error || !data) return null;

  return {
    id: data.id as string,
    reference: (data.public_deposit_reference as string) ?? '',
    status: data.status as DepositStatus,
    asset: data.crypto_asset as string,
    network: data.network as string,
    txHash: data.tx_hash as string,
    destinationAddress: data.destination_address as string,
    expectedUsd: Number(data.expected_usd_cents) / 100,
    approvedUsd:
      data.approved_usd_cents === null || data.approved_usd_cents === undefined
        ? null
        : Number(data.approved_usd_cents) / 100,
    feeUsd: Number(data.fee_usd_cents ?? 0) / 100,
    totalUsd:
      data.total_usd_cents === null || data.total_usd_cents === undefined
        ? null
        : Number(data.total_usd_cents) / 100,
    usdtAmount:
      data.expected_usdt_amount === null || data.expected_usdt_amount === undefined
        ? null
        : Number(data.expected_usdt_amount),
    rateUsdtUsd:
      data.rate_usdt_usd_snapshot === null || data.rate_usdt_usd_snapshot === undefined
        ? null
        : Number(data.rate_usdt_usd_snapshot),
    submittedAt: data.submitted_at as string,
    reviewedAt: (data.reviewed_at as string | null) ?? null,
    ownerReviewNote: (data.owner_review_note as string | null) ?? null,
    proofStoragePath: (data.proof_storage_path as string | null) ?? null,
    quoteExpiresAt: (data.quote_expires_at as string | null) ?? null,
    methodSnapshot: parseMethodSnapshot(data.payment_method_snapshot),
  };
}
