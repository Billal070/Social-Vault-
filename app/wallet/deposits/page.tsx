'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, FileText, History, PlusCircle } from 'lucide-react';
import { useVaultStore } from '@/store/use-vault-store';
import { formatUsd } from '@/lib/marketplace-logic';
import {
  createDepositProofSignedUrl,
  listDepositRequests,
  type DepositRequest,
  type DepositStatus,
} from '@/services/wallet-service';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const STATUS_FILTERS: { label: string; value: 'all' | DepositStatus }[] = [
  { label: 'All', value: 'all' },
  { label: 'Under Review', value: 'pending_review' },
  { label: 'Flagged', value: 'flagged' },
  { label: 'Approved', value: 'approved' },
  { label: 'Rejected', value: 'rejected' },
  { label: 'Cancelled', value: 'cancelled' },
];

function statusLabel(status: DepositStatus): string {
  switch (status) {
    case 'pending_review':
      return 'Under Review';
    case 'flagged':
      return 'Flagged';
    case 'approved':
      return 'Approved';
    case 'rejected':
      return 'Rejected';
    case 'cancelled':
      return 'Cancelled';
    default:
      return status;
  }
}

function statusStyle(status: DepositStatus): string {
  switch (status) {
    case 'approved':
      return 'border-sv-secondary/40 bg-sv-secondary/10 text-sv-secondary';
    case 'rejected':
      return 'border-sv-error/40 bg-sv-error-container/25 text-sv-error';
    case 'flagged':
      return 'border-sv-tertiary/40 bg-sv-tertiary-container/15 text-sv-tertiary';
    case 'cancelled':
      return 'border-sv-outline-variant bg-sv-surface-low text-sv-on-surface-variant';
    default:
      return 'border-sv-primary/40 bg-sv-primary-container/15 text-sv-primary';
  }
}

function depositDisplayId(dep: DepositRequest): string {
  if (dep.reference) return dep.reference.toUpperCase();
  return dep.id.slice(0, 8).toUpperCase();
}

