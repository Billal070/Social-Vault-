import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { dispatchOrderFulfillment } from '@/lib/server/fulfillment-dispatch';

export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store, max-age=0' } as const;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Kicks the existing Admin fulfillment worker for one order.
 *
 * Called by the checkout success handler. It is intentionally best-effort: a
 * failed dispatch never invalidates the committed checkout, because the
 * durable outbox job remains and the scheduled sweep retries it.
 */
export async function POST(req: NextRequest) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: 'BACKEND_NOT_CONNECTED', message: 'Supabase is not configured.' },
      { status: 503, headers: NO_STORE }
    );
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return NextResponse.json(
      { error: 'UNAUTHORIZED', message: 'Sign in to dispatch fulfillment.' },
      { status: 401, headers: NO_STORE }
    );
  }

  const body = (await req.json().catch(() => null)) as { orderId?: unknown } | null;
  const orderId = typeof body?.orderId === 'string' ? body.orderId.trim() : '';

  if (!UUID_PATTERN.test(orderId)) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', message: 'Invalid order id.' },
      { status: 400, headers: NO_STORE }
    );
  }

  // Ownership is verified server-side; the frontend order id is never trusted.
  const { data: order } = await supabase
    .from('orders')
    .select('id')
    .eq('id', orderId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (!order) {
    return NextResponse.json(
      { error: 'NOT_FOUND', message: 'Order not found.' },
      { status: 404, headers: NO_STORE }
    );
  }

  const adminUrl = process.env.ADMIN_APP_URL?.trim();
  const secret = process.env.INTERNAL_FULFILLMENT_SECRET?.trim();

  if (!adminUrl || !secret) {
    return NextResponse.json(
      {
        ok: true,
        dispatched: false,
        queued: true,
        message: 'Fulfillment is queued; automatic dispatch is not configured.',
      },
      { status: 202, headers: NO_STORE }
    );
  }

  const result = await dispatchOrderFulfillment({ adminUrl, secret, orderId });

  return NextResponse.json(
    {
      ok: true,
      dispatched: result.dispatched,
      queued: !result.dispatched,
      message: result.message,
    },
    { status: result.dispatched ? 200 : 202, headers: NO_STORE }
  );
}
