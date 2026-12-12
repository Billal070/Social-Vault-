'use client';

import { useEffect } from 'react';

import { createSupabaseBrowserClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { useVaultStore } from '@/store/use-vault-store';

function initialsFor(name: string, email: string): string {
  const source = name.trim() || email.trim();
  if (!source) return '';
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

/**
 * Keeps the persisted Zustand UI state in sync with the Supabase Auth session.
 * Auth state itself is never persisted.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const setAuth = useVaultStore((s) => s.setAuth);
  const clearAuth = useVaultStore((s) => s.clearAuth);
  const updateProfile = useVaultStore((s) => s.updateProfile);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createSupabaseBrowserClient();
    let active = true;

    const sync = async (user: { id: string; email?: string | null } | null) => {
      if (!active) return;
      if (!user) {
        clearAuth();
        return;
      }

      setAuth(user.id, user.email ?? '');

      const { data } = await supabase
        .from('profiles')
        .select('display_name, email')
        .eq('id', user.id)
        .maybeSingle();

      if (!active || !data) return;
      const displayName = (data.display_name as string) ?? '';
      const email = (data.email as string) ?? user.email ?? '';
      updateProfile({
        fullName: displayName,
        email,
        avatarInitials: initialsFor(displayName, email),
      });
    };

    void supabase.auth.getUser().then(({ data }) => sync(data.user));

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        void sync(session?.user ?? null);
      },
    );

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, [clearAuth, setAuth, updateProfile]);

  return <>{children}</>;
}
