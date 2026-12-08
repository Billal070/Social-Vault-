'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ChevronRight, PlusCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useVaultStore } from '@/store/use-vault-store';
import { formatUsd } from '@/lib/marketplace-logic';
import type { DepositRecord, DepositStatus } from '@/types';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const ALL_STATUSES: ('All' | DepositStatus)[] = [
  'All',
  'Pending',
  'Confirming',
  'Under Review',
  'Approved',
  'Rejected',
  'Expired',
];

function statusStyle(status: DepositStatus): string {
  switch (status) {
    case 'Approved':
      return 'border-sv-secondary/40 bg-sv-secondary/10 text-sv-secondary';
    case 'Rejected':
    case 'Expired':
      return 'border-sv-error/40 bg-sv-error-container/25 text-sv-error';
    case 'Under Review':
    case 'Confirming':
      return 'border-sv-primary/40 bg-sv-primary-container/15 text-sv-primary';
    default:
      return 'border-sv-tertiary/40 bg-sv-tertiary-container/15 text-sv-tertiary';
  }
}

export default function DepositHistoryPage() {
  const deposits = useVaultStore((s) => s.deposits);
  const simulateDepositStatusChange = useVaultStore((s) => s.simulateDepositStatusChange);

  const [filter, setFilter] = useState<'All' | DepositStatus>('All');
  const [selected, setSelected] = useState<DepositRecord | null>(null);

  const filtered =
    filter === 'All' ? deposits : deposits.filter((d) => d.status === filter);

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
            Track manual verification statuses. Click any deposit to inspect details or simulate a
            demo status transition.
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
        {ALL_STATUSES.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilter(st)}
            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              filter === st
                ? 'border-sv-primary bg-sv-primary-container/15 text-sv-primary'
                : 'border-sv-outline-variant bg-sv-surface-container text-sv-on-surface-variant hover:text-sv-on-surface'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {/* Table */}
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
                    {dep.id}
                  </td>
                  <td className="px-5 py-4 text-xs text-sv-on-surface">{dep.channelLabel}</td>
                  <td className="px-5 py-4 font-mono text-xs text-sv-on-surface-variant">
                    {dep.txHash.slice(0, 22)}
                    {dep.txHash.length > 22 ? '…' : ''}
                  </td>
                  <td className="px-5 py-4 text-right tabular-nums whitespace-nowrap">
                    {formatUsd(dep.amountUsd)}
                  </td>
                  <td className="px-5 py-4 text-right font-semibold text-sv-secondary tabular-nums whitespace-nowrap">
                    {formatUsd(dep.creditedUsd)}
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap">
                    <span
                      className={`inline-flex rounded-md border px-2.5 py-0.5 text-xs font-semibold ${statusStyle(dep.status)}`}
                    >
                      {dep.status}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right whitespace-nowrap">
                    <Button size="sm" variant="outline" onClick={() => setSelected(dep)}>
                      Inspect
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Deposit Detail & Demo Status Dialog */}
      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent>
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle>Deposit {selected.id}</DialogTitle>
                <DialogDescription>{selected.channelLabel}</DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-sm">
                <div className="space-y-2 rounded-xl border border-sv-outline-variant bg-sv-surface-low p-4 text-xs">
                  <div className="flex justify-between">
                    <span className="text-sv-on-surface-variant">Status</span>
                    <span className="font-semibold text-sv-primary">{selected.status}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sv-on-surface-variant">Amount Sent</span>
                    <span className="tabular-nums">{formatUsd(selected.amountUsd)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sv-on-surface-variant">Fee</span>
                    <span className="tabular-nums">-{formatUsd(selected.feeUsd)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-sv-secondary">
                    <span>Net Credited USD</span>
                    <span className="tabular-nums">{formatUsd(selected.creditedUsd)}</span>
                  </div>
                  <div className="border-t border-sv-outline-variant pt-2">
                    <p className="text-sv-on-surface-variant">TxID / Hash</p>
                    <p className="mt-0.5 break-all font-mono text-sv-on-surface">
                      {selected.txHash}
                    </p>
                  </div>
                  {selected.proofFileName && (
                    <div>
                      <p className="text-sv-on-surface-variant">Attached Proof</p>
                      <p className="font-mono text-sv-on-surface">{selected.proofFileName}</p>
                    </div>
                  )}
                  {selected.reviewerNote && (
                    <div>
                      <p className="text-sv-on-surface-variant">Reviewer Note</p>
                      <p className="text-sv-on-surface">{selected.reviewerNote}</p>
                    </div>
                  )}
                </div>

                {/* Simulated Demo Control */}
                <div className="space-y-2 rounded-xl border border-sv-outline-variant bg-sv-surface-lowest p-4">
                  <p className="text-xs font-semibold text-sv-primary">
                    Simulate Owner Review Status (Frontend Demo Only)
                  </p>
                  <p className="text-[11px] text-sv-on-surface-variant">
                    Selecting &ldquo;Approved&rdquo; credits {formatUsd(selected.creditedUsd)} to
                    your simulated USD wallet balance.
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {(
                      [
                        'Pending',
                        'Confirming',
                        'Under Review',
                        'Approved',
                        'Rejected',
                        'Expired',
                      ] as DepositStatus[]
                    ).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => {
                          simulateDepositStatusChange(selected.id, st);
                          setSelected({ ...selected, status: st });
                          toast.success(`Simulated status updated to ${st}`);
                        }}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                          selected.status === st
                            ? 'border-sv-primary bg-sv-primary-container/20 text-sv-primary'
                            : 'border-sv-outline-variant bg-sv-surface-container text-sv-on-surface-variant hover:text-sv-on-surface'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </main>
  );
}
