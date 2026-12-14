import { createSupabaseBrowserClient } from '@/lib/supabase/client';

/**
 * Buyer support data-access layer backed by Supabase.
 * RLS scopes tickets and messages to the signed-in buyer; writes go through
 * the buyer_* security-definer RPCs so status changes stay constrained.
 */

export type TicketStatus =
  | 'open'
  | 'in_progress'
  | 'awaiting_buyer'
  | 'waiting_for_support'
  | 'resolved'
  | 'closed';
export type TicketPriority = 'low' | 'normal' | 'high' | 'urgent';

/** Resolved and Closed conversations are read-only; there is no reopen. */
export function isTerminalTicketStatus(status: TicketStatus): boolean {
  return status === 'resolved' || status === 'closed';
}

export interface SupportTicketSummary {
  id: string;
  subject: string;
  status: TicketStatus;
  priority: TicketPriority;
  orderId: string | null;
  orderReference: string | null;
  relatedTicketId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TicketMessage {
  id: string;
  senderRole: 'buyer' | 'owner';
  body: string;
  createdAt: string;
}

export interface NewTicketInput {
  subject: string;
  message: string;
  priority: TicketPriority;
  orderId?: string | null;
  relatedTicketId?: string | null;
}

export const TICKET_STATUS_LABELS: Record<TicketStatus, string> = {
  open: 'Open',
  in_progress: 'In Progress',
  awaiting_buyer: 'Waiting for Your Reply',
  waiting_for_support: 'Waiting for Support',
  resolved: 'Resolved',
  closed: 'Closed',
};

export const TICKET_PRIORITY_LABELS: Record<TicketPriority, string> = {
  low: 'Low',
  normal: 'Normal',
  high: 'High',
  urgent: 'Urgent',
};

export async function listMyTickets(limit = 50): Promise<SupportTicketSummary[]> {
  const supabase = createSupabaseBrowserClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return [];

  const { data, error } = await supabase
    .from('support_tickets')
    .select(
      'id, subject, status, priority, order_id, related_ticket_id, created_at, updated_at, orders(reference)',
    )
    .order('updated_at', { ascending: false })
    .limit(limit);

  if (error || !data) return [];

  return data.map((row) => {
    const order = Array.isArray(row.orders) ? row.orders[0] : row.orders;
    return {
      id: row.id as string,
      subject: row.subject as string,
      status: row.status as TicketStatus,
      priority: row.priority as TicketPriority,
      orderId: (row.order_id as string | null) ?? null,
      orderReference: (order as { reference?: string } | null)?.reference ?? null,
      relatedTicketId: (row.related_ticket_id as string | null) ?? null,
      createdAt: row.created_at as string,
      updatedAt: row.updated_at as string,
    };
  });
}

export async function listTicketMessages(ticketId: string): Promise<TicketMessage[]> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from('ticket_messages')
    .select('id, sender_role, body, created_at')
    .eq('ticket_id', ticketId)
    .order('created_at', { ascending: true });

  if (error || !data) return [];

  return data.map((row) => ({
    id: row.id as string,
    senderRole: row.sender_role as 'buyer' | 'owner',
    body: row.body as string,
    createdAt: row.created_at as string,
  }));
}

export async function createSupportTicket(
  input: NewTicketInput,
): Promise<{ ok: true; ticketId: string } | { ok: false; message: string }> {
  const subject = input.subject.trim();
  const message = input.message.trim();
  if (subject.length < 5) return { ok: false, message: 'Enter a subject of at least 5 characters.' };
  if (message.length < 10) {
    return { ok: false, message: 'Describe your issue in at least 10 characters.' };
  }

  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.rpc('buyer_create_support_ticket', {
    p_subject: subject,
    p_message: message,
    p_priority: input.priority,
    p_order_id: input.orderId || null,
    p_related_ticket_id: input.relatedTicketId || null,
  });

  if (error || !data) {
    return { ok: false, message: error?.message ?? 'Ticket could not be created.' };
  }
  return { ok: true, ticketId: String(data) };
}

export async function replyToTicket(
  ticketId: string,
  body: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  if (!body.trim()) return { ok: false, message: 'Reply cannot be empty.' };

  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.rpc('buyer_reply_support_ticket', {
    p_ticket_id: ticketId,
    p_body: body.trim(),
  });

  if (error) return { ok: false, message: error.message };
  return { ok: true };
}

export async function closeTicket(
  ticketId: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.rpc('buyer_close_support_ticket', {
    p_ticket_id: ticketId,
  });

  if (error) return { ok: false, message: error.message };
  return { ok: true };
}
