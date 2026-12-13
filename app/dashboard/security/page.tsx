'use client';

import React from 'react';
import { Info, Laptop, ShieldCheck, Smartphone, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useVaultStore } from '@/store/use-vault-store';
import { useMounted } from '@/hooks/use-mounted';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/controls';

export default function DashboardSecurityPage() {
  const mounted = useMounted();
  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);
  const profile = useVaultStore((s) => s.profile);
  const loginActivity = useVaultStore((s) => s.loginActivity);
  const activeSessions = useVaultStore((s) => s.activeSessions);
  const updateProfile = useVaultStore((s) => s.updateProfile);
  const revokeSession = useVaultStore((s) => s.revokeSession);

  const signedIn = mounted && isAuthenticated;

  return (
    <DashboardShell
      title="Security & Login Activity"
      subtitle="Protect your USD wallet with two-factor authentication, review sign-in logs, and manage active sessions."
    >
      {!signedIn && (
        <div className="flex items-start gap-3 rounded-xl border border-sv-outline-variant bg-sv-surface-container p-4 text-sm">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-sv-primary" />
          <p className="text-sv-on-surface-variant">
            Security controls, active sessions, and login history are available once customer
            Sign in to manage two-factor authentication and active sessions.
          </p>
        </div>
      )}

      {/* 2FA Card */}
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
              Require an authenticator verification code for sign-ins and high-value orders.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={`text-xs font-semibold ${
              signedIn && profile.twoFactorEnabled
                ? 'text-sv-secondary'
                : 'text-sv-on-surface-variant'
            }`}
          >
            {signedIn ? (profile.twoFactorEnabled ? 'Enabled' : 'Disabled') : 'Unavailable'}
          </span>
          <Switch
            aria-label="Toggle Two-Factor Authentication"
            disabled={!signedIn}
            checked={signedIn && profile.twoFactorEnabled}
            onCheckedChange={(checked) => {
              if (!signedIn) return;
              updateProfile({ twoFactorEnabled: checked });
              toast.success(`Two-Factor Authentication ${checked ? 'enabled' : 'disabled'}`);
            }}
          />
        </div>
      </div>

      {/* Active Sessions */}
      <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-sv-on-surface">
          Active Sessions ({activeSessions.length})
        </h2>
        {activeSessions.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm font-medium text-sv-on-surface">No active sessions.</p>
            <p className="mt-1 text-xs text-sv-on-surface-variant">
              Signed-in devices and browser sessions will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-sv-outline-variant">
            {activeSessions.map((session) => (
              <div
                key={session.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3.5"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-sv-outline-variant bg-sv-surface-low text-sv-on-surface-variant">
                    {session.device.toLowerCase().includes('iphone') ? (
                      <Smartphone className="h-4 w-4" />
                    ) : (
                      <Laptop className="h-4 w-4" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-sv-on-surface">{session.device}</p>
                      {session.current && (
                        <span className="rounded border border-sv-secondary/35 bg-sv-secondary/10 px-2 py-0.5 text-[10px] font-semibold text-sv-secondary">
                          Current Session
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-sv-on-surface-variant">
                      {session.location} · {session.lastActive}
                    </p>
                  </div>
                </div>
                {!session.current && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      revokeSession(session.id);
                      toast.success(`Revoked session on ${session.device}`);
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Revoke
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Login History Table */}
      <div className="overflow-hidden rounded-xl border border-sv-outline-variant bg-sv-surface-container">
        <div className="border-b border-sv-outline-variant bg-sv-surface-low px-6 py-3.5">
          <h2 className="text-sm font-semibold text-sv-on-surface">Login History</h2>
        </div>
        {loginActivity.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm font-medium text-sv-on-surface">
              No login activity recorded yet.
            </p>
            <p className="mt-1 text-xs text-sv-on-surface-variant">
              Recent sign-ins and security events will be listed here once you sign in.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-sv-outline-variant font-mono text-[11px] uppercase tracking-wider text-sv-on-surface-variant">
                <tr>
                  <th className="px-6 py-3">Device &amp; Browser</th>
                  <th className="px-6 py-3">Location &amp; IP</th>
                  <th className="px-6 py-3">Timestamp</th>
                  <th className="px-6 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sv-outline-variant text-xs">
                {loginActivity.map((item) => (
                  <tr key={item.id} className="hover:bg-sv-surface-low/50">
                    <td className="px-6 py-3.5">
                      <p className="font-semibold text-sv-on-surface">{item.device}</p>
                      <p className="text-sv-on-surface-variant">{item.browser}</p>
                    </td>
                    <td className="px-6 py-3.5">
                      <p className="text-sv-on-surface">{item.location}</p>
                      <p className="font-mono text-sv-on-surface-variant">{item.ipMasked}</p>
                    </td>
                    <td className="px-6 py-3.5 text-sv-on-surface-variant tabular-nums">
                      {new Date(item.timestamp).toLocaleString()}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <span
                        className={`rounded border px-2 py-0.5 font-semibold ${
                          item.status === 'Success'
                            ? 'border-sv-secondary/35 bg-sv-secondary/10 text-sv-secondary'
                            : 'border-sv-error/35 bg-sv-error-container/25 text-sv-error'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
