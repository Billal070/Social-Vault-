'use client';

import React from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Info, Mail } from 'lucide-react';
import { AuthShell } from '@/components/auth/auth-split-view';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const forgotSchema = z.object({
  email: z.string().email('Enter a valid email address'),
});

export default function ForgotPasswordPage() {
  const {
    register,
    formState: { errors },
  } = useForm<{ email: string }>({
    resolver: zodResolver(forgotSchema),
  });

  return (
    <AuthShell>
      <div className="rounded-2xl border border-sv-outline-variant bg-sv-surface-container p-6 sm:p-8 space-y-6">
        <Link
          href="/auth/sign-in"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-sv-on-surface-variant hover:text-sv-on-surface"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Sign In
        </Link>

        <div className="flex items-start gap-2.5 rounded-xl border border-sv-outline-variant bg-sv-surface-low p-3.5 text-xs text-sv-on-surface-variant">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-sv-primary" />
          <span>
            Password recovery is not yet available because customer account authentication is not
            currently enabled.
          </span>
        </div>

        <form onSubmit={(e) => e.preventDefault()} className="space-y-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sv-primary-container/15 text-sv-primary">
            <Mail className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-bold text-sv-on-surface">
              Forgot Password
            </h2>
            <p className="mt-1 text-xs text-sv-on-surface-variant">
              Enter your account email address to request password reset instructions once account
              services are enabled.
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="forgot-email">Account Email</Label>
            <Input
              id="forgot-email"
              type="email"
              placeholder="you@example.com"
              disabled
              {...register('email')}
            />
            {errors.email && <p className="text-xs text-sv-error">{errors.email.message}</p>}
          </div>
          <Button type="submit" size="lg" className="w-full" disabled>
            Password Recovery Unavailable
          </Button>
        </form>
      </div>
    </AuthShell>
  );
}
