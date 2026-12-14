import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createSupabaseServiceClient } from '@/lib/supabase/admin';
import {
  prepareAttachments,
  removeUploadedAttachments,
  uploadAttachments,
} from '@/lib/support-attachment-server';

export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store, max-age=0' } as const;
const PRIORITIES = new Set(['low', 'normal', 'high', 'urgent']);

/** Creates a ticket, its first message and validated attachments atomically. */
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
      { error: 'UNAUTHORIZED', message: 'Sign in to create a support ticket.' },
      { status: 401, headers: NO_STORE }
    );
  }

  const form = await req.formData();
  const subject = String(form.get('subject') ?? '').trim();
  const message = String(form.get('message') ?? '').trim();
  const priorityRaw = String(form.get('priority') ?? 'normal');
  const priority = PRIORITIES.has(priorityRaw) ? priorityRaw : 'normal';
  const orderId = String(form.get('orderId') ?? '').trim() || null;
  const relatedTicketId = String(form.get('relatedTicketId') ?? '').trim() || null;
  const requestId = String(form.get('requestId') ?? '').trim() || null;
  const files = form.getAll('files').filter((value): value is File => value instanceof File);

  // A retried submission (same request id) must not upload or insert again.
  if (requestId) {
    const { data: existing } = await supabase
      .from('ticket_messages')
      .select('id, ticket_id')
      .eq('request_id', requestId)
      .maybeSingle();
    if (existing) {
      return NextResponse.json(
        {
          ok: true,
          data: { ticketId: existing.ticket_id, attachmentCount: 0, idempotent: true },
        },
        { status: 200, headers: NO_STORE }
      );
    }
  }

  const prepared = await prepareAttachments(files);
  if (!prepared.ok) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', message: prepared.message },
      { status: 400, headers: NO_STORE }
    );
  }

  // Browser Storage writes are denied by RLS; this server route holds the
  // privileged client after authenticating and authorizing the Buyer.
  const storage = createSupabaseServiceClient();
  if (!storage) {
    return NextResponse.json(
      { error: 'STORAGE_NOT_CONFIGURED', message: 'Attachment storage is not configured.' },
      { status: 503, headers: NO_STORE }
    );
  }

  const upload = await uploadAttachments(storage, user.id, prepared.items);
  if (!upload.ok) {
    return NextResponse.json(
      { error: 'UPLOAD_FAILED', message: upload.message },
      { status: 502, headers: NO_STORE }
    );
  }

  const { data, error } = await supabase.rpc('buyer_create_support_ticket_with_attachments', {
    p_subject: subject,
    p_message: message,
    p_priority: priority,
    p_order_id: orderId,
    p_related_ticket_id: relatedTicketId,
    p_request_id: requestId,
    p_files: upload.uploaded,
  });

  if (error || !data) {
    await removeUploadedAttachments(
      storage,
      upload.uploaded.map((file) => file.path)
    );
    return NextResponse.json(
      { error: 'TICKET_FAILED', message: error?.message ?? 'Ticket could not be created.' },
      { status: 400, headers: NO_STORE }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      data: { ticketId: String(data), attachmentCount: upload.uploaded.length },
    },
    { status: 201, headers: NO_STORE }
  );
}
