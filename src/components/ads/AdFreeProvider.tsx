import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { AdFreeContext, type AdFreeState, type AdFreeStatus } from './ad-free-context';

type Snapshot = Pick<AdFreeState, 'status' | 'expiresAt' | 'configured' | 'tokenCost' | 'durationDays'>;

const EMPTY: Snapshot = { status: 'loading', expiresAt: null, configured: false, tokenCost: null, durationDays: null };
const MAX_RECHECK_MS = 6 * 60 * 60 * 1000; // never sleep longer than 6h (also stays under setTimeout's ceiling)

interface StatusPayload {
  authenticated?: boolean;
  active?: boolean;
  expires_at?: string | null;
  seconds_remaining?: number;
  configured?: boolean;
  token_cost?: number | null;
  duration_days?: number | null;
}

/**
 * Single source of truth for "may this viewer be shown ads?".
 * The answer comes from the server (get_ad_free_status RPC, which uses the signed-in user's own
 * auth.uid()), never from client-side flags. The viewer's OWN entitlement controls their ads; a
 * greeting creator's entitlement never affects recipients because it is keyed to whoever is signed in here.
 */
export function AdFreeProvider({ children }: { children: ReactNode }) {
  const [snap, setSnap] = useState<Snapshot>(EMPTY);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const seq = useRef(0);

  const refresh = useCallback(async () => {
    const mine = ++seq.current;
    clearTimeout(timer.current);
    const commit = (s: Snapshot) => { if (mine === seq.current) setSnap(s); };

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return commit({ ...EMPTY, status: 'inactive' });

      const { data, error } = await supabase.rpc('get_ad_free_status');
      if (mine !== seq.current) return;
      if (error || !data) return commit({ ...EMPTY, status: 'error' });

      const p = data as StatusPayload;
      const status: AdFreeStatus = p.active === true ? 'active' : 'inactive';
      commit({
        status,
        expiresAt: status === 'active' ? p.expires_at ?? null : null,
        configured: p.configured === true,
        tokenCost: p.token_cost ?? null,
        durationDays: p.duration_days ?? null,
      });

      if (status === 'active') {
        // Re-check when the server says the entitlement ends (uses server-computed seconds, not the device clock).
        // A missing value falls back to a minute rather than hammering the RPC every second.
        const seconds = typeof p.seconds_remaining === 'number' ? p.seconds_remaining : 60;
        const ms = Math.max(1000, Math.min(seconds * 1000 + 1500, MAX_RECHECK_MS));
        timer.current = setTimeout(() => { void refresh(); }, ms);
      }
    } catch {
      commit({ ...EMPTY, status: 'error' });
    }
  }, []);

  useEffect(() => {
    void refresh();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') void refresh();
    });
    const pending = seq; // stable ref object: invalidate any in-flight request on unmount
    return () => {
      subscription.unsubscribe();
      clearTimeout(timer.current);
      pending.current += 1;
    };
  }, [refresh]);

  const value = useMemo<AdFreeState>(
    () => ({ ...snap, canShowAds: snap.status === 'inactive' || snap.status === 'error', refresh }),
    [snap, refresh],
  );
  return <AdFreeContext.Provider value={value}>{children}</AdFreeContext.Provider>;
}