export default function DepositHistoryPage() {
  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);
  const [filter, setFilter] = useState<'all' | DepositStatus>('all');
  const [selected, setSelected] = useState<DepositRequest | null>(null);
  const [proofUrl, setProofUrl] = useState<string | null>(null);

  const { data: deposits = [], isPending } = useQuery({
    queryKey: ['buyer-deposits'],
    queryFn: () => listDepositRequests(100),
    enabled: isAuthenticated,
    staleTime: 10_000,
  });

  const filtered = filter === 'all' ? deposits : deposits.filter((dep) => dep.status === filter);

  const inspect = async (dep: DepositRequest) => {
    setSelected(dep);
    setProofUrl(null);
    if (dep.proofStoragePath) {
      const url = await createDepositProofSignedUrl(dep.proofStoragePath);
      setProofUrl(url);
    }
  };

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 flex items-center gap-1.5 text-xs text-sv-on-surface-variant">
            <Link href="/wallet" className="hover:text-sv-on-surface">
              Wallet
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-medium text-sv-primary">Deposit History</span>
          </div>
          <h1 className="font-display text-3xl font-bold text-sv-on-surface">
            Crypto Deposit History
          </h1>
          <p className="mt-1 text-sm text-sv-on-surface-variant">
            Track the status and details of your submitted USD wallet deposits.
          </p>
        </div>
        <Button asChild>
          <Link href="/wallet/deposit">
            <PlusCircle className="h-4 w-4" />
            New Deposit
          </Link>
        </Button>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => setFilter(option.value)}
            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              filter === option.value
                ? 'border-sv-primary bg-sv-primary-container/15 text-sv-primary'
                : 'border-sv-outline-variant bg-sv-surface-container text-sv-on-surface-variant hover:text-sv-on-surface'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      {/* Table / Empty State */}
      {isAuthenticated && isPending ? (
        <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-12 text-center text-sm text-sv-on-surface-variant">
          Loading deposit history…
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-12 text-center">
          <History className="mx-auto h-9 w-9 text-sv-on-surface-variant" />
          <h2 className="mt-3 font-display text-lg font-semibold text-sv-on-surface">
            {deposits.length === 0 ? 'No deposits yet.' : 'No deposits match this status.'}
          </h2>
          <p className="mt-1 text-sm text-sv-on-surface-variant">
            {deposits.length === 0
              ? 'Submit a crypto deposit request to see its review status here.'
              : 'Select another status filter to view your deposit records.'}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-sv-outline-variant bg-sv-surface-container">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-sv-outline-variant bg-sv-surface-low text-xs text-sv-on-surface-variant">
                  <th className="px-5 py-3.5 font-semibold">Deposit ID</th>
                  <th className="px-5 py-3.5 font-semibold">Channel</th>
                  <th className="px-5 py-3.5 font-semibold">TxID / Hash</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Amount</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Credited</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sv-outline-variant">
                {filtered.map((dep) => (
                  <tr key={dep.id} className="hover:bg-sv-surface-high/40 transition-colors">
                    <td className="px-5 py-4 font-mono text-xs font-semibold text-sv-primary whitespace-nowrap">
                      {depositDisplayId(dep)}
                      <span className="mt-0.5 block font-sans text-[11px] font-normal text-sv-on-surface-variant">
                        {new Date(dep.submittedAt).toLocaleDateString('en-US', {
                          dateStyle: 'medium',
                        })}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs text-sv-on-surface">
                      {dep.cryptoAsset} · {dep.network}
                    </td>
                    <td className="px-5 py-4 font-mono text-xs text-sv-on-surface-variant">
                      {dep.txHash ? (
                        <>
                          {dep.txHash.slice(0, 22)}
                          {dep.txHash.length > 22 ? '…' : ''}
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-5 py-4 text-right tabular-nums whitespace-nowrap">
                      {formatUsd(dep.expectedUsd)}
                      {dep.coinAmount !== null && (
                        <span className="mt-0.5 block text-[11px] text-sv-on-surface-variant">
                          {dep.coinAmount} {dep.cryptoAsset}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right font-semibold text-sv-secondary tabular-nums whitespace-nowrap">
                      {dep.approvedUsd !== null ? formatUsd(dep.approvedUsd) : '—'}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-md border px-2.5 py-0.5 text-xs font-semibold ${statusStyle(dep.status)}`}
                      >
                        {statusLabel(dep.status)}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <Button size="sm" variant="outline" onClick={() => void inspect(dep)}>
                        Inspect
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Deposit Detail Dialog */}
      <Dialog
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) {
            setSelected(null);
            setProofUrl(null);
          }
        }}
      >
        <DialogContent>
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle>Deposit {depositDisplayId(selected)}</DialogTitle>
                <DialogDescription>
                  {selected.cryptoAsset} · {selected.network}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-sm">
                <div className="space-y-2 rounded-xl border border-sv-outline-variant bg-sv-surface-low p-4 text-xs">
                  <div className="flex justify-between">
                    <span className="text-sv-on-surface-variant">Status</span>
                    <span className="font-semibold text-sv-primary">
                      {statusLabel(selected.status)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sv-on-surface-variant">Amount Requested</span>
                    <span className="tabular-nums">{formatUsd(selected.expectedUsd)}</span>
                  </div>
                  {selected.coinAmount !== null && (
                    <div className="flex justify-between">
                      <span className="text-sv-on-surface-variant">Coin Amount</span>
                      <span className="tabular-nums">
                        {selected.coinAmount} {selected.cryptoAsset}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-sv-secondary">
                    <span>Credited USD</span>
                    <span className="tabular-nums">
                      {selected.approvedUsd !== null ? formatUsd(selected.approvedUsd) : '—'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sv-on-surface-variant">
                      {selected.status === 'cancelled' ? 'Cancelled' : 'Submitted'}
                    </span>
                    <span className="tabular-nums">
                      {new Date(selected.submittedAt).toLocaleString()}
                    </span>
                  </div>
                  {selected.status === 'cancelled' && (
                    <p className="rounded-lg border border-sv-outline-variant bg-sv-surface-container p-2.5 text-[11px] leading-relaxed text-sv-on-surface-variant">
                      This deposit quote was cancelled before a payment was submitted. No
                      funds were charged or credited. If you already sent crypto outside the
                      platform, the payment is not reversed by cancelling the quote — contact
                      support.
                    </p>
                  )}
                  {selected.txHash && (
                    <div className="border-t border-sv-outline-variant pt-2">
                      <p className="text-sv-on-surface-variant">TxID / Hash</p>
                      <p className="mt-0.5 break-all font-mono text-sv-on-surface">
                        {selected.txHash}
                      </p>
                    </div>
                  )}
                  {selected.destinationAddress && (
                    <div>
                      <p className="text-sv-on-surface-variant">Destination Address</p>
                      <p className="mt-0.5 break-all font-mono text-sv-on-surface">
                        {selected.destinationAddress}
                      </p>
                    </div>
                  )}
                  {selected.proofStoragePath && (
                    <div>
                      <p className="text-sv-on-surface-variant">Payment Proof</p>
                      {proofUrl ? (
                        <a
                          href={proofUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-0.5 inline-flex items-center gap-1.5 font-semibold text-sv-primary hover:underline"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          Open attached proof
                        </a>
                      ) : (
                        <p className="mt-0.5 text-sv-on-surface-variant">Preparing link…</p>
                      )}
                    </div>
                  )}
                  {selected.ownerReviewNote && (
                    <div>
                      <p className="text-sv-on-surface-variant">Reviewer Note</p>
                      <p className="text-sv-on-surface">{selected.ownerReviewNote}</p>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </main>
  );
}
