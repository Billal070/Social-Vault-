'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Clock, RefreshCw } from 'lucide-react';
import { DEFAULT_MAINTENANCE, fetchMaintenanceConfig } from '@/lib/maintenance';

/**
 * Standalone full-screen maintenance notice. It deliberately renders no header,
 * footer, navigation or product content.
 */
export function MaintenanceNotice() {
  const { data, refetch, isFetching } = useQuery({
    queryKey: ['maintenance-config'],
    queryFn: fetchMaintenanceConfig,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });

  const config = data ?? DEFAULT_MAINTENANCE;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[100] flex min-h-screen flex-col items-center justify-center overflow-y-auto bg-sv-surface px-6 py-16 text-center"
    >
      <div className="flex items-center gap-2.5 text-sv-on-surface">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/logo.webp"
          alt=""
          width={40}
          height={40}
          fetchPriority="high"
          className="h-10 w-10 shrink-0 rounded-xl object-contain"
        />
        <span className="font-display text-xl font-bold tracking-tight">Social Vault</span>
      </div>

      <span className="mt-8 inline-flex items-center gap-1.5 rounded-full border border-sv-tertiary/40 bg-sv-tertiary/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-sv-tertiary">
        Maintenance Mode
      </span>

      <h1 className="mt-4 max-w-2xl font-display text-3xl font-bold leading-tight text-sv-on-surface sm:text-4xl">
        {config.heading}
      </h1>

      <p className="mt-4 max-w-xl whitespace-pre-line text-sm leading-relaxed text-sv-on-surface-variant sm:text-base">
        {config.message}
      </p>

      {config.reopensAt && (
        <div className="mt-6 inline-flex items-center gap-2 rounded-xl border border-sv-outline-variant bg-sv-surface-low px-4 py-2.5 text-xs font-medium text-sv-on-surface">
          <Clock className="h-4 w-4 text-sv-primary" />
          Estimated reopening:{' '}
          <span className="tabular-nums text-sv-on-surface-variant">
            {new Date(config.reopensAt).toLocaleString('en-US', {
              dateStyle: 'medium',
              timeStyle: 'short',
            })}
          </span>
        </div>
      )}

      <button
        type="button"
        onClick={() => void refetch()}
        className="mt-8 inline-flex items-center gap-2 rounded-xl border border-sv-outline-variant px-4 py-2 text-xs font-semibold text-sv-on-surface-variant transition-colors hover:border-sv-primary hover:text-sv-on-surface cursor-pointer"
      >
        <RefreshCw className={isFetching ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} />
        Check again
      </button>

      <p className="mt-10 text-[11px] text-sv-on-surface-variant">
        Thank you for your patience.
      </p>
    </div>
  );
}
