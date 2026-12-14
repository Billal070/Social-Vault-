import { createClient } from '@supabase/supabase-js';

/**
 * Server-only privileged client for the private support-attachments bucket.
 * Never import this in a Client Component. Browser uploads are denied by
 * Storage RLS; only authenticated server routes use this after verifying the
 * actor and ticket ownership.
 */
export function createSupabaseServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
