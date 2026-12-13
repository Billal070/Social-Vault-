'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { updatePasswordAfterRecovery, validateNewPassword } from '@/services/auth-service';
import { AuthShell } from '@/components/auth/auth-split-view';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const resetSchema = z
  .object({
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

export default function ResetPasswordPage() {
  const [show, setShow] = useState(false);
  const [ready, setReady] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<{ password: string; confirmPassword: string }>({
    resolver: zodResolver(resetSchema),
  });

  const pwd = watch('password') ?? '';
  const strength =
    (pwd.length >= 8 ? 1 : 0) +
    (/[A-Z]/.test(pwd) ? 1 : 0) +
    (/[0-9]/.test(pwd) ? 1 : 0) +
    (/[^A-Za-z0-9]/.test(pwd) ? 1 : 0);

  useEffect(() => {
    let active = true;
    const init = async () => {
      const supabase = createSupabaseBrowserClient();
      const params = new URLSearchParams(window.location.search);
      const code = params.get('code');
      const errorDescription = params.get('error_description');

      if (errorDescription) {
        if (active) {
          setError('This reset link is invalid or has expired. Request a new one.');
          setReady(true);
        }
        return;
      }

      if (code) {
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
        if (!active) return;
        if (exchangeError) {
          setError('This reset link is invalid or has expired. Request a new one.');
          setReady(true);
          return;
        }
      }

      const { data } = await supabase.auth.getSession();
      if (!active) return;
      setHasSession(Boolean(data.session));
      setReady(true);
    };
    void init();
    return () => {
      active = false;
    };
  }, []);

  const onSubmit = async (values: { password: string; confirmPassword: string }) => {
    setError(null);
    const validation = validateNewPassword(values.password, values.confirmPassword);
    if (validation) {
      setError(validation);
      return;
    }
    setSubmitting(true);
    const res = await updatePasswordAfterRecovery(values.password);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    setSuccess(true);
  };

  return (
    <AuthShell>
      <div className="space-y-6 rounded-2xl border border-sv-outline-variant bg-sv-surface-container p-6 sm:p-8">
        <Link
          href="/auth/sign-in"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-sv-on-surface-variant hover:text-sv-on-surface"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Sign In
        </Link>

        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sv-primary-container/15 text-sv-primary">
          {success ? <CheckCircle2 className="h-5 w-5" /> : <KeyRound className="h-5 w-5" />}
        </div>

        {success ? (
          <div className="space-y-3">
            <h2 className="font-display text-2xl font-bold text-sv-on-surface">
              Password updated
            </h2>
            <p className="text-xs leading-relaxed text-sv-on-surface-variant">
              Your new password is active. Sign in with it on any device.
            </p>
            <Button asChild size="lg" className="w-full">
              <Link href="/auth/sign-in">Continue to Sign In</Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-sv-on-surface">
                Set New Password
              </h2>
              <p className="mt-1 text-xs text-sv-on-surface-variant">
                Choose a strong password (8+ chars, uppercase letter, and number recommended).
              </p>
            </div>

            {ready && !hasSession && (
              <div className="rounded-lg border border-sv-tertiary/40 bg-sv-tertiary-container/15 p-3 text-xs text-sv-on-surface">
                This reset link is invalid or has expired.{' '}
                <Link href="/auth/forgot-password" className="font-semibold text-sv-primary underline">
                  Request a new link
                </Link>
                .
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="reset-pwd">New Password</Label>
              <div className="relative">
                <Input
                  id="reset-pwd"
                  type={show ? 'text' : 'password'}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  className="pr-10"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShow((s) => !s)}
                  aria-label={show ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-sv-on-surface-variant"
                >
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1.5 pt-1">
                {[1, 2, 3, 4].map((level) => (
                  <div
                    key={level}
                    className={`h-1.5 rounded-full transition-colors ${
                      strength >= level
                        ? strength >= 3
                          ? 'bg-sv-secondary'
                          : 'bg-sv-tertiary'
                        : 'bg-sv-surface-high'
                    }`}
                  />
                ))}
              </div>
              {errors.password && (
                <p className="text-xs text-sv-error">{errors.password.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reset-confirm">Confirm New Password</Label>
              <Input
                id="reset-confirm"
                type={show ? 'text' : 'password'}
                placeholder="••••••••"
                autoComplete="new-password"
                {...register('confirmPassword')}
              />
              {errors.confirmPassword && (
                <p className="text-xs text-sv-error">{errors.confirmPassword.message}</p>
              )}
            </div>

            {error && <p className="text-xs text-sv-error">{error}</p>}

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={!ready || !hasSession || submitting}
            >
              {submitting ? 'Updating…' : 'Update Password'}
            </Button>
          </form>
        )}
      </div>
    </AuthShell>
  );
}
