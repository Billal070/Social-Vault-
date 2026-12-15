'use client';

import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useVaultStore } from '@/store/use-vault-store';
import { useMounted } from '@/hooks/use-mounted';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { countUnreadNotifications } from '@/services/notification-service';

export const NOTIFICATIONS_QUERY_KEY = 'buyer-notifications';

/**
 * Unread count + realtime invalidation. Falls back to a 60s poll (and window
 * focus) when the Realtime channel is unavailable.
 */
export function useBuyerNotifications() {
  const mounted = useMounted();
  const isAuthenticated = useVaultStore((s) => s.isAuthenticated);
  const enabled = mounted && isAuthenticated;
  const queryClient = useQueryClient();

  const unreadQuery = useQuery({
    queryKey: [NOTIFICATIONS_QUERY_KEY, 'unread'],
    queryFn: countUnreadNotifications,
    enabled,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    staleTime: 15_000,
  });

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let channel: ReturnType<ReturnType<typeof createSupabaseBrowserClient>['channel']> | null =
      null;
    const supabase = createSupabaseBrowserClient();

    void supabase.auth.getUser().then(({ data }) => {
      const userId = data.user?.id;
      if (cancelled || !userId) return;
      channel = supabase
        .channel(`buyer-notifications-${userId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'notifications',
            filter: `user_id=eq.${userId}`,
          },
          () => {
            void queryClient.invalidateQueries({ queryKey: [NOTIFICATIONS_QUERY_KEY] });
          },
        )
        .subscribe();
    });

    return () => {
      cancelled = true;
      if (channel) void supabase.removeChannel(channel);
    };
  }, [enabled, queryClient]);

  return {
    enabled,
    unreadCount: enabled ? (unreadQuery.data ?? 0) : 0,
    queryClient,
  };
}
