'use client';

import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Camera, Check, Monitor, Moon, Sun } from 'lucide-react';
import { toast } from 'sonner';
import { useVaultStore } from '@/store/use-vault-store';
import type { Locale, ThemeMode } from '@/types';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const profileSchema = z.object({
  fullName: z.string().min(2, 'Full name is required'),
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Use letters, numbers, and underscores only'),
  country: z.string().min(2, 'Country is required'),
  timezone: z.string().min(2, 'Time zone is required'),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export default function DashboardProfilePage() {
  const profile = useVaultStore((s) => s.profile);
  const locale = useVaultStore((s) => s.locale);
  const theme = useVaultStore((s) => s.theme);
  const updateProfile = useVaultStore((s) => s.updateProfile);
  const setLocale = useVaultStore((s) => s.setLocale);
  const setTheme = useVaultStore((s) => s.setTheme);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: profile.fullName,
      username: profile.username,
      country: profile.country,
      timezone: profile.timezone,
    },
  });

  const onSave = (values: ProfileFormValues) => {
    const initials = values.fullName
      .trim()
      .split(/\s+/)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('')
      .slice(0, 2);
    updateProfile({
      ...values,
      avatarInitials: initials || profile.avatarInitials,
    });
    toast.success('Profile preferences saved');
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateProfile({ avatarUrl: reader.result });
        toast.success('Profile picture updated');
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <DashboardShell
      title="Buyer Profile"
      subtitle="Manage your identity, profile picture, region, language, and display theme."
    >
      <form
        onSubmit={form.handleSubmit(onSave)}
        className="rounded-xl border border-sv-outline-variant bg-sv-surface-container p-6 space-y-6"
      >
        {/* Profile Picture */}
        <div className="flex flex-wrap items-center gap-5 border-b border-sv-outline-variant pb-6">
          <div className="relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-sv-primary/40 bg-sv-primary-container/20 font-display text-xl font-bold text-sv-primary">
            {profile.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.avatarUrl}
                alt={profile.fullName}
                className="h-full w-full object-cover"
              />
            ) : (
              profile.avatarInitials
            )}
          </div>
          <div className="space-y-1.5">
            <p className="text-sm font-semibold text-sv-on-surface">{profile.fullName}</p>
            <p className="text-xs text-sv-on-surface-variant">
              Member since {profile.memberSince} · @{profile.username}
            </p>
            <label className="inline-flex items-center gap-1.5 rounded-lg border border-sv-outline-variant bg-sv-surface-low px-3 py-1.5 text-xs font-medium text-sv-on-surface hover:border-sv-primary/40 cursor-pointer">
              <Camera className="h-3.5 w-3.5" />
              Upload Profile Picture
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={handleAvatarUpload}
              />
            </label>
          </div>
        </div>

        {/* Fields */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="prof-name">Full Name</Label>
            <Input id="prof-name" {...form.register('fullName')} />
            {form.formState.errors.fullName && (
              <p className="text-xs text-sv-error">{form.formState.errors.fullName.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prof-user">Username</Label>
            <Input id="prof-user" {...form.register('username')} />
            {form.formState.errors.username && (
              <p className="text-xs text-sv-error">{form.formState.errors.username.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prof-country">Country</Label>
            <select
              id="prof-country"
              {...form.register('country')}
              className="flex h-10 w-full rounded-lg border border-sv-outline-variant bg-sv-surface-lowest px-3 text-sm text-sv-on-surface"
            >
              <option value="United States">United States</option>
              <option value="Singapore">Singapore</option>
              <option value="Vietnam">Vietnam</option>
              <option value="United Kingdom">United Kingdom</option>
              <option value="Germany">Germany</option>
              <option value="Canada">Canada</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prof-tz">Time Zone</Label>
            <select
              id="prof-tz"
              {...form.register('timezone')}
              className="flex h-10 w-full rounded-lg border border-sv-outline-variant bg-sv-surface-lowest px-3 text-sm text-sv-on-surface"
            >
              <option value="America/New_York (UTC-5)">America/New_York (UTC-5)</option>
              <option value="America/Los_Angeles (UTC-8)">America/Los_Angeles (UTC-8)</option>
              <option value="Europe/London (UTC+0)">Europe/London (UTC+0)</option>
              <option value="Asia/Ho_Chi_Minh (UTC+7)">Asia/Ho_Chi_Minh (UTC+7)</option>
              <option value="Asia/Shanghai (UTC+8)">Asia/Shanghai (UTC+8)</option>
            </select>
          </div>
        </div>

        {/* Language & Theme Preferences */}
        <div className="grid grid-cols-1 gap-6 border-t border-sv-outline-variant pt-6 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Language Preference</Label>
            <div className="grid grid-cols-3 gap-2">
              {([
                { code: 'en', label: 'English' },
                { code: 'zh', label: '中文' },
                { code: 'vi', label: 'Tiếng Việt' },
              ] as { code: Locale; label: string }[]).map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => {
                    setLocale(l.code);
                    toast.success(`Language switched to ${l.label}`);
                  }}
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer ${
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
              {([
                { id: 'dark', label: 'Dark', icon: Moon },
                { id: 'light', label: 'Light', icon: Sun },
                { id: 'system', label: 'System', icon: Monitor },
              ] as { id: ThemeMode; label: string; icon: React.ComponentType<{ className?: string }> }[]).map(
                (t) => {
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setTheme(t.id);
                        toast.success(`Theme set to ${t.label}`);
                      }}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer ${
                        theme === t.id
                          ? 'border-sv-primary bg-sv-primary-container/20 text-sv-primary'
                          : 'border-sv-outline-variant bg-sv-surface-lowest text-sv-on-surface-variant'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {t.label}
                    </button>
                  );
                },
              )}
            </div>
          </div>
        </div>

        <Button type="submit">
          <Check className="h-4 w-4" />
          Save Profile Changes
        </Button>
      </form>
    </DashboardShell>
  );
}
