import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import type {
  DeliveryFile,
  Order,
  OrderItem,
  OrderTimelineEntry,
  OrderTimelineStage,
} from '@/types';

/**
 * Buyer order data-access layer backed by Supabase.
 *
 * All reads run under the buyer's JWT so RLS guarantees a buyer can only see
 * their own orders, items, and private delivery files. Checkout is executed by
 * the atomic `checkout_create_order` RPC — prices, stock, and wallet debits are
 * validated server-side and the browser never sends trusted totals.
 */

type FulfillmentStatus =
  | 'pending_delivery'
  | 'delivered'
  | 'replaced'
  | 'refunded'
  | 'flagged';

interface DbOrderRow {
  id: string;
  reference: string;
  subtotal_usd_cents: number;
  discount_usd_cents: number;
  total_usd_cents: number;
  fulfillment_status: FulfillmentStatus;
  created_at: string;
}

interface DbOrderItemRow {
  id: string;
  product_id: string;
  product_title_snapshot: string;
  unit_price_usd_cents: number;
  quantity: number;
  refunded_quantity?: number;
  products: { slug: string } | { slug: string }[] | null;
}

interface DbChildOrderRow {
  parent_order_id: string;
  reference: string;
}

interface DbDeliveryFileRow {
  id: string;
  order_id: string;
  storage_bucket: string;
  storage_path: string;
  file_name: string;
  size_bytes: number;
  created_at: string;
}

export interface CheckoutItemInput {
  productId: string;
  quantity: number;
}

export interface CheckoutResult {
  ok: boolean;
  orderId?: string;
  orderReference?: string;
  totalUsdCents?: number;
  message?: string;
}

