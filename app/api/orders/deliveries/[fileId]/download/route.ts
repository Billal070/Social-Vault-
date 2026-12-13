import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { isFileAccessAuthorized, isFileDownloadable } from '@/lib/platform-deliveries';

export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store, max-age=0' } as const;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const SIGNED_URL_TTL_SECONDS = 60;

/**
 * Individual private delivery download.
 *
 * The file id from the browser is never trusted: the row is re-read under the
 * Buyer's JWT (RLS), then the parent order owner is compared with the session
 * user before a short-lived signed URL is issued. The storage signed URL is
 * itself additionally protected by the private-deliveries Storage RLS policy.
 */
export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ fileId: string }> },
) {
  const { fileId } = await context.params;

  if (!UUID_PATTERN.test(fileId)) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', message: 'Invalid delivery file id.' },
      { status: 400, headers: NO_STORE },
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: 'BACKEND_NOT_CONNECTED', message: 'Supabase is not configured.' },
      { status: 503, headers: NO_STORE },
    );
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return NextResponse.json(
      { error: 'UNAUTHORIZED', message: 'Sign in to download this file.' },
      { status: 401, headers: NO_STORE },
    );
  }

  const { data: file, error: fileError } = await supabase
    .from('private_delivery_files')
    .select(
      'id, order_id, storage_bucket, storage_path, file_name, revoked_at, expires_at',
    )
    .eq('id', fileId)
    .maybeSingle();

  if (fileError) {
    return NextResponse.json(
      { error: 'DB_ERROR', message: 'Unable to verify this delivery file.' },
      { status: 500, headers: NO_STORE },
    );
  }

  if (!file) {
    // RLS also hides revoked/expired files from the Buyer.
    return NextResponse.json(
      { error: 'NOT_FOUND', message: 'Delivery file not found or no longer available.' },
      { status: 404, headers: NO_STORE },
    );
  }

  const { data: order } = await supabase
    .from('orders')
    .select('id, user_id')
    .eq('id', file.order_id)
    .maybeSingle();

  if (
    !isFileAccessAuthorized({
      sessionUserId: user.id,
      fileOrderOwnerId: (order?.user_id as string | null) ?? null,
    })
  ) {
    return NextResponse.json(
      { error: 'FORBIDDEN', message: 'This delivery file belongs to another account.' },
      { status: 403, headers: NO_STORE },
    );
  }

  if (!isFileDownloadable(file)) {
    return NextResponse.json(
      { error: 'GONE', message: 'This delivery file has expired or was revoked.' },
      { status: 410, headers: NO_STORE },
    );
  }

  const { data: signed, error: signError } = await supabase.storage
    .from(file.storage_bucket as string)
    .createSignedUrl(file.storage_path as string, SIGNED_URL_TTL_SECONDS, {
      download: file.file_name as string,
    });

  if (signError || !signed?.signedUrl) {
    return NextResponse.json(
      { error: 'STORAGE_ERROR', message: 'Unable to prepare the download right now.' },
      { status: 502, headers: NO_STORE },
    );
  }

  return NextResponse.json(
    {
      ok: true,
      data: {
        signedUrl: signed.signedUrl,
        fileName: file.file_name,
        expiresInSeconds: SIGNED_URL_TTL_SECONDS,
      },
    },
    { headers: NO_STORE },
  );
}
