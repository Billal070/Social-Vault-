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

export interface TicketAttachment {
  id: string;
  fileName: string;
  sizeBytes: number;
  mimeType: string;
  createdAt: string;
  deletedAt: string | null;
}

export interface TicketMessage {
  id: string;
  senderRole: 'buyer' | 'owner';
  body: string;
  createdAt: string;
  attachments: TicketAttachment[];
}

export interface NewTicketInput {
  subject: string;
  message: string;
  priority: TicketPriority;
  orderId?: string | null;
  relatedTicketId?: string | null;
  files?: File[];
  requestId?: string;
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
    .select(
      'id, sender_role, body, created_at, ticket_attachments(id, original_filename, file_size_bytes, mime_type, created_at, deleted_at)',
    )
    .eq('ticket_id', ticketId)
    .order('created_at', { ascending: true });

  if (error || !data) return [];

  return data.map((row) => {
    const attachments = Array.isArray(row.ticket_attachments) ? row.ticket_attachments : [];
    return {
      id: row.id as string,
      senderRole: row.sender_role as 'buyer' | 'owner',
      body: row.body as string,
      createdAt: row.created_at as string,
      attachments: attachments.map((attachment) => ({
        id: (attachment as { id: string }).id,
        fileName: (attachment as { original_filename: string }).original_filename,
        sizeBytes: Number((attachment as { file_size_bytes: number }).file_size_bytes),
        mimeType: (attachment as { mime_type: string }).mime_type,
        createdAt: (attachment as { created_at: string }).created_at,
        deletedAt: (attachment as { deleted_at: string | null }).deleted_at ?? null,
      })),
    };
  });
}

export async function downloadTicketAttachment(
  attachmentId: string,
): Promise<{ signedUrl: string; fileName: string } | null> {
  const response = await fetch(
    `/api/support/attachments/${encodeURIComponent(attachmentId)}/download`,
    { method: 'POST', cache: 'no-store' },
  );
  if (!response.ok) return null;
  const json = (await response.json().catch(() => ({}))) as {
    data?: { signedUrl?: string; fileName?: string };
  };
  if (!json.data?.signedUrl) return null;
  return {
    signedUrl: json.data.signedUrl,
    fileName: json.data.fileName ?? 'attachment',
  };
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

  const form = new FormData();
  form.set('subject', subject);
  form.set('message', message);
  form.set('priority', input.priority);
  if (input.orderId) form.set('orderId', input.orderId);
  if (input.relatedTicketId) form.set('relatedTicketId', input.relatedTicketId);
  if (input.requestId) form.set('requestId', input.requestId);
  for (const file of input.files ?? []) form.append('files', file);

  const response = await fetch('/api/support/tickets', { method: 'POST', body: form });
  const json = (await response.json().catch(() => ({}))) as {
    data?: { ticketId?: string };
    message?: string;
  };

  if (!response.ok || !json.data?.ticketId) {
    return { ok: false, message: json.message ?? 'Ticket could not be created.' };
  }
  return { ok: true, ticketId: json.data.ticketId };
}

export async function replyToTicket(
  ticketId: string,
  body: string,
  options: { files?: File[]; requestId?: string } = {},
): Promise<{ ok: true } | { ok: false; message: string }> {
  const files = options.files ?? [];
  if (!body.trim() && files.length === 0) {
    return { ok: false, message: 'Write a message or attach a file.' };
  }

  const form = new FormData();
  form.set('body', body.trim());
  if (options.requestId) form.set('requestId', options.requestId);
  for (const file of files) form.append('files', file);

  const response = await fetch(
    `/api/support/tickets/${encodeURIComponent(ticketId)}/messages`,
    { method: 'POST', body: form },
  );
  const json = (await response.json().catch(() => ({}))) as { message?: string };

  if (!response.ok) {
    return { ok: false, message: json.message ?? 'Reply could not be sent.' };
  }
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
