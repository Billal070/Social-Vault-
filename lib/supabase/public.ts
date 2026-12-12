import { createClient } from '@supabase/supabase-js';

/**
 * Public, cookie-less client for server-side public reads (sitemap, metadata).
 * It carries only the publishable/anon key and is always subject to RLS.
 */
export function createSupabasePublicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
