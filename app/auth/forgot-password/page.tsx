'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, ArrowRight, CheckCircle2, Mail } from 'lucide-react';
import { toast } from 'sonner';
import { AuthShell } from '@/components/auth/auth-split-view';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const forgotSchema = z.object({
  email: z.string().email('Enter a valid email address'),
});

export default function ForgotPasswordPage() {
  const [sentEmail, setSentEmail] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<{ email: string }>({
    resolver: zodResolver(forgotSchema),
  });

  const onSubmit = (values: { email: string }) => {
    setSentEmail(values.email);
    toast.success('Simulated password reset instructions prepared');
  };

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

        {sentEmail ? (
          <div className="space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sv-secondary/15 text-sv-secondary">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h2 className="font-display text-2xl font-bold text-sv-on-surface">
              Reset Link Ready
            </h2>
            <p className="text-sm leading-relaxed text-sv-on-surface-variant">
              In a live deployment, a reset link would be sent to{' '}
              <span className="font-semibold text-sv-on-surface">{sentEmail}</span>. For this
              frontend simulation, continue directly to the Password Reset screen below.
            </p>
            <Button asChild size="lg" className="w-full">
              <Link href="/auth/reset-password">
                Open Password Reset Form
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sv-primary-container/15 text-sv-primary">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-sv-on-surface">
                Forgot Password
              </h2>
              <p className="mt-1 text-xs text-sv-on-surface-variant">
                Enter your buyer account email to generate a simulated password reset flow.
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="forgot-email">Account Email</Label>
              <Input
                id="forgot-email"
                type="email"
                placeholder="alex.mercer@vaultbuyer.demo"
                {...register('email')}
              />
              {errors.email && <p className="text-xs text-sv-error">{errors.email.message}</p>}
            </div>
            <Button type="submit" size="lg" className="w-full">
              Send Reset Instructions
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        )}
      </div>
    </AuthShell>
  );
}
