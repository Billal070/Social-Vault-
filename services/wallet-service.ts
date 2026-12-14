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

export type DepositStatus = 'pending_review' | 'approved' | 'rejected' | 'flagged';

export interface DepositRequest {
  id: string;
  cryptoAsset: string;
  network: string;
  txHash: string;
  destinationAddress: string;
  expectedUsd: number;
  approvedUsd: number | null;
  status: DepositStatus;
  submittedAt: string;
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

  const [{ data: txRows }, { data: orderRows }] = await Promise.all([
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
  });
}

export async function listDepositRequests(limit = 50): Promise<DepositRequest[]> {
  const supabase = createSupabaseBrowserClient();
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) return [];

  const { data, error } = await supabase
    .from('crypto_deposit_requests')
    .select(
      'id, crypto_asset, network, tx_hash, destination_address, expected_usd_cents, approved_usd_cents, status, submitted_at, owner_review_note, proof_storage_path',
    )
    .eq('user_id', userId)
    .order('submitted_at', { ascending: false })
    .limit(limit);

  if (error || !data) return [];

  return data.map((row) => ({
    id: row.id as string,
    cryptoAsset: row.crypto_asset as string,
    network: row.network as string,
    txHash: row.tx_hash as string,
    destinationAddress: row.destination_address as string,
    expectedUsd: Number(row.expected_usd_cents) / 100,
    approvedUsd:
      row.approved_usd_cents === null || row.approved_usd_cents === undefined
        ? null
        : Number(row.approved_usd_cents) / 100,
    status: row.status as DepositStatus,
    submittedAt: row.submitted_at as string,
    ownerReviewNote: (row.owner_review_note as string | null) ?? null,
    proofStoragePath: (row.proof_storage_path as string | null) ?? null,
  }));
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
