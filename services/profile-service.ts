import { createSupabaseBrowserClient } from '@/lib/supabase/client';

/**
 * Buyer profile data-access layer backed by Supabase.
 * RLS limits every query to the signed-in buyer's own profile row.
 */

export type CustomerStanding = 'active' | 'restricted' | 'suspended';

export interface BuyerProfile {
  id: string;
  email: string;
  displayName: string;
  standing: CustomerStanding;
  createdAt: string;
}

const DISPLAY_NAME_MIN = 2;
const DISPLAY_NAME_MAX = 60;

function mapProfile(row: {
  id: string;
  email: string;
  display_name: string | null;
  standing: string;
  created_at: string;
}): BuyerProfile {
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name ?? '',
    standing: row.standing as CustomerStanding,
    createdAt: row.created_at,
  };
}

export async function getMyProfile(): Promise<BuyerProfile | null> {
  const supabase = createSupabaseBrowserClient();
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) return null;

  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, display_name, standing, created_at')
    .eq('id', userId)
    .maybeSingle();

  if (error || !data) return null;
  return mapProfile(data as Parameters<typeof mapProfile>[0]);
}

export async function updateMyDisplayName(
  displayName: string,
): Promise<{ ok: true; displayName: string } | { ok: false; message: string }> {
  const name = displayName.trim();
  if (name.length < DISPLAY_NAME_MIN) {
    return { ok: false, message: `Display name must be at least ${DISPLAY_NAME_MIN} characters.` };
  }
  if (name.length > DISPLAY_NAME_MAX) {
    return { ok: false, message: `Display name must be ${DISPLAY_NAME_MAX} characters or fewer.` };
  }

  const supabase = createSupabaseBrowserClient();
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) return { ok: false, message: 'Please sign in to update your profile.' };

  const { data, error } = await supabase
    .from('profiles')
    .update({ display_name: name })
    .eq('id', userId)
    .select('display_name')
    .maybeSingle();

  if (error) return { ok: false, message: error.message };
  if (!data) return { ok: false, message: 'Profile could not be updated.' };
  return { ok: true, displayName: (data.display_name as string) ?? name };
}
