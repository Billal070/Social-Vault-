'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import { requestPasswordReset } from '@/services/auth-service';
import { AuthShell } from '@/components/auth/auth-split-view';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const forgotSchema = z.object({
  email: z.string().email('Enter a valid email address'),
});

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<{ email: string }>({
    resolver: zodResolver(forgotSchema),
  });

  const onSubmit = async (values: { email: string }) => {
    setServerError(null);
    setSubmitting(true);
    const res = await requestPasswordReset(values.email);
    setSubmitting(false);
    if (!res.ok) {
      setServerError(res.message);
      return;
    }
    setSent(true);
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
          {sent ? <CheckCircle2 className="h-5 w-5" /> : <Mail className="h-5 w-5" />}
        </div>

        {sent ? (
          <div className="space-y-3">
            <h2 className="font-display text-2xl font-bold text-sv-on-surface">
              Check your email
            </h2>
            <p className="text-xs leading-relaxed text-sv-on-surface-variant">
              If an account exists for that address, we sent a password reset link. Open the link
              on this device to choose a new password.
            </p>
            <Button asChild variant="outline" size="lg" className="w-full">
              <Link href="/auth/sign-in">Back to Sign In</Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-sv-on-surface">
                Forgot Password
              </h2>
              <p className="mt-1 text-xs text-sv-on-surface-variant">
                Enter your account email and we will send you a reset link.
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="forgot-email">Account Email</Label>
              <Input
                id="forgot-email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                {...register('email')}
              />
              {errors.email && <p className="text-xs text-sv-error">{errors.email.message}</p>}
            </div>
            {serverError && <p className="text-xs text-sv-error">{serverError}</p>}
            <Button type="submit" size="lg" className="w-full" disabled={submitting}>
              {submitting ? 'Sending…' : 'Send Reset Link'}
            </Button>
          </form>
        )}
      </div>
    </AuthShell>
  );
}
