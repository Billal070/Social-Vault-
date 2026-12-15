import { createSupabaseBrowserClient } from '@/lib/supabase/client';

/**
 * Buyer in-app notifications backed by Supabase. RLS scopes every query to
 * the signed-in buyer, so another buyer's rows are never readable.
 */

export interface BuyerNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  href: string | null;
  readAt: string | null;
  createdAt: string;
}

const NOTIFICATION_SELECT = 'id, type, title, body, href, read_at, created_at';

function mapRow(row: Record<string, unknown>): BuyerNotification {
  return {
    id: row.id as string,
    type: row.type as string,
    title: row.title as string,
    body: (row.body as string) ?? '',
    href: (row.href as string | null) ?? null,
    readAt: (row.read_at as string | null) ?? null,
    createdAt: row.created_at as string,
  };
}

export async function listNotifications(
  limit = 20,
  offset = 0,
): Promise<BuyerNotification[]> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from('notifications')
    .select(NOTIFICATION_SELECT)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error || !data) return [];
  return (data as Array<Record<string, unknown>>).map(mapRow);
}

export async function countUnreadNotifications(): Promise<number> {
  const supabase = createSupabaseBrowserClient();
  const { count, error } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .is('read_at', null);

  if (error) return 0;
  return count ?? 0;
}

export async function markNotificationRead(id: string): Promise<boolean> {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('id', id)
    .is('read_at', null);
  return !error;
}

export async function markAllNotificationsRead(): Promise<boolean> {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .is('read_at', null);
  return !error;
}
