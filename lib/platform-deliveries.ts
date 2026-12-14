/**
 * Buyer delivery view models.
 *
 * Pure mapping only: no Supabase, no storage paths, no credentials. The API
 * routes load RLS-protected rows and this module turns them into safe cards.
 */

export type DeliveryPlatform = 'facebook' | 'instagram' | 'twitter' | 'gmail';

export type ChildDeliveryStatus =
  | 'pending_delivery'
  | 'delivered'
  | 'replaced'
  | 'refunded'
  | 'flagged';

export type DeliveryState = 'Pending' | 'Processing' | 'Delivered' | 'Failed' | 'Refunded';

export type FileState = 'ready' | 'expired' | 'revoked';

export interface RawOrderRow {
  id: string;
  reference: string;
  created_at: string;
  total_usd_cents: number;
  fulfillment_status: string;
}

export interface RawOrderItemRow {
  id: string;
  order_id: string;
  product_id: string;
  product_title_snapshot: string;
  quantity: number;
  child_order_id: string | null;
}

export interface RawChildOrderRow {
  id: string;
  parent_order_id: string;
  platform: string;
  reference: string;
  delivery_status: string;
  delivered_at: string | null;
}

export interface RawDeliveryFileRow {
  id: string;
  order_id: string;
  child_order_id: string | null;
  delivery_type_id: string | null;
  file_name: string;
  size_bytes: number;
  created_at: string;
  revoked_at: string | null;
  expires_at: string | null;
}

export interface RawProductDeliveryTypeRow {
  id: string;
  delivery_type_id: string | null;
}

export interface BuyerDeliveryFile {
  id: string;
  fileName: string;
  productTypeName: string;
  sizeBytes: number;
  createdAt: string;
  deliveryTypeId: string | null;
  childOrderId: string | null;
  state: FileState;
  downloadable: boolean;
}

export interface BuyerChildOrder {
  id: string;
  reference: string;
  platform: DeliveryPlatform;
  platformLabel: string;
  deliveryState: DeliveryState;
  deliveredAt: string | null;
  productTypes: Array<{
    name: string;
    quantity: number;
    deliveryTypeId: string | null;
  }>;
  files: BuyerDeliveryFile[];
}

export interface BuyerOrderDeliveries {
  orderId: string;
  /** Internal Parent reference; only public for multi-product checkouts. */
  orderReference: string;
  /**
   * The one public Order ID for this checkout:
   *   * single distinct product  -> its platform child reference (e.g. FB-A7K92P)
   *   * multiple distinct products -> SV Parent reference
   * Quantity never changes this decision.
   */
  publicOrderReference: string;
  isMultiProduct: boolean;
  createdAt: string;
  totalUsdCents: number;
  fulfillmentStatus: string;
  children: BuyerChildOrder[];
  legacyFiles: BuyerDeliveryFile[];
}

export interface SignedDownload {
  signedUrl: string;
  fileName: string;
}

/**
 * Fetches a private file with one fresh signed URL per attempt. A signed URL
 * that expired between issuance and the browser fetch is retried with a newly
 * requested URL instead of surfacing a broken download.
 */
export async function fetchWithFreshSignedUrl(input: {
  requestSignedUrl: () => Promise<SignedDownload>;
  fetchBlob: (signedUrl: string) => Promise<Blob | null>;
  maxAttempts?: number;
}): Promise<{ blob: Blob; fileName: string } | null> {
  const attempts = Math.max(1, input.maxAttempts ?? 2);

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const signed = await input.requestSignedUrl();
    const blob = await input.fetchBlob(signed.signedUrl);
    if (blob) return { blob, fileName: signed.fileName };
  }

  return null;
}

const PLATFORM_LABELS: Record<DeliveryPlatform, string> = {
  facebook: 'Facebook',
  instagram: 'Instagram',
  twitter: 'Twitter',
  gmail: 'Gmail',
};

export function platformLabel(platform: string): string {
  return PLATFORM_LABELS[platform as DeliveryPlatform] ?? 'Platform';
}

/**
 * File names are `<childRef>-<Account Type>.xlsx`, so a hidden/archived product
 * can still show a meaningful type name without exposing any credentials.
 */
export function fallbackProductTypeName(fileName: string): string {
  const base = fileName.replace(/\.xlsx$/i, '');
  const parts = base.split('-');
  if (parts.length > 2 && /^[A-Z]{2}$/.test(parts[0]) && /^[A-Z0-9]{6}$/.test(parts[1])) {
    return parts.slice(2).join(' ') || 'Delivery file';
  }
  return base || 'Delivery file';
}

