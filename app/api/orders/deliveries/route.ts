import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { buildBuyerDeliveries } from '@/lib/platform-deliveries';

export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store, max-age=0' } as const;

/**
 * Buyer-only delivery listing.
 *
 * Authorization is the cookie-bound Supabase session; every query also runs
 * under RLS and is explicitly scoped to the authenticated buyer's orders.
 * Storage paths and credentials are never returned.
 */
export async function GET() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: 'BACKEND_NOT_CONNECTED', message: 'Supabase is not configured.' },
      { status: 503, headers: NO_STORE },
    );
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return NextResponse.json(
      { error: 'UNAUTHORIZED', message: 'Sign in to view your deliveries.' },
      { status: 401, headers: NO_STORE },
    );
  }

  const { data: orders, error: ordersError } = await supabase
    .from('orders')
    .select('id, reference, created_at, total_usd_cents, fulfillment_status')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(50);

  if (ordersError) {
    return NextResponse.json(
      { error: 'DB_ERROR', message: 'Unable to load your orders.' },
      { status: 500, headers: NO_STORE },
    );
  }

  const orderRows = orders ?? [];
  const orderIds = orderRows.map((order) => order.id as string);
  if (orderIds.length === 0) {
    return NextResponse.json({ items: [] }, { headers: NO_STORE });
  }

  const [itemsRes, childrenRes, filesRes] = await Promise.all([
    supabase
      .from('order_items')
      .select('id, order_id, product_id, product_title_snapshot, quantity, child_order_id')
      .in('order_id', orderIds),
    supabase
      .from('platform_child_orders')
      .select('id, parent_order_id, platform, reference, delivery_status, delivered_at')
      .in('parent_order_id', orderIds),
    supabase
      .from('private_delivery_files')
      .select(
        'id, order_id, child_order_id, delivery_type_id, file_name, size_bytes, created_at, revoked_at, expires_at',
      )
      .in('order_id', orderIds),
  ]);

  if (itemsRes.error || childrenRes.error || filesRes.error) {
    return NextResponse.json(
      { error: 'DB_ERROR', message: 'Unable to load your delivery files.' },
      { status: 500, headers: NO_STORE },
    );
  }

  const items = itemsRes.data ?? [];
  const productIds = [...new Set(items.map((item) => item.product_id as string))];

  const { data: products } = productIds.length
    ? await supabase.from('products').select('id, delivery_type_id').in('id', productIds)
    : { data: [] };

  const mapped = buildBuyerDeliveries({
    orders: orderRows.map((order) => ({
      id: order.id as string,
      reference: order.reference as string,
      created_at: order.created_at as string,
      total_usd_cents: Number(order.total_usd_cents),
      fulfillment_status: order.fulfillment_status as string,
    })),
    items: items.map((item) => ({
      id: item.id as string,
      order_id: item.order_id as string,
      product_id: item.product_id as string,
      product_title_snapshot: item.product_title_snapshot as string,
      quantity: Number(item.quantity),
      child_order_id: (item.child_order_id as string | null) ?? null,
    })),
    children: (childrenRes.data ?? []).map((child) => ({
      id: child.id as string,
      parent_order_id: child.parent_order_id as string,
      platform: child.platform as string,
      reference: child.reference as string,
      delivery_status: child.delivery_status as string,
      delivered_at: (child.delivered_at as string | null) ?? null,
    })),
    files: (filesRes.data ?? []).map((file) => ({
      id: file.id as string,
      order_id: file.order_id as string,
      child_order_id: (file.child_order_id as string | null) ?? null,
      delivery_type_id: (file.delivery_type_id as string | null) ?? null,
      file_name: file.file_name as string,
      size_bytes: Number(file.size_bytes),
      created_at: file.created_at as string,
      revoked_at: (file.revoked_at as string | null) ?? null,
      expires_at: (file.expires_at as string | null) ?? null,
    })),
    products: (products ?? []).map((product) => ({
      id: product.id as string,
      delivery_type_id: (product.delivery_type_id as string | null) ?? null,
    })),
  });

  return NextResponse.json({ items: mapped }, { headers: NO_STORE });
}
