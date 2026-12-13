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
  Lock,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/controls';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';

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
  return (
    <div className="flex min-h-screen w-full flex-col bg-sv-surface lg:flex-row">
      {/* Left 45% Dark Vault Brand Panel */}
      <aside className="vault-grid-pattern relative flex flex-col justify-between border-b border-sv-outline-variant bg-sv-surface-lowest px-6 py-10 lg:w-[45%] lg:border-b-0 lg:border-r lg:px-12 lg:py-12">
        <div className="space-y-8">
          <div className="flex items-center justify-between">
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
          </div>

          <div className="max-w-md space-y-3 pt-4">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-sv-primary">
              Buyer Vault Portal
            </p>
            <h1 className="font-display text-3xl font-bold leading-tight tracking-tight text-sv-on-surface sm:text-4xl">
              High-trust digital marketplace for verified assets.
            </h1>
            <p className="text-sm leading-relaxed text-sv-on-surface-variant">
              Manage your USD wallet balance, track cryptocurrency deposits, and access all your
              purchased orders and downloads from one account.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            {[
              {
                icon: Wallet,
                title: 'USD Wallet Balance',
                desc: 'Top up your account in USD and check out smoothly across the catalog.',
                accent: 'text-sv-secondary bg-sv-secondary/15',
              },
              {
                icon: Lock,
                title: 'Clear Deposit Tracking',
                desc: 'Submit your transaction reference and monitor every deposit status clearly.',
                accent: 'text-sv-primary bg-sv-primary-container/15',
              },
              {
                icon: FileSpreadsheet,
                title: 'Organized Order Downloads',
                desc: 'Review purchase history and download your order files whenever you need them.',
                accent: 'text-sv-secondary bg-sv-secondary/15',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3.5 rounded-xl border border-sv-outline-variant bg-sv-surface-container/80 p-4"
                >
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${item.accent}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-sv-on-surface">{item.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-sv-on-surface-variant">
                      {item.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="mt-10 text-xs text-sv-on-surface-variant">
          © {new Date().getFullYear()} Social Vault · Digital Marketplace · Currency: USD ($)
        </p>
      </aside>

      {/* Right 55% Auth Form Surface */}
      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8 lg:w-[55%]">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}

export function AuthSplitView({ defaultMode }: { defaultMode: 'sign-in' | 'register' }) {
  const router = useRouter();
  const [mode, setMode] = useState<'sign-in' | 'register'>(defaultMode);
  const [showPassword, setShowPassword] = useState(false);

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
    const next = new URLSearchParams(window.location.search).get('next');
    if (!next || !next.startsWith('/') || next.startsWith('//')) return '/dashboard';
    return next;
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
        router.push('/auth/sign-in');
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
