import { createSupabaseBrowserClient } from '@/lib/supabase/client';

export interface MaintenanceConfig {
  enabled: boolean;
  heading: string;
  message: string;
  reopensAt: string | null;
}

export const DEFAULT_MAINTENANCE: MaintenanceConfig = {
  enabled: false,
  heading: 'Website Under Maintenance',
  message:
    'We are currently performing scheduled maintenance to improve your experience. We apologize for the inconvenience. Please check back soon.',
  reopensAt: null,
};

/** Defensive parse: the public RPC never exposes private Admin settings. */
export function parseMaintenanceConfig(value: unknown): MaintenanceConfig {
  if (!value || typeof value !== 'object') return DEFAULT_MAINTENANCE;
  const raw = value as Record<string, unknown>;
  return {
    enabled: raw.enabled === true,
    heading:
      typeof raw.heading === 'string' && raw.heading.trim()
        ? raw.heading
        : DEFAULT_MAINTENANCE.heading,
    message:
      typeof raw.message === 'string' && raw.message.trim()
        ? raw.message
        : DEFAULT_MAINTENANCE.message,
    reopensAt: typeof raw.reopensAt === 'string' && raw.reopensAt ? raw.reopensAt : null,
  };
}

/**
 * Loads the public maintenance notice. Any failure falls back to "not in
 * maintenance", so a temporary database/network error never locks the site.
 */
export async function fetchMaintenanceConfig(): Promise<MaintenanceConfig> {
  try {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc('get_public_maintenance_config');
    if (error || !data) return DEFAULT_MAINTENANCE;
    return parseMaintenanceConfig(data);
  } catch {
    return DEFAULT_MAINTENANCE;
  }
}
