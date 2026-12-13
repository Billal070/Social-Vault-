'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Info, Laptop, LogOut, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useVaultStore } from '@/store/use-vault-store';
import { useMounted } from '@/hooks/use-mounted';
import { getCurrentSessionInfo, signOutOtherSessions } from '@/services/auth-service';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/controls';

function describeDevice(userAgent: string): string {
  const browser = /Edg\//.test(userAgent)
    ? 'Edge'
    : /Firefox\//.test(userAgent)
      ? 'Firefox'
      : /Chrome\//.test(userAgent)
        ? 'Chrome'
        : /Safari\//.test(userAgent)
          ? 'Safari'
          : 'Browser';
  const os = /Windows/.test(userAgent)
    ? 'Windows'
    : /Mac OS X/.test(userAgent)
      ? 'macOS'
      : /Android/.test(userAgent)
        ? 'Android'
        : /iPhone|iPad/.test(userAgent)
          ? 'iOS'
          : /Linux/.test(userAgent)
            ? 'Linux'
            : 'Unknown OS';
  return `${browser} on ${os}`;
}

export default function DashboardSecurityPage() {
  const mounted = useMounted();
  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);
  const signedIn = mounted && isAuthenticated;

  const [revoking, setRevoking] = useState(false);

  const sessionQuery = useQuery({
    queryKey: ['buyer-session'],
    queryFn: getCurrentSessionInfo,
    enabled: signedIn,
    staleTime: 30_000,
  });
  const session = sessionQuery.data ?? null;
  const device = mounted ? describeDevice(navigator.userAgent) : '';

  const handleRevokeOthers = async () => {
    setRevoking(true);
    const res = await signOutOtherSessions();
    setRevoking(false);
    if (!res.ok) {
      toast.error('Could not sign out other sessions', { description: res.message });
      return;
    }
    toast.success('All other sessions have been signed out');
  };

  return (
    <DashboardShell
      title="Security & Login Activity"
      subtitle="Review your current sign-in, manage other sessions, and see what security features are available."
    >
      {!signedIn && (
        <div className="flex items-start gap-3 rounded-xl border border-sv-outline-variant bg-sv-surface-container p-4 text-sm">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-sv-primary" />
          <p className="text-sv-on-surface-variant">
            Sign in to manage active sessions and security settings.
          </p>
        </div>
      )}

      {/* 2FA readiness */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sv-secondary/15 text-sv-secondary">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-sv-on-surface">
              Two-Factor Authentication (TOTP)
            </h2>
            <p className="mt-0.5 text-xs text-sv-on-surface-variant">
              Additional sign-in protection is planned for a future release.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-sv-on-surface-variant">Coming soon</span>
          <Switch aria-label="Two-Factor Authentication availability" disabled checked={false} />
        </div>
      </div>

      {/* Current session */}
      <div className="space-y-4 rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6">
        <h2 className="font-display text-base font-semibold text-sv-on-surface">
          Current Session
        </h2>
        {signedIn && session ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-sv-outline-variant bg-sv-surface-low text-sv-on-surface-variant">
                <Laptop className="h-4 w-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-sv-on-surface">{device}</p>
                  <span className="rounded border border-sv-secondary/35 bg-sv-secondary/10 px-2 py-0.5 text-[10px] font-semibold text-sv-secondary">
                    This device
                  </span>
                </div>
                <p className="text-xs text-sv-on-surface-variant">
                  {session.email}
                  {session.lastSignInAt
                    ? ` · Last sign-in ${new Date(session.lastSignInAt).toLocaleString()}`
                    : ''}
                  {session.expiresAt
                    ? ` · Expires ${new Date(session.expiresAt * 1000).toLocaleDateString()}`
                    : ''}
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRevokeOthers}
              disabled={revoking || !signedIn}
            >
              <LogOut className="h-3.5 w-3.5" />
              {revoking ? 'Signing out…' : 'Sign Out Other Sessions'}
            </Button>
          </div>
        ) : (
          <div className="py-6 text-center">
            <p className="text-sm font-medium text-sv-on-surface">No active session.</p>
            <p className="mt-1 text-xs text-sv-on-surface-variant">
              Sign in to review your session and devices.
            </p>
          </div>
        )}
      </div>

      {/* Login history */}
      <div className="overflow-hidden rounded-xl border border-sv-outline-variant bg-sv-surface-container">
        <div className="border-b border-sv-outline-variant bg-sv-surface-low px-6 py-3.5">
          <h2 className="text-sm font-semibold text-sv-on-surface">Login Activity</h2>
        </div>
        <div className="px-6 py-8 text-center">
          <p className="text-sm font-medium text-sv-on-surface">
            Detailed sign-in history is not available yet.
          </p>
          <p className="mt-1 text-xs text-sv-on-surface-variant">
            Your current session and most recent sign-in are shown above. If you notice a device
            you don&apos;t recognize, sign out other sessions and change your password in Account
            Settings.
          </p>
        </div>
      </div>
    </DashboardShell>
  );
}
