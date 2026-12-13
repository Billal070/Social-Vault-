'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  FileSpreadsheet,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/controls';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { sanitizeNextPath } from '@/lib/auth/next';

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.3-.4-3.5z"
      />
    </svg>
  );
}

const signInSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const registerSchema = z
  .object({
    fullName: z.string().min(2, 'Enter your full name'),
    email: z.string().email('Enter a valid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(8, 'Please confirm your password'),
    acceptTerms: z.boolean().refine((v) => v === true, {
      message: 'You must accept the Buyer Terms & Privacy Policy',
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

type SignInFormValues = z.infer<typeof signInSchema>;
type RegisterFormValues = z.infer<typeof registerSchema>;

export function AuthShell({ children }: { children: React.ReactNode }) {
  const features = [
    { icon: Wallet, title: 'USD Wallet', desc: 'Instant balance & escrow' },
    { icon: ShieldCheck, title: 'Crypto Verification', desc: 'On-chain deposit tracking' },
    { icon: FileSpreadsheet, title: 'XLSX Delivery', desc: 'Encrypted vault downloads' },
  ];

  return (
    <div className="relative flex min-h-screen w-full flex-col bg-sv-surface">
      {/* Soft brand glow behind the hero */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.18),transparent_65%)]"
      />

      <header className="relative z-10 flex items-center justify-between px-5 py-4 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sv-primary-container text-sv-on-primary-container shadow-sm">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-sv-on-surface">
            Social Vault
          </span>
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-sv-on-surface-variant hover:text-sv-on-surface"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Marketplace
        </Link>
      </header>

      <main className="relative z-10 flex flex-1 flex-col items-center px-4 pb-14 pt-4 sm:pt-8">
        <div className="w-full max-w-md">
          <div className="text-center">
            <span className="inline-flex items-center rounded-full border border-sv-primary/30 bg-sv-primary-container/15 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-sv-primary">
              Buyer Vault Portal
            </span>
            <h1 className="mt-4 font-display text-3xl font-bold leading-tight tracking-tight text-sv-on-surface sm:text-[2rem]">
              High-trust digital marketplace for verified assets.
            </h1>
          </div>

          <div className="mt-8">{children}</div>

          <div className="mt-8 grid grid-cols-1 gap-3 border-t border-sv-outline-variant pt-6 sm:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.title} className="flex items-start gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sv-outline-variant bg-sv-surface-container text-sv-primary">
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-sv-on-surface">{feature.title}</p>
                    <p className="text-[11px] leading-snug text-sv-on-surface-variant">
                      {feature.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="mt-8 text-center text-[11px] text-sv-on-surface-variant">
            © {new Date().getFullYear()} Social Vault · Digital Marketplace · Currency: USD ($)
          </p>
        </div>
      </main>
    </div>
  );
}

export function AuthSplitView({ defaultMode }: { defaultMode: 'sign-in' | 'register' }) {
  const router = useRouter();
  const [mode, setMode] = useState<'sign-in' | 'register'>(defaultMode);
  const [showPassword, setShowPassword] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);

  const signInForm = useForm<SignInFormValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const registerForm = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      acceptTerms: false,
    },
  });

  const nextDestination = () => {
    if (typeof window === 'undefined') return '/dashboard';
    return sanitizeNextPath(new URLSearchParams(window.location.search).get('next'));
  };

  const onGoogle = async () => {
    if (oauthLoading) return;
    setOauthLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
            nextDestination(),
          )}`,
        },
      });
      if (error) {
        toast.error(error.message);
        setOauthLoading(false);
      }
      // On success Supabase redirects to Google, so the loading state stays on.
    } catch {
      toast.error('Google sign-in is temporarily unavailable. Please try again.');
      setOauthLoading(false);
    }
  };

  const onSignIn = async (values: SignInFormValues) => {
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success('Signed in successfully.');
      router.push(nextDestination());
    } catch {
      toast.error('Sign-in is temporarily unavailable. Please try again.');
    }
  };

  const onRegister = async (values: RegisterFormValues) => {
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,
        options: { data: { display_name: values.fullName } },
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      if (data.session) {
        toast.success('Account created.');
        router.push(nextDestination());
      } else {
        toast.success('Account created. Check your email to confirm your address.');
        const next = nextDestination();
        router.push(
          next === '/dashboard' ? '/auth/sign-in' : `/auth/sign-in?next=${encodeURIComponent(next)}`,
        );
      }
    } catch {
      toast.error('Registration is temporarily unavailable. Please try again.');
    }
  };

  return (
    <AuthShell>
      <div className="rounded-2xl border border-sv-outline-variant bg-sv-surface-container p-6 sm:p-8 space-y-6">
        {/* Mode Switcher */}
        <div className="grid grid-cols-2 rounded-xl border border-sv-outline-variant bg-sv-surface-lowest p-1">
          <button
            type="button"
            onClick={() => setMode('sign-in')}
            className={`rounded-lg py-2 text-sm font-semibold transition-colors cursor-pointer ${
              mode === 'sign-in'
                ? 'bg-sv-primary-container text-sv-on-primary-container shadow-sm'
                : 'text-sv-on-surface-variant hover:text-sv-on-surface'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`rounded-lg py-2 text-sm font-semibold transition-colors cursor-pointer ${
              mode === 'register'
                ? 'bg-sv-primary-container text-sv-on-primary-container shadow-sm'
                : 'text-sv-on-surface-variant hover:text-sv-on-surface'
            }`}
          >
            Create Account
          </button>
        </div>

        <div className="space-y-4">
          <button
            type="button"
            onClick={onGoogle}
            disabled={oauthLoading}
            className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-sv-outline-variant bg-sv-surface-lowest px-4 py-2.5 text-sm font-semibold text-sv-on-surface transition-colors hover:bg-sv-surface-low disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            {oauthLoading ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-sv-outline-variant border-t-sv-primary" />
            ) : (
              <GoogleIcon className="h-4 w-4" />
            )}
            {oauthLoading ? 'Connecting to Google…' : 'Continue with Google'}
          </button>

          <p className="text-center text-[11px] text-sv-on-surface-variant">
            By continuing, you agree to our{' '}
            <Link href="/terms" className="font-medium text-sv-primary hover:underline">
              Terms
            </Link>{' '}
            &amp;{' '}
            <Link href="/privacy" className="font-medium text-sv-primary hover:underline">
              Privacy Policy
            </Link>
            .
          </p>

          <div className="flex items-center gap-3">
            <span className="h-px flex-1 bg-sv-outline-variant" />
            <span className="text-[11px] font-medium uppercase tracking-wider text-sv-on-surface-variant">
              or continue with email
            </span>
            <span className="h-px flex-1 bg-sv-outline-variant" />
          </div>
        </div>

        {mode === 'sign-in' ? (
          <form onSubmit={signInForm.handleSubmit(onSignIn)} className="space-y-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-sv-on-surface">
                Welcome back
              </h2>
              <p className="mt-1 text-xs text-sv-on-surface-variant">
                Access your USD wallet, orders, and .XLSX delivery vault.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="signin-email">Email Address</Label>
              <Input
                id="signin-email"
                type="email"
                placeholder="you@example.com"
                {...signInForm.register('email')}
              />
              {signInForm.formState.errors.email && (
                <p className="text-xs text-sv-error">
                  {signInForm.formState.errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="signin-password">Password</Label>
                <Link
                  href="/auth/forgot-password"
                  className="text-xs font-medium text-sv-primary hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Input
                  id="signin-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  className="pr-10"
                  {...signInForm.register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-sv-on-surface-variant hover:text-sv-on-surface cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {signInForm.formState.errors.password && (
                <p className="text-xs text-sv-error">
                  {signInForm.formState.errors.password.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={signInForm.formState.isSubmitting}
            >
              {signInForm.formState.isSubmitting ? 'Signing In…' : 'Sign In to Vault'}
              <ArrowRight className="h-4 w-4" />
            </Button>

            <p className="text-center text-xs text-sv-on-surface-variant">
              New to Social Vault?{' '}
              <button
                type="button"
                onClick={() => setMode('register')}
                className="font-semibold text-sv-primary hover:underline cursor-pointer"
              >
                Create buyer account
              </button>
            </p>
          </form>
        ) : (
          <form onSubmit={registerForm.handleSubmit(onRegister)} className="space-y-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-sv-on-surface">
                Create Buyer Account
              </h2>
              <p className="mt-1 text-xs text-sv-on-surface-variant">
                Create a private account to manage your wallet, orders, and downloads.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reg-name">Full Name</Label>
              <Input
                id="reg-name"
                placeholder="Your full name"
                {...registerForm.register('fullName')}
              />
              {registerForm.formState.errors.fullName && (
                <p className="text-xs text-sv-error">
                  {registerForm.formState.errors.fullName.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reg-email">Email Address</Label>
              <Input
                id="reg-email"
                type="email"
                placeholder="you@example.com"
                {...registerForm.register('email')}
              />
              {registerForm.formState.errors.email && (
                <p className="text-xs text-sv-error">
                  {registerForm.formState.errors.email.message}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="reg-pass">Password</Label>
                <Input
                  id="reg-pass"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Min 8 chars"
                  {...registerForm.register('password')}
                />
                {registerForm.formState.errors.password && (
                  <p className="text-xs text-sv-error">
                    {registerForm.formState.errors.password.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reg-confirm">Confirm Password</Label>
                <Input
                  id="reg-confirm"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Repeat password"
                  {...registerForm.register('confirmPassword')}
                />
                {registerForm.formState.errors.confirmPassword && (
                  <p className="text-xs text-sv-error">
                    {registerForm.formState.errors.confirmPassword.message}
                  </p>
                )}
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-sv-on-surface-variant">
              <Checkbox
                checked={!!registerForm.watch('acceptTerms')}
                onCheckedChange={(v) =>
                  registerForm.setValue('acceptTerms', v === true, { shouldValidate: true })
                }
                className="mt-0.5"
              />
              <span>
                I accept Social Vault&apos;s Digital Delivery Terms &amp; Privacy Policy.
              </span>
            </label>
            {registerForm.formState.errors.acceptTerms && (
              <p className="text-xs text-sv-error">
                {registerForm.formState.errors.acceptTerms.message}
              </p>
            )}

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={registerForm.formState.isSubmitting}
            >
              {registerForm.formState.isSubmitting ? 'Creating Account…' : 'Create Buyer Account'}
              <ArrowRight className="h-4 w-4" />
            </Button>

            <p className="text-center text-xs text-sv-on-surface-variant">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => setMode('sign-in')}
                className="font-semibold text-sv-primary hover:underline cursor-pointer"
              >
                Sign in
              </button>
            </p>
          </form>
        )}
      </div>
    </AuthShell>
  );
}
