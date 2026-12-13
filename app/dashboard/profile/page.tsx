'use client';

import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Info, Monitor, Moon, ShieldAlert, Sun, User } from 'lucide-react';
import { toast } from 'sonner';
import { useVaultStore } from '@/store/use-vault-store';
import { useMounted } from '@/hooks/use-mounted';
import type { Locale, ThemeMode } from '@/types';
import {
  getMyProfile,
  updateMyDisplayName,
  type CustomerStanding,
} from '@/services/profile-service';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const STANDING_META: Record<
  CustomerStanding,
  { label: string; className: string; description: string }
> = {
  active: {
    label: 'Active',
    className: 'border-sv-secondary/35 bg-sv-secondary/10 text-sv-secondary',
    description: 'Your account is in good standing.',
  },
  restricted: {
    label: 'Restricted',
    className: 'border-sv-tertiary/35 bg-sv-tertiary/10 text-sv-tertiary',
    description:
      'Purchases are paused on this account. Contact support to resolve the open issue.',
  },
  suspended: {
    label: 'Suspended',
    className: 'border-sv-error/35 bg-sv-error-container/25 text-sv-error',
    description:
      'Purchases and new orders are blocked. Contact support if you believe this is a mistake.',
  },
};

function initialsFor(name: string, email: string): string {
  const source = name.trim() || email.trim();
  if (!source) return '';
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

export default function DashboardProfilePage() {
  const mounted = useMounted();
  const queryClient = useQueryClient();
  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);
  const profile = useVaultStore((s) => s.profile);
  const locale = useVaultStore((s) => s.locale);
  const theme = useVaultStore((s) => s.theme);
  const updateProfile = useVaultStore((s) => s.updateProfile);
  const setLocale = useVaultStore((s) => s.setLocale);
  const setTheme = useVaultStore((s) => s.setTheme);

  const signedIn = mounted && isAuthenticated;

  const [displayName, setDisplayName] = useState('');
  const [saving, setSaving] = useState(false);

  const profileQuery = useQuery({
    queryKey: ['buyer-profile'],
    queryFn: getMyProfile,
    enabled: signedIn,
    staleTime: 30_000,
  });
  const account = profileQuery.data ?? null;

  useEffect(() => {
    if (account) setDisplayName(account.displayName);
  }, [account]);

  const onSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!signedIn || saving) return;
    setSaving(true);
    const res = await updateMyDisplayName(displayName);
    setSaving(false);
    if (!res.ok) {
      toast.error('Profile could not be saved', { description: res.message });
      return;
    }
    const initials = initialsFor(res.displayName, account?.email ?? profile.email);
    updateProfile({ fullName: res.displayName, avatarInitials: initials });
    await queryClient.invalidateQueries({ queryKey: ['buyer-profile'] });
    toast.success('Profile updated');
  };

  const standing = account?.standing ?? 'active';
  const standingMeta = STANDING_META[standing];

  return (
    <DashboardShell
      title="Buyer Profile"
      subtitle="Manage your account details, language, and display theme."
    >
      {!signedIn && (
        <div className="flex items-start gap-3 rounded-xl border border-sv-outline-variant bg-sv-surface-container p-4 text-sm">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-sv-primary" />
          <p className="text-sv-on-surface-variant">
            You are not signed in. Sign in to manage your profile. Language and theme preferences
            remain available below.
          </p>
        </div>
      )}

      {signedIn && standing !== 'active' && (
        <div className="flex items-start gap-3 rounded-xl border border-sv-tertiary/35 bg-sv-tertiary/10 p-4 text-sm">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-sv-tertiary" />
          <p className="text-sv-on-surface">
            <strong className="font-semibold">{standingMeta.label} account.</strong>{' '}
            {standingMeta.description}
          </p>
        </div>
      )}

      <form
        onSubmit={onSave}
        className="space-y-6 rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6"
      >
        {/* Identity */}
        <div className="flex flex-wrap items-center gap-5 border-b border-sv-outline-variant pb-6">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-sv-primary/40 bg-sv-primary-container/20 font-display text-xl font-bold text-sv-primary">
            {signedIn && (profile.avatarInitials || account?.email) ? (
              profile.avatarInitials || initialsFor('', account?.email ?? '')
            ) : (
              <User className="h-7 w-7" />
            )}
          </div>
          <div className="space-y-1.5">
            <p className="text-sm font-semibold text-sv-on-surface">
              {signedIn ? account?.displayName || account?.email || profile.email || 'Buyer' : 'Guest'}
            </p>
            <p className="text-xs text-sv-on-surface-variant">
              {signedIn && account
                ? `${account.email} · Member since ${new Date(account.createdAt).toLocaleDateString()}`
                : 'Not signed in'}
            </p>
            {signedIn && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${standingMeta.className}`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                {standingMeta.label}
              </span>
            )}
          </div>
        </div>

        {/* Editable fields */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="prof-name">Display Name</Label>
            <Input
              id="prof-name"
              placeholder="Your display name"
              disabled={!signedIn || profileQuery.isPending}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={60}
            />
            <p className="text-[11px] text-sv-on-surface-variant">
              2–60 characters. Shown on your support tickets and reviews.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prof-email">Email Address</Label>
            <Input
              id="prof-email"
              value={signedIn ? account?.email ?? profile.email : ''}
              placeholder="Not signed in"
              readOnly
              disabled
            />
            <p className="text-[11px] text-sv-on-surface-variant">
              Email changes are managed from Account Settings.
            </p>
          </div>
        </div>

        {/* Language & Theme Preferences */}
        <div className="grid grid-cols-1 gap-6 border-t border-sv-outline-variant pt-6 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Language Preference</Label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { code: 'en', label: 'English' },
                  { code: 'zh', label: '中文' },
                  { code: 'vi', label: 'Tiếng Việt' },
                ] as { code: Locale; label: string }[]
              ).map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => {
                    setLocale(l.code);
                    toast.success(`Language switched to ${l.label}`);
                  }}
                  className={`cursor-pointer rounded-lg border px-3 py-2 text-xs font-semibold ${
                    locale === l.code
                      ? 'border-sv-primary bg-sv-primary-container/20 text-sv-primary'
                      : 'border-sv-outline-variant bg-sv-surface-lowest text-sv-on-surface-variant'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Theme Preference</Label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'dark', label: 'Dark', icon: Moon },
                  { id: 'light', label: 'Light', icon: Sun },
                  { id: 'system', label: 'System', icon: Monitor },
                ] as {
                  id: ThemeMode;
                  label: string;
                  icon: React.ComponentType<{ className?: string }>;
                }[]
              ).map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setTheme(t.id);
                      toast.success(`Theme set to ${t.label}`);
                    }}
                    className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold ${
                      theme === t.id
                        ? 'border-sv-primary bg-sv-primary-container/20 text-sv-primary'
                        : 'border-sv-outline-variant bg-sv-surface-lowest text-sv-on-surface-variant'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <Button type="submit" disabled={!signedIn || saving || profileQuery.isPending}>
          <Check className="h-4 w-4" />
          {saving ? 'Saving…' : 'Save Profile Changes'}
        </Button>
      </form>
    </DashboardShell>
  );
}
