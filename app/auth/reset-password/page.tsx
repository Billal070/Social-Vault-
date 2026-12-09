'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Eye, EyeOff, Info, KeyRound } from 'lucide-react';
import { AuthShell } from '@/components/auth/auth-split-view';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const resetSchema = z
  .object({
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

export default function ResetPasswordPage() {
  const [show, setShow] = useState(false);
  const {
    register,
    watch,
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
            Password reset is not yet available because customer account authentication is not
            currently enabled.
          </span>
        </div>

        <form onSubmit={(e) => e.preventDefault()} className="space-y-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sv-primary-container/15 text-sv-primary">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-bold text-sv-on-surface">
              Set New Password
            </h2>
            <p className="mt-1 text-xs text-sv-on-surface-variant">
              Choose a strong password (8+ chars, uppercase letter, and number).
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reset-pwd">New Password</Label>
            <div className="relative">
              <Input
                id="reset-pwd"
                type={show ? 'text' : 'password'}
                placeholder="••••••••"
                className="pr-10"
                disabled
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShow((s) => !s)}
                aria-label={show ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-sv-on-surface-variant cursor-pointer"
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
              disabled
              {...register('confirmPassword')}
            />
            {errors.confirmPassword && (
              <p className="text-xs text-sv-error">{errors.confirmPassword.message}</p>
            )}
          </div>

          <Button type="submit" size="lg" className="w-full" disabled>
            Password Reset Unavailable
          </Button>
        </form>
      </div>
    </AuthShell>
  );
}
