import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Gift, Coins, CalendarClock, Check } from 'lucide-react';
import { fetchCreationQuota, formatReset, type CreationQuota } from '@/lib/quota';

/**
 * Today's creation allowance, from the server. The order matters and is shown explicitly:
 * the free daily greeting is used first, then an active paid plan, and only then tokens.
 * Editing greetings is always free and is not counted here.
 */
export function CreationAllowanceCard() {
  const [q, setQ] = useState<CreationQuota | null>(null);
  useEffect(() => { void fetchCreationQuota().then(setQ); }, []);
  if (!q) return null;
  const reset = formatReset(q.next_reset_at);

  const stepClass = (active: boolean) =>
    `rounded-xl border p-3 transition-colors ${
      active
        ? 'border-primary/40 bg-primary/10'
        : 'border-slate-200/60 bg-background/40 dark:border-white/10'
    }`;

  const nextBadge = (active: boolean) => active ? (
    <span className="ml-2 rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
      Next
    </span>
  ) : null;

  return (
    <section aria-labelledby="allowance-heading" data-testid="creation-allowance" className="mb-6 rounded-2xl border border-slate-200/60 bg-white/70 p-4 shadow-sm backdrop-blur dark:border-white/10 dark:bg-white/5 sm:p-5">
      <h2 id="allowance-heading" className="mb-1 text-sm font-semibold text-muted-foreground">Your creations</h2>
      <p className="mb-3 text-xs text-muted-foreground">
        New greetings use these in order: free daily → paid plan → tokens.
      </p>

      <ol className="space-y-2.5">
        {/* 1. Free daily */}
        <li className={stepClass(q.next_source === 'free')}>
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">1</span>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center text-sm font-semibold">
                <Gift className="mr-1.5 h-4 w-4 text-primary" aria-hidden="true" />
                Free today
                {nextBadge(q.next_source === 'free')}
              </p>
              <p className="text-lg font-bold" data-testid="allowance-free">{q.free.remaining} of {q.free.limit} left</p>
              <p className="text-xs text-muted-foreground">Always used first, before any plan or tokens.</p>
            </div>
          </div>
        </li>

        {/* 2. Paid plan (only when one is active) */}
        <li className={stepClass(q.next_source === 'plan')}>
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">2</span>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center text-sm font-semibold">
                <CalendarClock className="mr-1.5 h-4 w-4 text-primary" aria-hidden="true" />
                {q.plan ? q.plan.name : 'Paid plan'}
                {nextBadge(q.next_source === 'plan')}
              </p>
              <p className="font-semibold" data-testid="allowance-plan">
                {q.plan
                  ? `${q.plan.daily_limit - q.plan.daily_used} left today · ${q.plan.monthly_limit - q.plan.monthly_used} left this period`
                  : 'No active plan'}
              </p>
              <p className="text-xs text-muted-foreground">
                {q.plan
                  ? 'Used after your free greeting, before tokens.'
                  : 'Skipped until you have an active plan; tokens come next.'}
              </p>
            </div>
          </div>
        </li>

        {/* 3. Tokens */}
        <li className={stepClass(q.next_source === 'tokens')}>
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">3</span>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center text-sm font-semibold">
                <Coins className="mr-1.5 h-4 w-4 text-primary" aria-hidden="true" />
                Tokens
                {nextBadge(q.next_source === 'tokens')}
              </p>
              <p className="font-semibold" data-testid="allowance-tokens">{q.tokens.balance} <span className="font-normal text-muted-foreground">({q.tokens.cost} per extra creation)</span></p>
              <p className="text-xs text-muted-foreground">Used only after the free and plan allowances are used up.</p>
            </div>
          </div>
        </li>
      </ol>

      <p className="mt-3 flex items-start gap-1.5 text-xs text-muted-foreground" data-testid="allowance-reset">
        <Check className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-primary" aria-hidden="true" />
        <span>
          Free creations reset daily at 3:00 AM IST. Next reset: <strong>{reset.ist}</strong> ({reset.local}). Editing a greeting never uses an allowance or tokens.
          {' '}<Link to="/premium" className="font-medium text-rose-600 underline underline-offset-2">Plans and tokens</Link>
        </span>
      </p>
    </section>
  );
}
