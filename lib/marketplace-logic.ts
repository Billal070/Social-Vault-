import type {
  CartItem,
  CatalogFilterState,
  Coupon,
  OrderTimelineEntry,
  OrderTimelineStage,
  PlaceholderCryptoChannel,
  Product,
} from '@/types';

export const MINIMUM_DEPOSIT_USD = 0.2;

export interface ResolvedCartLine {
  product: Product;
  variantId: string;
  variantName: string;
  sku: string;
  unitPrice: number;
  regularPrice: number;
  quantity: number;
  stock: number;
  lineTotal: number;
  stockValid: boolean;
}

export interface CartCalculationSummary {
  lines: ResolvedCartLine[];
  itemCount: number;
  subtotal: number;
  discount: number;
  appliedCoupon: Coupon | null;
  couponError: string | null;
  total: number;
  hasStockIssue: boolean;
  canAffordWithWallet: boolean;
  shortfallAmount: number;
  estimatedRemainingBalance: number;
}

export function roundUsd(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatUsd(value: number): string {
  const normalized = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(normalized);
}

export function calculateDiscountPercent(regularPrice: number, salePrice: number): number {
  if (regularPrice <= 0 || salePrice >= regularPrice) return 0;
  return Math.round(((regularPrice - salePrice) / regularPrice) * 100);
}

export function resolveCartLines(items: CartItem[], products: Product[]): ResolvedCartLine[] {
  const lines: ResolvedCartLine[] = [];
  for (const item of items) {
    const product = products.find((p) => p.id === item.productId);
    if (!product) continue;
    const variant =
      product.variants.find((v) => v.id === item.variantId) ?? product.variants[0];
    if (!variant) continue;
    const safeQty = Math.max(1, Math.floor(item.quantity));
    lines.push({
      product,
      variantId: variant.id,
      variantName: variant.name,
      sku: variant.sku,
      unitPrice: variant.price,
      regularPrice: variant.regularPrice,
      quantity: safeQty,
      stock: variant.stock,
      lineTotal: roundUsd(variant.price * safeQty),
      stockValid: variant.stock >= safeQty && variant.stock > 0,
    });
  }
  return lines;
}

export function evaluateCoupon(
  code: string | null | undefined,
  subtotal: number,
  coupons: Coupon[],
): { coupon: Coupon | null; discount: number; error: string | null } {
  const trimmed = (code ?? '').trim().toUpperCase();
  if (!trimmed) {
    return { coupon: null, discount: 0, error: null };
  }
  const found = coupons.find((c) => c.code.toUpperCase() === trimmed && c.active);
  if (!found) {
    return { coupon: null, discount: 0, error: `Coupon "${trimmed}" is invalid or expired.` };
  }
  if (subtotal < found.minOrder) {
    return {
      coupon: null,
      discount: 0,
      error: `Coupon "${found.code}" requires a minimum subtotal of ${formatUsd(found.minOrder)}.`,
    };
  }
  const rawDiscount =
    found.discountType === 'percentage' ? subtotal * (found.value / 100) : found.value;
  const discount = roundUsd(Math.min(subtotal, Math.max(0, rawDiscount)));
  return { coupon: found, discount, error: null };
}

export function calculateCartSummary(params: {
  items: CartItem[];
  products: Product[];
  coupons: Coupon[];
  couponCode?: string | null;
  walletAvailableUsd: number;
}): CartCalculationSummary {
  const lines = resolveCartLines(params.items, params.products);
  const itemCount = lines.reduce((acc, l) => acc + l.quantity, 0);
  const subtotal = roundUsd(lines.reduce((acc, l) => acc + l.lineTotal, 0));
  const { coupon, discount, error } = evaluateCoupon(params.couponCode, subtotal, params.coupons);
  const total = roundUsd(Math.max(0, subtotal - discount));
  const hasStockIssue = lines.some((l) => !l.stockValid);
  const canAffordWithWallet = params.walletAvailableUsd + 0.0001 >= total;
  const shortfallAmount = canAffordWithWallet ? 0 : roundUsd(total - params.walletAvailableUsd);
  const estimatedRemainingBalance = roundUsd(Math.max(0, params.walletAvailableUsd - total));

  return {
    lines,
    itemCount,
    subtotal,
    discount,
    appliedCoupon: coupon,
    couponError: error,
    total,
    hasStockIssue,
    canAffordWithWallet,
    shortfallAmount,
    estimatedRemainingBalance,
  };
}

export interface DepositCalculation {
  valid: boolean;
  error: string | null;
  amountUsd: number;
  feeUsd: number;
  creditedUsd: number;
}

export function calculateDepositPreview(
  amountUsd: number,
  channel: PlaceholderCryptoChannel | undefined,
): DepositCalculation {
  if (!Number.isFinite(amountUsd) || amountUsd < MINIMUM_DEPOSIT_USD) {
    return {
      valid: false,
      error: `Minimum deposit is ${formatUsd(MINIMUM_DEPOSIT_USD)} USD.`,
      amountUsd: Number.isFinite(amountUsd) ? roundUsd(Math.max(0, amountUsd)) : 0,
      feeUsd: 0,
      creditedUsd: 0,
    };
  }
  const feePercent = channel?.feePercent ?? 0;
  const cleanAmount = roundUsd(amountUsd);
  const feeUsd = roundUsd(cleanAmount * (feePercent / 100));
  const creditedUsd = roundUsd(Math.max(0, cleanAmount - feeUsd));
  return {
    valid: true,
    error: null,
    amountUsd: cleanAmount,
    feeUsd,
    creditedUsd,
  };
}

export function filterAndSortProducts(
  products: Product[],
  filters: CatalogFilterState,
): Product[] {
  const query = filters.search.trim().toLowerCase();

  const filtered = products.filter((p) => {
    if (filters.categories.length > 0 && !filters.categories.includes(p.categorySlug)) {
      return false;
    }
    if (p.price < filters.minPrice || p.price > filters.maxPrice) {
      return false;
    }
    if (filters.inStockOnly && p.stock <= 0) {
      return false;
    }
    if (query) {
      const haystack = [
        p.name,
        p.shortDescription,
        p.categoryName,
        p.region,
        ...p.tags,
        ...p.variants.map((v) => v.sku),
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) {
        return false;
      }
    }
    return true;
  });

  const sorted = [...filtered];
  switch (filters.sortBy) {
    case 'price-asc':
      sorted.sort((a, b) => a.price - b.price);
      break;
    case 'price-desc':
      sorted.sort((a, b) => b.price - a.price);
      break;
    case 'popular':
      sorted.sort((a, b) => b.salesCount - a.salesCount);
      break;
    case 'rating':
      sorted.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
      break;
    case 'newest':
      sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      break;
    case 'featured':
    default:
      sorted.sort((a, b) => Number(b.featured) - Number(a.featured) || b.salesCount - a.salesCount);
      break;
  }
  return sorted;
}

export const ORDER_TIMELINE_STAGES: OrderTimelineStage[] = [
  'Order Placed',
  'Payment Pending',
  'Payment Confirmed',
  'Processing',
  'Ready for Download',
  'Delivered',
];

export function buildOrderTimeline(
  currentStage: OrderTimelineStage,
  createdAtIso: string,
  orderId: string,
  totalUsd: number,
): OrderTimelineEntry[] {
  if (currentStage === 'Failed' || currentStage === 'Cancelled') {
    return [
      {
        stage: 'Order Placed',
        completed: true,
        timestamp: createdAtIso,
        note: `Order #${orderId} submitted.`,
      },
      {
        stage: currentStage,
        completed: true,
        current: true,
        timestamp: createdAtIso,
        note:
          currentStage === 'Cancelled'
            ? `Order cancelled. ${formatUsd(totalUsd)} returned to your USD wallet.`
            : `Order could not be completed. ${formatUsd(totalUsd)} returned to your USD wallet.`,
      },
    ];
  }

  const stageNotes: Record<string, string> = {
    'Order Placed': `Order #${orderId} received.`,
    'Payment Pending': `Confirming ${formatUsd(totalUsd)} from your USD wallet balance.`,
    'Payment Confirmed': 'USD wallet payment confirmed.',
    Processing: 'Preparing your purchased digital items.',
    'Ready for Download': `Order file ${orderId}_delivery_sample.xlsx is available to download.`,
    Delivered: 'Order completed and delivery file is ready in your downloads.',
  };

  const currentIndex = ORDER_TIMELINE_STAGES.indexOf(currentStage);
  return ORDER_TIMELINE_STAGES.map((stage, idx) => ({
    stage,
    completed: idx <= currentIndex,
    current: idx === currentIndex,
    timestamp: idx <= currentIndex ? createdAtIso : undefined,
    note: stageNotes[stage],
  }));
}

/**
 * Generates an Excel-compatible SpreadsheetML XML string for clearly marked SAMPLE data downloads.
 */
export function buildSampleSpreadsheetXml(
  orderId: string,
  rows: Record<string, string>[],
): string {
  const safeRows =
    rows.length > 0
      ? rows
      : [{ Notice: 'SAMPLE DATA ONLY', Order_ID: orderId, Status: 'Simulated Delivery' }];
  const headers = Object.keys(safeRows[0]);

  const escapeXml = (val: string) =>
    String(val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const headerCells = headers
    .map((h) => `<Cell><Data ss:Type="String">${escapeXml(h)}</Data></Cell>`)
    .join('');

  const dataRowsXml = safeRows
    .map((row) => {
      const cells = headers
        .map((h) => `<Cell><Data ss:Type="String">${escapeXml(row[h] ?? '')}</Data></Cell>`)
        .join('');
      return `<Row>${cells}</Row>`;
    })
    .join('');

  return `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Worksheet ss:Name="SocialVault_Sample_${escapeXml(orderId)}">
  <Table>
   <Row><Cell><Data ss:Type="String">SOCIAL VAULT — SIMULATED SAMPLE DELIVERY FILE (NOT REAL CREDENTIALS)</Data></Cell></Row>
   <Row>${headerCells}</Row>
   ${dataRowsXml}
  </Table>
 </Worksheet>
</Workbook>`;
}