export function childDeliveryState(status: string, filesCount: number): DeliveryState {
  switch (status as ChildDeliveryStatus) {
    case 'delivered':
    case 'replaced':
      return 'Delivered';
    case 'flagged':
      return 'Failed';
    case 'refunded':
      return 'Refunded';
    default:
      return filesCount > 0 ? 'Processing' : 'Pending';
  }
}

export function fileState(
  file: Pick<RawDeliveryFileRow, 'revoked_at' | 'expires_at'>,
  nowIso: string = new Date().toISOString()
): FileState {
  if (file.revoked_at) return 'revoked';
  if (file.expires_at && Date.parse(file.expires_at) <= Date.parse(nowIso)) return 'expired';
  return 'ready';
}

export function isFileDownloadable(
  file: Pick<RawDeliveryFileRow, 'revoked_at' | 'expires_at'>,
  nowIso: string = new Date().toISOString()
): boolean {
  return fileState(file, nowIso) === 'ready';
}

/**
 * Defense in depth on top of RLS: a session may only download a file whose
 * parent order belongs to that same authenticated user.
 */
export function isFileAccessAuthorized(input: {
  sessionUserId: string | null | undefined;
  fileOrderOwnerId: string | null | undefined;
}): boolean {
  const session = input.sessionUserId?.trim();
  const owner = input.fileOrderOwnerId?.trim();
  return Boolean(session && owner && session === owner);
}

function mapFile(
  file: RawDeliveryFileRow,
  productTypeName: string,
  nowIso: string
): BuyerDeliveryFile {
  const state = fileState(file, nowIso);
  return {
    id: file.id,
    fileName: file.file_name,
    productTypeName,
    sizeBytes: Number(file.size_bytes ?? 0),
    createdAt: file.created_at,
    deliveryTypeId: file.delivery_type_id,
    childOrderId: file.child_order_id,
    state,
    downloadable: state === 'ready',
  };
}

export function buildBuyerDeliveries(input: {
  orders: RawOrderRow[];
  items: RawOrderItemRow[];
  children: RawChildOrderRow[];
  files: RawDeliveryFileRow[];
  products: RawProductDeliveryTypeRow[];
  nowIso?: string;
}): BuyerOrderDeliveries[] {
  const nowIso = input.nowIso ?? new Date().toISOString();
  const productTypeByProduct = new Map(
    input.products.map((product) => [product.id, product.delivery_type_id])
  );

  return input.orders.map((order) => {
    const orderItems = input.items.filter((item) => item.order_id === order.id);
    const orderChildren = input.children
      .filter((child) => child.parent_order_id === order.id)
      .sort((a, b) => a.reference.localeCompare(b.reference));
    const orderFiles = input.files.filter((file) => file.order_id === order.id);

    const children: BuyerChildOrder[] = orderChildren.map((child) => {
      const childItems = orderItems.filter((item) => item.child_order_id === child.id);
      const childFiles = orderFiles.filter((file) => file.child_order_id === child.id);

      const productTypes = childItems.map((item) => ({
        name: item.product_title_snapshot,
        quantity: item.quantity,
        deliveryTypeId: productTypeByProduct.get(item.product_id) ?? null,
      }));

      const files = childFiles.map((file) => {
        const matchingItem = childItems.find(
          (item) => productTypeByProduct.get(item.product_id) === file.delivery_type_id
        );
        const label =
          matchingItem?.product_title_snapshot ??
          (childItems.length === 1
            ? childItems[0].product_title_snapshot
            : fallbackProductTypeName(file.file_name));
        return mapFile(file, label, nowIso);
      });

      return {
        id: child.id,
        reference: child.reference,
        platform: child.platform as DeliveryPlatform,
        platformLabel: platformLabel(child.platform),
        deliveryState: childDeliveryState(child.delivery_status, files.length),
        deliveredAt: child.delivered_at,
        productTypes,
        files,
      };
    });

    const legacyFiles = orderFiles
      .filter((file) => !file.child_order_id)
      .map((file) => mapFile(file, 'Order delivery file', nowIso));

    const distinctProducts = new Set(orderItems.map((item) => item.product_id)).size;
    const isMultiProduct = distinctProducts > 1;
    const childReference = children[0]?.reference ?? null;
    const publicOrderReference =
      !isMultiProduct && childReference ? childReference : order.reference;

    return {
      orderId: order.id,
      // The internal SV Parent reference is intentionally not sent to the
      // Buyer when a single product's platform reference is the public ID.
      orderReference: publicOrderReference,
      publicOrderReference,
      isMultiProduct,
      createdAt: order.created_at,
      totalUsdCents: Number(order.total_usd_cents ?? 0),
      fulfillmentStatus: order.fulfillment_status,
      children,
      legacyFiles,
    };
  });
}
