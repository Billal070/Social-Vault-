import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store, max-age=0' } as const;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Short-lived signed URL for the Buyer's own attachment. */
export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ attachmentId: string }> }
) {
  const { attachmentId } = await context.params;
  if (!UUID_PATTERN.test(attachmentId)) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', message: 'Invalid attachment id.' },
      { status: 400, headers: NO_STORE }
    );
  }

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
      { error: 'UNAUTHORIZED', message: 'Sign in to download this attachment.' },
      { status: 401, headers: NO_STORE }
    );
  }

  const { data: attachment } = await supabase
    .from('ticket_attachments')
    .select('id, ticket_id, storage_path, original_filename, mime_type')
    .eq('id', attachmentId)
    .is('deleted_at', null)
    .maybeSingle();

  if (!attachment) {
    return NextResponse.json(
      { error: 'NOT_FOUND', message: 'Attachment not found.' },
      { status: 404, headers: NO_STORE }
    );
  }

  const { data: ticket } = await supabase
    .from('support_tickets')
    .select('id, buyer_user_id')
    .eq('id', attachment.ticket_id)
    .maybeSingle();

  if (!ticket || ticket.buyer_user_id !== user.id) {
    return NextResponse.json(
      { error: 'FORBIDDEN', message: 'This attachment belongs to another account.' },
      { status: 403, headers: NO_STORE }
    );
  }

  const { data: signed, error: signError } = await supabase.storage
    .from('support-attachments')
    .createSignedUrl(attachment.storage_path as string, 60, {
      download: attachment.original_filename as string,
    });

  if (signError || !signed?.signedUrl) {
    return NextResponse.json(
      { error: 'STORAGE_ERROR', message: 'Unable to prepare the download.' },
      { status: 502, headers: NO_STORE }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      data: {
        signedUrl: signed.signedUrl,
        fileName: attachment.original_filename,
        mimeType: attachment.mime_type,
        expiresInSeconds: 60,
      },
    },
    { headers: NO_STORE }
  );
}
