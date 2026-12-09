'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertTriangle, Info, KeyRound, Mail, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import { useVaultStore } from '@/store/use-vault-store';
import { useMounted } from '@/hooks/use-mounted';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/controls';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

const emailSchema = z.object({
  email: z.string().email('Enter a valid email address'),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(6, 'Enter your current password'),
    newPassword: z.string().min(8, 'New password must be at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'New passwords do not match',
  });

export default function DashboardSettingsPage() {
  const router = useRouter();
  const mounted = useMounted();
  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);
  const profile = useVaultStore((s) => s.profile);
  const privacy = useVaultStore((s) => s.privacy);
  const updateProfile = useVaultStore((s) => s.updateProfile);
  const updatePrivacy = useVaultStore((s) => s.updatePrivacy);
  const signOutDemo = useVaultStore((s) => s.signOutDemo);

  const signedIn = mounted && isAuthenticated;

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  const emailForm = useForm<{ email: string }>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: profile.email },
  });

  const passwordForm = useForm<{
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }>({
    resolver: zodResolver(passwordSchema),
  });

  const onSaveEmail = (values: { email: string }) => {
    if (!signedIn) return;
    updateProfile({ email: values.email });
    toast.success('Email address updated');
  };

  const onSavePassword = () => {
    if (!signedIn) return;
    passwordForm.reset();
    toast.success('Password updated');
  };

  const handleAccountDeletion = () => {
    if (!signedIn || deleteConfirmText !== 'DELETE') return;
    setDeleteDialogOpen(false);
    signOutDemo();
    toast.info('Account session closed.');
    router.push('/');
  };

  return (
    <DashboardShell
      title="Account Settings"
      subtitle="Manage email credentials, password security, privacy preferences, and account controls."
    >
      {!signedIn && (
        <div className="flex items-start gap-3 rounded-xl border border-sv-outline-variant bg-sv-surface-container p-4 text-sm">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-sv-primary" />
          <p className="text-sv-on-surface-variant">
            Account credential management is currently unavailable while customer authentication is
            not connected.
          </p>
        </div>
      )}

      {/* Email Management */}
      <form
        onSubmit={emailForm.handleSubmit(onSaveEmail)}
        className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6 space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <Mail className="h-4 w-4 text-sv-primary" />
          <h2 className="font-display text-base font-semibold text-sv-on-surface">
            Email Management
          </h2>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1 space-y-1.5">
            <Label htmlFor="settings-email">Primary Email Address</Label>
            <Input
              id="settings-email"
              type="email"
              placeholder="you@example.com"
              disabled={!signedIn}
              {...emailForm.register('email')}
            />
            {emailForm.formState.errors.email && (
              <p className="text-xs text-sv-error">
                {emailForm.formState.errors.email.message}
              </p>
            )}
          </div>
          <Button type="submit" disabled={!signedIn}>
            Update Email
          </Button>
        </div>
      </form>

      {/* Password Management */}
      <form
        onSubmit={passwordForm.handleSubmit(onSavePassword)}
        className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6 space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <KeyRound className="h-4 w-4 text-sv-primary" />
          <h2 className="font-display text-base font-semibold text-sv-on-surface">
            Password Management
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="pwd-current">Current Password</Label>
            <Input
              id="pwd-current"
              type="password"
              placeholder="••••••••"
              disabled={!signedIn}
              {...passwordForm.register('currentPassword')}
            />
            {passwordForm.formState.errors.currentPassword && (
              <p className="text-xs text-sv-error">
                {passwordForm.formState.errors.currentPassword.message}
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pwd-new">New Password</Label>
            <Input
              id="pwd-new"
              type="password"
              placeholder="Min 8 chars"
              disabled={!signedIn}
              {...passwordForm.register('newPassword')}
            />
            {passwordForm.formState.errors.newPassword && (
              <p className="text-xs text-sv-error">
                {passwordForm.formState.errors.newPassword.message}
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pwd-confirm">Confirm New Password</Label>
            <Input
              id="pwd-confirm"
              type="password"
              placeholder="Repeat password"
              disabled={!signedIn}
              {...passwordForm.register('confirmPassword')}
            />
            {passwordForm.formState.errors.confirmPassword && (
              <p className="text-xs text-sv-error">
                {passwordForm.formState.errors.confirmPassword.message}
              </p>
            )}
          </div>
        </div>
        <Button type="submit" disabled={!signedIn}>
          Update Password
        </Button>
      </form>

      {/* Privacy & Alert Preferences */}
      <div className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6 space-y-4">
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

      {/* Account Deletion */}
      <div className="rounded-xl border border-sv-error/35 bg-sv-error-container/15 p-6 space-y-3">
        <div className="flex items-center gap-2 text-sv-error">
          <AlertTriangle className="h-4 w-4" />
          <h2 className="font-display text-base font-semibold">Danger Zone — Account Deletion</h2>
        </div>
        <p className="text-xs leading-relaxed text-sv-on-surface-variant">
          Permanently close your Social Vault buyer account. Please withdraw or use remaining USD
          wallet funds and download your order files before requesting deletion.
        </p>
        <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="destructive" size="sm" disabled={!signedIn}>
              Delete Buyer Account
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Confirm Account Deletion</DialogTitle>
              <DialogDescription>
                Type <strong>DELETE</strong> below to confirm closing your account.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <Input
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="Type DELETE to confirm"
              />
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  disabled={!signedIn || deleteConfirmText !== 'DELETE'}
                  onClick={handleAccountDeletion}
                >
                  Confirm Deletion
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardShell>
  );
}
