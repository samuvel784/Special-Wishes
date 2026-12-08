import { supabase } from '@/lib/supabaseClient';

/** What pays for the next new greeting. Decided by the database (create_greeting); this is only for display. */
export interface CreationQuota {
  server_now: string;
  free: { limit: number; used: number; remaining: number };
  plan: null | {
    plan_id: string; name: string;
    daily_limit: number; daily_used: number; monthly_limit: number; monthly_used: number;
    expires_at: string; monthly_resets_at: string;
  };
  tokens: { balance: number; cost: number };
  next_source: 'free' | 'plan' | 'tokens' | 'none';
  can_create: boolean;
  next_reset_at: string;
}

/** null = the quota function is unavailable (for example the migration is not applied yet). Callers must not assume. */
export async function fetchCreationQuota(): Promise<CreationQuota | null> {
  const { data, error } = await supabase.rpc('get_creation_quota');
  if (error || !data) return null;
  return data as CreationQuota;
}

/** "3:00 AM IST" first (the reset is defined in IST), then the same instant in the visitor's own time zone. */
export function formatReset(iso: string): { ist: string; local: string } {
  const d = new Date(iso);
  const opts: Intl.DateTimeFormatOptions = { weekday: 'short', hour: 'numeric', minute: '2-digit' };
  return {
    // en-IN prints "am/pm" in lower case; keep it consistent with the rest of the UI ("3:00 AM IST").
    ist: new Intl.DateTimeFormat('en-IN', { ...opts, timeZone: 'Asia/Kolkata' }).format(d).replace(/\b(am|pm)\b/i, (m) => m.toUpperCase()) + ' IST',
    local: new Intl.DateTimeFormat(undefined, { ...opts, timeZoneName: 'short' }).format(d),
  };
}

export function describeNextSource(q: CreationQuota | null): string {
  if (!q) return '';
  switch (q.next_source) {
    case 'free': return 'This uses your free daily creation.';
    case 'plan': return `This uses your ${q.plan?.name ?? 'plan'} allowance (${(q.plan?.daily_used ?? 0) + 1} of ${q.plan?.daily_limit} today).`;
    case 'tokens': return `This costs ${q.tokens.cost} tokens (you have ${q.tokens.balance}).`;
    default: return 'No creations are available right now.';
  }
}
