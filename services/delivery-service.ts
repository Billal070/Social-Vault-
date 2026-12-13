import type { BuyerOrderDeliveries } from '@/lib/platform-deliveries';

/**
 * Buyer delivery listing backed by the authenticated /api/orders/deliveries
 * Route Handler. The browser never reads storage paths or signs URLs itself.
 */
export async function listPlatformDeliveries(): Promise<BuyerOrderDeliveries[]> {
  const response = await fetch('/api/orders/deliveries', {
    method: 'GET',
    credentials: 'same-origin',
    cache: 'no-store',
  });

  if (!response.ok) {
    const json = (await response.json().catch(() => ({}))) as { message?: string };
    throw new Error(json.message ?? 'Unable to load your deliveries.');
  }

  const json = (await response.json()) as { items?: BuyerOrderDeliveries[] };
  return json.items ?? [];
}
