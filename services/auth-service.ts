import { createSupabaseBrowserClient } from '@/lib/supabase/client';

/**
 * Buyer account-security actions backed by Supabase Auth.
 * Password changes always re-verify the current password first.
 */

export type ActionResult = { ok: true } | { ok: false; message: string };

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 72;

export function validateNewPassword(
  newPassword: string,
  confirmPassword: string,
): string | null {
  if (newPassword.length < PASSWORD_MIN_LENGTH) {
    return `New password must be at least ${PASSWORD_MIN_LENGTH} characters.`;
  }
  if (newPassword.length > PASSWORD_MAX_LENGTH) {
    return `New password must be ${PASSWORD_MAX_LENGTH} characters or fewer.`;
  }
  if (newPassword !== confirmPassword) {
    return 'New passwords do not match.';
  }
  return null;
}

export async function changePassword(
  currentPassword: string,
  newPassword: string,
): Promise<ActionResult> {
  const supabase = createSupabaseBrowserClient();
  const { data: userData } = await supabase.auth.getUser();
  const email = userData.user?.email;
  if (!email) {
    return { ok: false, message: 'Please sign in again to change your password.' };
  }

  // Re-authenticate so a borrowed session cannot silently change the password.
  const { error: verifyError } = await supabase.auth.signInWithPassword({
    email,
    password: currentPassword,
  });
  if (verifyError) {
    return { ok: false, message: 'Current password is incorrect.' };
  }

  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) {
    return { ok: false, message: error.message };
  }
  return { ok: true };
}

export async function signOutOtherSessions(): Promise<ActionResult> {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.auth.signOut({ scope: 'others' });
  if (error) {
    return { ok: false, message: error.message };
  }
  return { ok: true };
}

export async function requestPasswordReset(email: string): Promise<ActionResult> {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${window.location.origin}/auth/reset-password`,
  });
  if (error) {
    return { ok: false, message: error.message };
  }
  return { ok: true };
}

export async function updatePasswordAfterRecovery(newPassword: string): Promise<ActionResult> {
  const supabase = createSupabaseBrowserClient();
  const { data } = await supabase.auth.getSession();
  if (!data.session) {
    return {
      ok: false,
      message: 'This reset link is invalid or has expired. Request a new one.',
    };
  }
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) {
    return { ok: false, message: error.message };
  }
  return { ok: true };
}

export interface CurrentSessionInfo {
  email: string;
  userId: string;
  lastSignInAt: string | null;
  expiresAt: number | null;
}

export async function getCurrentSessionInfo(): Promise<CurrentSessionInfo | null> {
  const supabase = createSupabaseBrowserClient();
  const { data } = await supabase.auth.getSession();
  const session = data.session;
  if (!session) return null;
  return {
    email: session.user.email ?? '',
    userId: session.user.id,
    lastSignInAt: session.user.last_sign_in_at ?? null,
    expiresAt: session.expires_at ?? null,
  };
}
