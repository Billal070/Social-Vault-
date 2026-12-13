import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';

/**
 * Cookie-bound Supabase client for Buyer API route handlers.
 *
 * It carries only the public anon key plus the Buyer's own session cookies, so
 * every query and signed URL stays subject to RLS. Service-role credentials are
 * never used in the Buyer website.
 */
export async function createSupabaseServerClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  const cookieStore = await cookies();

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Route handlers can set cookies; server components cannot. Reads
          // still work when a refresh cannot be persisted here.
        }
      },
    },
  });
}
