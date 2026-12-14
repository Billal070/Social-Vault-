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

/** Sends one message with validated attachments; terminal tickets are rejected. */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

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
      { error: 'UNAUTHORIZED', message: 'Sign in to reply to a support ticket.' },
      { status: 401, headers: NO_STORE }
    );
  }

  const { data: ticket } = await supabase
    .from('support_tickets')
    .select('id, status')
    .eq('id', id)
    .maybeSingle();

  if (!ticket) {
    return NextResponse.json(
      { error: 'NOT_FOUND', message: 'Support ticket not found.' },
      { status: 404, headers: NO_STORE }
    );
  }
  if (ticket.status === 'resolved' || ticket.status === 'closed') {
    return NextResponse.json(
      {
        error: 'TICKET_READ_ONLY',
        message: 'This ticket is read-only. Open a new ticket for further help.',
      },
      { status: 409, headers: NO_STORE }
    );
  }

  const form = await req.formData();
  const body = String(form.get('body') ?? '').trim();
  const requestId = String(form.get('requestId') ?? '').trim() || null;
  const files = form.getAll('files').filter((value): value is File => value instanceof File);

  if (!body && files.length === 0) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', message: 'Write a message or attach a file.' },
      { status: 400, headers: NO_STORE }
    );
  }

  // Retry of the same submission: return the existing message, no new uploads.
  if (requestId) {
    const { data: existing } = await supabase
      .from('ticket_messages')
      .select('id')
      .eq('request_id', requestId)
      .eq('ticket_id', id)
      .maybeSingle();
    if (existing) {
      return NextResponse.json(
        { ok: true, data: { messageId: existing.id, attachmentCount: 0, idempotent: true } },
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

  const { data, error } = await supabase.rpc('buyer_send_ticket_message_with_attachments', {
    p_ticket_id: id,
    p_body: body,
    p_request_id: requestId,
    p_files: upload.uploaded,
  });

  if (error || !data) {
    await removeUploadedAttachments(
      storage,
      upload.uploaded.map((file) => file.path)
    );
    return NextResponse.json(
      { error: 'MESSAGE_FAILED', message: error?.message ?? 'Message could not be sent.' },
      { status: 400, headers: NO_STORE }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      data: { messageId: String(data), attachmentCount: upload.uploaded.length },
    },
    { status: 201, headers: NO_STORE }
  );
}
