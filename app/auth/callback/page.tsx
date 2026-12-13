'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ShieldAlert } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { sanitizeNextPath } from '@/lib/auth/next';
import { AuthShell } from '@/components/auth/auth-split-view';
import { Button } from '@/components/ui/button';

function CallbackInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const finish = async () => {
      const supabase = createSupabaseBrowserClient();

      const errorParam =
        searchParams.get('error_description') ?? searchParams.get('error') ?? null;
      if (errorParam) {
        if (active) {
          setError('Google sign-in was cancelled or could not be completed. Please try again.');
        }
        return;
      }

      const code = searchParams.get('code');
      if (!code) {
        if (active) setError('Missing authorization code. Please start sign-in again.');
        return;
      }

      const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
      if (!active) return;
      if (exchangeError) {
        setError('We could not complete sign-in. Please try again.');
        return;
      }

      router.replace(sanitizeNextPath(searchParams.get('next')));
    };

    void finish();
    return () => {
      active = false;
    };
  }, [router, searchParams]);

  if (error) {
    return (
      <div className="space-y-4 rounded-2xl border border-sv-outline-variant bg-sv-surface-container p-6 text-center sm:p-8">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-sv-error-container/25 text-sv-error">
          <ShieldAlert className="h-5 w-5" />
        </div>
        <h2 className="font-display text-xl font-bold text-sv-on-surface">Sign-in not completed</h2>
        <p className="text-xs leading-relaxed text-sv-on-surface-variant">{error}</p>
        <Button asChild size="lg" className="w-full">
          <Link href="/auth/sign-in">Back to Sign In</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-2xl border border-sv-outline-variant bg-sv-surface-container p-6 text-center sm:p-8">
      <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-sv-outline-variant border-t-sv-primary" />
      <h2 className="font-display text-xl font-bold text-sv-on-surface">
        Completing secure sign-in…
      </h2>
      <p className="text-xs text-sv-on-surface-variant">
        Verifying your Google account and opening your vault.
      </p>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <AuthShell>
      <Suspense
        fallback={
          <div className="rounded-2xl border border-sv-outline-variant bg-sv-surface-container p-8 text-center text-sm text-sv-on-surface-variant">
            Completing secure sign-in…
          </div>
        }
      >
        <CallbackInner />
      </Suspense>
    </AuthShell>
  );
}
