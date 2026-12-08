import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Gift, Coins, CalendarClock } from 'lucide-react';
import { fetchCreationQuota, formatReset, type CreationQuota } from '@/lib/quota';

/** Today's creation allowance, from the server. Editing greetings is always free and is not counted here. */
export function CreationAllowanceCard() {
  const [q, setQ] = useState<CreationQuota | null>(null);
  useEffect(() => { void fetchCreationQuota().then(setQ); }, []);
  if (!q) return null;
  const reset = formatReset(q.next_reset_at);
  return (
    <section aria-labelledby="allowance-heading" data-testid="creation-allowance" className="mb-6 rounded-2xl border border-slate-200/60 dark:border-white/10 bg-white/70 dark:bg-white/5 p-4 shadow-sm backdrop-blur sm:p-5">
      <h2 id="allowance-heading" className="mb-3 text-sm font-semibold text-muted-foreground">Your creations</h2>
      <dl className="grid gap-4 text-sm sm:grid-cols-3">
        <div>
          <dt className="flex items-center gap-1.5 text-muted-foreground"><Gift className="h-4 w-4" aria-hidden="true" /> Free today</dt>
          <dd className="text-lg font-bold" data-testid="allowance-free">{q.free.remaining} of {q.free.limit} left</dd>
        </div>
        <div>
          <dt className="flex items-center gap-1.5 text-muted-foreground"><CalendarClock className="h-4 w-4" aria-hidden="true" /> {q.plan ? q.plan.name : 'Plan'}</dt>
          <dd className="font-semibold" data-testid="allowance-plan">
            {q.plan ? `${q.plan.daily_limit - q.plan.daily_used} left today · ${q.plan.monthly_limit - q.plan.monthly_used} left this period` : 'No active plan'}
          </dd>
        </div>
        <div>
          <dt className="flex items-center gap-1.5 text-muted-foreground"><Coins className="h-4 w-4" aria-hidden="true" /> Tokens</dt>
          <dd className="font-semibold" data-testid="allowance-tokens">{q.tokens.balance} <span className="font-normal text-muted-foreground">({q.tokens.cost} per extra creation)</span></dd>
        </div>
      </dl>
      <p className="mt-3 text-xs text-muted-foreground" data-testid="allowance-reset">
        Free creations reset daily at 3:00 AM IST. Next reset: <strong>{reset.ist}</strong> ({reset.local}). Editing a greeting never uses an allowance or tokens.
        {' '}<Link to="/premium" className="font-medium text-rose-600 underline underline-offset-2">Plans and tokens</Link>
      </p>
    </section>
  );
}
