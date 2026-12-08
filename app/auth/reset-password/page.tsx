'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, CheckCircle2, Eye, EyeOff, KeyRound } from 'lucide-react';
import { toast } from 'sonner';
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
  const [done, setDone] = useState(false);
  const [show, setShow] = useState(false);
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

  const onSubmit = () => {
    setDone(true);
    toast.success('Password updated (Simulated)');
  };

  return (
    <AuthShell>
      <div className="rounded-2xl border border-sv-outline-variant bg-sv-surface-container p-6 sm:p-8 space-y-6">
        {done ? (
          <div className="space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sv-secondary/15 text-sv-secondary">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h2 className="font-display text-2xl font-bold text-sv-on-surface">
              Password Updated
            </h2>
            <p className="text-sm text-sv-on-surface-variant">
              Your simulated buyer credentials have been reset. Sign in to continue to your vault.
            </p>
            <Button asChild size="lg" className="w-full">
              <Link href="/auth/sign-in">
                Continue to Sign In
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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
                {...register('confirmPassword')}
              />
              {errors.confirmPassword && (
                <p className="text-xs text-sv-error">{errors.confirmPassword.message}</p>
              )}
            </div>

            <Button type="submit" size="lg" className="w-full">
              Update Password
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        )}
      </div>
    </AuthShell>
  );
}
