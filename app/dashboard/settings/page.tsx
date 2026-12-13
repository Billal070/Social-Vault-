'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, CheckCircle2, Eye, EyeOff, Info, KeyRound, Mail, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import { useVaultStore } from '@/store/use-vault-store';
import { useMounted } from '@/hooks/use-mounted';
import { changePassword, validateNewPassword } from '@/services/auth-service';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/controls';

export default function DashboardSettingsPage() {
  const mounted = useMounted();
  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);
  const profile = useVaultStore((s) => s.profile);
  const privacy = useVaultStore((s) => s.privacy);
  const updatePrivacy = useVaultStore((s) => s.updatePrivacy);

  const signedIn = mounted && isAuthenticated;

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [changingPassword, setChangingPassword] = useState(false);

  const onSavePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!signedIn || changingPassword) return;
    setPasswordError(null);
    setPasswordSuccess(null);

    if (!currentPassword) {
      setPasswordError('Enter your current password.');
      return;
    }
    const validation = validateNewPassword(newPassword, confirmPassword);
    if (validation) {
      setPasswordError(validation);
      return;
    }

    setChangingPassword(true);
    const res = await changePassword(currentPassword, newPassword);
    setChangingPassword(false);

    if (!res.ok) {
      setPasswordError(res.message);
      return;
    }

    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPasswordSuccess('Password updated successfully.');
    toast.success('Password updated');
  };

  return (
    <DashboardShell
      title="Account Settings"
      subtitle="Manage account credentials, password security, privacy preferences, and account controls."
    >
      {!signedIn && (
        <div className="flex items-start gap-3 rounded-xl border border-sv-outline-variant bg-sv-surface-container p-4 text-sm">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-sv-primary" />
          <p className="text-sv-on-surface-variant">Sign in to manage account credentials.</p>
        </div>
      )}

      {/* Email Management */}
      <div className="space-y-4 rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6">
        <div className="flex items-center gap-2.5">
          <Mail className="h-4 w-4 text-sv-primary" />
          <h2 className="font-display text-base font-semibold text-sv-on-surface">
            Email Management
          </h2>
        </div>
        <div className="max-w-md space-y-1.5">
          <Label htmlFor="settings-email">Primary Email Address</Label>
          <Input
            id="settings-email"
            type="email"
            value={signedIn ? profile.email : ''}
            placeholder="Not signed in"
            readOnly
            disabled
          />
          <p className="text-[11px] text-sv-on-surface-variant">
            Your sign-in email is fixed to your account. Contact support if it needs to change.
          </p>
        </div>
      </div>

      {/* Password Management */}
      <form
        onSubmit={onSavePassword}
        className="space-y-4 rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-4 w-4 text-sv-primary" />
            <h2 className="font-display text-base font-semibold text-sv-on-surface">
              Password Management
            </h2>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowPasswords((s) => !s)}
          >
            {showPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {showPasswords ? 'Hide' : 'Show'}
          </Button>
        </div>
        <p className="text-xs text-sv-on-surface-variant">
          Your current password is verified before the change is saved.
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="pwd-current">Current Password</Label>
            <Input
              id="pwd-current"
              type={showPasswords ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="••••••••"
              disabled={!signedIn}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pwd-new">New Password</Label>
            <Input
              id="pwd-new"
              type={showPasswords ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Min 8 chars"
              disabled={!signedIn}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pwd-confirm">Confirm New Password</Label>
            <Input
              id="pwd-confirm"
              type={showPasswords ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Repeat password"
              disabled={!signedIn}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>
        </div>
        {passwordError && <p className="text-xs text-sv-error">{passwordError}</p>}
        {passwordSuccess && (
          <p className="inline-flex items-center gap-1.5 text-xs text-sv-secondary">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {passwordSuccess}
          </p>
        )}
        <Button type="submit" disabled={!signedIn || changingPassword}>
          {changingPassword ? 'Updating…' : 'Update Password'}
        </Button>
      </form>

      {/* Privacy & Alert Preferences */}
      <div className="space-y-4 rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6">
        <div className="flex items-center gap-2.5">
          <ShieldAlert className="h-4 w-4 text-sv-primary" />
          <h2 className="font-display text-base font-semibold text-sv-on-surface">
            Privacy &amp; Notification Controls
          </h2>
        </div>
        <div className="divide-y divide-sv-outline-variant">
          {[
            {
              key: 'maskBalanceInHeader' as const,
              title: 'Mask USD Wallet Balance in Header',
              desc: 'Hide your exact dollar balance behind •••••• in the top navigation bar.',
              alwaysEnabled: true,
            },
            {
              key: 'showActivityStatus' as const,
              title: 'Show Active Session Status',
              desc: 'Display active session indicator in your buyer portal.',
              alwaysEnabled: false,
            },
            {
              key: 'emailOrderAlerts' as const,
              title: 'Order & Download Alerts',
              desc: 'Receive notifications when your order status changes or downloads become ready.',
              alwaysEnabled: false,
            },
            {
              key: 'emailDepositAlerts' as const,
              title: 'Crypto Deposit Verification Alerts',
              desc: 'Notify when deposit requests transition to Approved or Rejected.',
              alwaysEnabled: false,
            },
            {
              key: 'emailSecurityAlerts' as const,
              title: 'Security & Login Alerts',
              desc: 'Alert when new devices sign in or sessions are revoked.',
              alwaysEnabled: false,
            },
          ].map((item) => (
            <div key={item.key} className="flex items-center justify-between gap-4 py-3.5">
              <div>
                <p className="text-sm font-medium text-sv-on-surface">{item.title}</p>
                <p className="text-xs text-sv-on-surface-variant">{item.desc}</p>
              </div>
              <Switch
                aria-label={item.title}
                checked={privacy[item.key]}
                disabled={!item.alwaysEnabled && !signedIn}
                onCheckedChange={(checked) => {
                  updatePrivacy({ [item.key]: checked });
                  toast.success('Privacy setting updated');
                }}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Account Closure */}
      <div className="space-y-3 rounded-xl border border-sv-error/35 bg-sv-error-container/15 p-6">
        <div className="flex items-center gap-2 text-sv-error">
          <AlertTriangle className="h-4 w-4" />
          <h2 className="font-display text-base font-semibold">Closing Your Account</h2>
        </div>
        <p className="text-xs leading-relaxed text-sv-on-surface-variant">
          Account closure is handled by our support team so wallet funds and order files can be
          settled safely first. Open a support ticket and we will guide you through it.
        </p>
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/support">Contact Support</Link>
        </Button>
      </div>
    </DashboardShell>
  );
}
