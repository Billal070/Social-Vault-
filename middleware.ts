import { NextResponse, type NextRequest } from 'next/server';

/**
 * Central maintenance gate for the Buyer website.
 *
 * When Maintenance Mode is ON every page request is rewritten to the
 * standalone /maintenance notice and Buyer-initiated write APIs return 503.
 * The Admin application, internal service APIs, auth and delivery downloads
 * are never affected. Any config failure fails open so a temporary database
 * error cannot lock the storefront.
 */

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const CACHE_TTL_MS = 5_000;
const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const WRITE_ALLOWLIST = ['/api/internal/', '/api/auth/', '/api/orders/dispatch'];

let cached: { enabled: boolean; expiresAt: number } | null = null;

async function isMaintenanceEnabled(): Promise<boolean> {
  if (cached && cached.expiresAt > Date.now()) return cached.enabled;
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return false;

  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_public_maintenance_config`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
      body: '{}',
      cache: 'no-store',
      signal: AbortSignal.timeout(2_000),
    });
    if (!response.ok) return false;
    const data = (await response.json()) as { enabled?: boolean } | null;
    const enabled = data?.enabled === true;
    cached = { enabled, expiresAt: Date.now() + CACHE_TTL_MS };
    return enabled;
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === '/maintenance') return NextResponse.next();

  if (pathname.startsWith('/api/')) {
    if (!WRITE_METHODS.has(request.method)) return NextResponse.next();
    if (WRITE_ALLOWLIST.some((prefix) => pathname.startsWith(prefix))) {
      return NextResponse.next();
    }
    if (await isMaintenanceEnabled()) {
      return NextResponse.json(
        {
          error: 'MAINTENANCE',
          message: 'The Social Vault storefront is under maintenance. Please try again later.',
        },
        { status: 503 }
      );
    }
    return NextResponse.next();
  }

  if (!(await isMaintenanceEnabled())) return NextResponse.next();
  return NextResponse.rewrite(new URL('/maintenance', request.url));
}

export const config = {
  matcher: ['/((?!_next/|favicon.ico|images/|icon.svg).*)'],
};
