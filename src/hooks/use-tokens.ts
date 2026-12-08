import { useState, useEffect, useCallback, useRef } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabaseClient';

export function useTokens(userId: string | null) {
  const [tokens, setTokens] = useState(0);
  const [loading, setLoading] = useState(true);
  // Discards responses from an older user id (or from before unmount) so they cannot overwrite newer state.
  const seq = useRef(0);

  const fetchTokens = useCallback(async () => {
    const mine = ++seq.current;

    if (!userId) {
      setTokens(0);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('profiles')
        .select('tokens')
        .eq('id', userId)
        .maybeSingle();

      if (mine !== seq.current) return;
      if (error) throw error;
      setTokens(data?.tokens ?? 0);
    } catch (error) {
      if (mine !== seq.current) return;
      console.error('Error fetching tokens:', error);
      setTokens(0);
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, [userId]);

  // Fetch on mount and when userId changes
  useEffect(() => {
    void fetchTokens();
  }, [userId, fetchTokens]);

  // Realtime subscription for token updates
  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel(`profile-${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: `id=eq.${userId}`
        },
        (payload) => {
          const next = (payload.new as { tokens?: number }).tokens;
          if (typeof next === 'number') setTokens(next);
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId]);

  return { tokens, loading, refetch: fetchTokens };
}