function firstSlug(row: DbOrderItemRow): string {
  const rel = row.products;
  if (!rel) return '';
  return Array.isArray(rel) ? (rel[0]?.slug ?? '') : rel.slug;
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(2)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function statusCopy(status: FulfillmentStatus): {
  stage: OrderTimelineStage;
  timeline: OrderTimelineEntry[];
} {
  const base: OrderTimelineEntry[] = [
    { stage: 'Order Placed', completed: true, timestamp: undefined, note: 'Order submitted with your USD wallet.' },
    { stage: 'Payment Confirmed', completed: true, timestamp: undefined, note: 'Wallet payment settled instantly.' },
  ];

  const processing: OrderTimelineEntry = {
    stage: 'Processing',
    completed: status !== 'pending_delivery',
    current: status === 'pending_delivery',
    note: 'Preparing your delivery assets.',
  };
  const ready: OrderTimelineEntry = {
    stage: 'Ready for Download',
    completed: status === 'delivered' || status === 'replaced',
    current: false,
    note: 'Delivery file is generated for your order.',
  };

  if (status === 'delivered' || status === 'replaced') {
    return {
      stage: 'Delivered',
      timeline: [
        ...base,
        { ...processing, completed: true, current: false },
        { ...ready, completed: true, current: false },
        { stage: 'Delivered', completed: true, current: true, note: 'Delivery completed.' },
      ],
    };
  }

  if (status === 'flagged') {
    return {
      stage: 'Failed',
      timeline: [
        ...base,
        { ...processing, completed: false, current: false },
        { stage: 'Failed', completed: true, current: true, note: 'Delivery could not be completed. Please contact support.' },
      ],
    };
  }

  if (status === 'refunded') {
    return {
      stage: 'Cancelled',
      timeline: [
        ...base,
        { ...processing, completed: false, current: false },
        { stage: 'Cancelled', completed: true, current: true, note: 'Order refunded to your USD wallet.' },
      ],
    };
  }

  return {
    stage: 'Processing',
    timeline: [...base, processing, ready],
  };
}

function mapOrder(
  row: DbOrderRow,
  items: DbOrderItemRow[],
  files: DbDeliveryFileRow[],
  children: DbChildOrderRow[] = [],
): Order {
  const { stage, timeline } = statusCopy(row.fulfillment_status);
  const isMultiProduct = new Set(items.map((item) => item.product_id)).size > 1;
  const childReference = children[0]?.reference;
  const publicOrderReference =
    !isMultiProduct && childReference ? childReference : row.reference;

  const orderItems: OrderItem[] = items.map((item) => {
    const unitPrice = item.unit_price_usd_cents / 100;
    return {
      productId: item.product_id,
      productSlug: firstSlug(item),
      productName: item.product_title_snapshot,
      variantId: `${item.product_id}-default`,
      variantName: 'Default',
      sku: item.product_id.slice(0, 8).toUpperCase(),
      quantity: item.quantity,
      refundedQuantity: Number(item.refunded_quantity ?? 0),
      unitPrice,
      lineTotal: unitPrice * item.quantity,
      image: '/images/products/vault-xlsx-box.jpg',
    };
  });

  // Every Delivery Type file stays individually downloadable. The legacy
  // single-file shortcut is kept only for older screens.
  const deliveryFiles: DeliveryFile[] = files.map((file) => ({
    id: file.id,
    orderId: orderIdOf(file),
    fileName: file.file_name,
    format: '.xlsx',
    generatedAt: file.created_at,
    fileSize: formatBytes(Number(file.size_bytes)),
    downloadCount: 0,
    sampleRows: [],
    storageBucket: file.storage_bucket,
    storagePath: file.storage_path,
  }));

  return {
    id: row.id,
    transactionRef: publicOrderReference,
    publicOrderReference,
    isMultiProduct,
    createdAt: row.created_at,
    status: stage,
    items: orderItems,
    subtotal: row.subtotal_usd_cents / 100,
    discount: row.discount_usd_cents / 100,
    total: row.total_usd_cents / 100,
    timeline,
    deliveryFile: deliveryFiles.length === 1 ? deliveryFiles[0] : undefined,
    deliveryFiles,
  };
}

function orderIdOf(file: DbDeliveryFileRow): string {
  return file.order_id;
}

export async function checkoutCreateOrder(
  items: CheckoutItemInput[],
  couponCode: string | null,
  idempotencyKey: string,
): Promise<CheckoutResult> {
  const supabase = createSupabaseBrowserClient();

  const { data, error } = await supabase.rpc('checkout_create_order', {
    p_idempotency_key: idempotencyKey,
    p_items: items.map((item) => ({
      product_id: item.productId,
      quantity: item.quantity,
    })),
    p_coupon_code: couponCode,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  const row = (Array.isArray(data) ? data[0] : data) as
    | { order_id: string; order_reference: string; total_usd_cents: number }
    | null;

  if (!row?.order_id) {
    return { ok: false, message: 'Order could not be created. Please try again.' };
  }

  return {
    ok: true,
    orderId: row.order_id,
    orderReference: row.order_reference,
    totalUsdCents: Number(row.total_usd_cents),
  };
}

/**
 * Public Order ID for a just-created checkout: the platform child reference
 * when exactly one distinct product was bought, otherwise the SV Parent
 * reference. Quantity never changes the decision.
 */
export async function getPublicOrderReference(orderId: string): Promise<string | null> {
  const supabase = createSupabaseBrowserClient();

  const { data: items } = await supabase
    .from('order_items')
    .select('product_id')
    .eq('order_id', orderId);

  const distinctProducts = new Set((items ?? []).map((item) => item.product_id as string)).size;

  if (distinctProducts <= 1) {
    const { data: children } = await supabase
      .from('platform_child_orders')
      .select('reference')
      .eq('parent_order_id', orderId)
      .order('reference', { ascending: true })
      .limit(1);
    if (children?.[0]?.reference) return children[0].reference as string;
  }

  const { data: order } = await supabase
    .from('orders')
    .select('reference')
    .eq('id', orderId)
    .maybeSingle();

  return (order?.reference as string | undefined) ?? null;
}

const ORDER_SELECT = `
  id, reference, subtotal_usd_cents, discount_usd_cents, total_usd_cents,
  fulfillment_status, created_at,
  order_items (
    id, product_id, product_title_snapshot, unit_price_usd_cents, quantity, refunded_quantity,
    products ( slug )
  )
`;

export async function listOrders(limit = 50): Promise<Order[]> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from('orders')
    .select(ORDER_SELECT)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error || !data) return [];

  const rows = data as unknown as Array<DbOrderRow & { order_items: DbOrderItemRow[] }>;
  if (rows.length === 0) return [];

  const { data: fileRows } = await supabase
    .from('private_delivery_files')
    .select('id, order_id, storage_bucket, storage_path, file_name, size_bytes, created_at')
    .in(
      'order_id',
      rows.map((row) => row.id),
    );

  const filesByOrder = new Map<string, DbDeliveryFileRow[]>();
  for (const file of (fileRows ?? []) as unknown as DbDeliveryFileRow[]) {
    const list = filesByOrder.get(file.order_id) ?? [];
    list.push(file);
    filesByOrder.set(file.order_id, list);
  }

  const { data: childRows } = await supabase
    .from('platform_child_orders')
    .select('parent_order_id, reference')
    .in(
      'parent_order_id',
      rows.map((row) => row.id),
    )
    .order('reference', { ascending: true });

  const childrenByOrder = new Map<string, DbChildOrderRow[]>();
  for (const child of (childRows ?? []) as unknown as DbChildOrderRow[]) {
    const list = childrenByOrder.get(child.parent_order_id) ?? [];
    list.push(child);
    childrenByOrder.set(child.parent_order_id, list);
  }

  return rows.map((row) =>
    mapOrder(
      row,
      row.order_items ?? [],
      filesByOrder.get(row.id) ?? [],
      childrenByOrder.get(row.id) ?? [],
    ),
  );
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function getOrder(orderIdOrReference: string): Promise<Order | null> {
  const supabase = createSupabaseBrowserClient();
  const ref = orderIdOrReference.trim();
  if (!ref) return null;

  // Accept an internal UUID (legacy links), the SV Parent reference, or a
  // platform child reference (FB-/IG-/TW-/GM-).
  let parentId: string | null = null;
  if (UUID_PATTERN.test(ref)) {
    parentId = ref;
  } else {
    const { data: parent } = await supabase
      .from('orders')
      .select('id')
      .eq('reference', ref)
      .maybeSingle();

    if (parent) {
      parentId = parent.id as string;
    } else {
      const { data: child } = await supabase
        .from('platform_child_orders')
        .select('parent_order_id')
        .eq('reference', ref)
        .maybeSingle();
      parentId = (child?.parent_order_id as string | undefined) ?? null;
    }
  }

  if (!parentId) return null;

  const { data, error } = await supabase
    .from('orders')
    .select(ORDER_SELECT)
    .eq('id', parentId)
    .maybeSingle();

  if (error || !data) return null;

  const row = data as unknown as DbOrderRow & { order_items: DbOrderItemRow[] };

  const [{ data: fileRows }, { data: childRows }] = await Promise.all([
    supabase
      .from('private_delivery_files')
      .select('id, order_id, storage_bucket, storage_path, file_name, size_bytes, created_at')
      .eq('order_id', row.id),
    supabase
      .from('platform_child_orders')
      .select('parent_order_id, reference')
      .eq('parent_order_id', row.id)
      .order('reference', { ascending: true }),
  ]);

  return mapOrder(
    row,
    row.order_items ?? [],
    (fileRows ?? []) as unknown as DbDeliveryFileRow[],
    (childRows ?? []) as unknown as DbChildOrderRow[],
  );
}

export async function createDeliverySignedUrl(
  bucket: string,
  path: string,
  expiresInSeconds = 60,
): Promise<string | null> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, expiresInSeconds);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}
