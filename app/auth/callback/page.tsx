'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ShieldAlert } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { sanitizeNextPath } from '@/lib/auth/next';
import { AuthShell } from '@/components/auth/auth-split-view';
import { Button } from '@/components/ui/button';

function friendlyError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('verifier')) {
    return 'Your browser blocked a sign-in cookie. Allow cookies for this site and try again.';
  }
  if (lower.includes('expired') || lower.includes('invalid')) {
    return 'This sign-in link is invalid or has expired. Please start again.';
  }
  return 'We could not complete sign-in. Please try again.';
}

function CallbackInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  // The authorization code can only be exchanged once, so run exactly once
  // even if React re-renders or re-runs the effect.
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    let active = true;

    const finish = async () => {
      const supabase = createSupabaseBrowserClient();
      const next = sanitizeNextPath(searchParams.get('next'));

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
        // Some configurations return tokens in the URL fragment instead of
        // a code; give the client a moment to pick those up.
        if (window.location.hash.includes('access_token')) {
          const { data } = await supabase.auth.getSession();
          if (!active) return;
          if (data.session) {
            router.replace(next);
            return;
          }
        }
        if (active) setError('Missing authorization code. Please start sign-in again.');
        return;
      }

      const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
      if (!active) return;

      if (exchangeError) {
        // A parallel exchange or an already-used code may still leave a valid
        // session behind; prefer continuing over showing a false failure.
        const { data } = await supabase.auth.getSession();
        if (!active) return;
        if (data.session) {
          router.replace(next);
          return;
        }
        console.error('[auth/callback] code exchange failed', exchangeError.message);
        setError(friendlyError(exchangeError.message));
        return;
      }

      router.replace(next);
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
