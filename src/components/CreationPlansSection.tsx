import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { Button } from '@/components/ui/button';

interface DbPlan {
  id: string; name: string; description: string | null; price_inr: number;
  duration_days: number; daily_creations: number; monthly_creations: number; ad_free_days: number;
}

/**
 * Creation plans, straight from the database: nothing is hard-coded or invented. Only plans the owner has
 * fully configured AND switched on are visible (RLS), so with no active plan this renders nothing at all.
 */
export function CreationPlansSection({ onBuy, loadingId }: { onBuy: (planId: string) => void; loadingId: string | null }) {
  const [plans, setPlans] = useState<DbPlan[]>([]);

  useEffect(() => {
    let live = true;
    supabase.from('plans')
      .select('id,name,description,price_inr,duration_days,daily_creations,monthly_creations,ad_free_days')
      .order('price_inr', { ascending: true })
      .then(({ data, error }) => { if (live && !error && data) setPlans(data as DbPlan[]); });
    return () => { live = false; };
  }, []);

  if (plans.length === 0) return null;
  return (
    <section aria-labelledby="creation-plans-heading" className="mx-auto mb-10 max-w-5xl px-4" data-testid="creation-plans">
      <h2 id="creation-plans-heading" className="mb-1 text-center font-display text-2xl font-bold text-white">Creation Plans</h2>
      <p className="mb-6 text-center text-sm text-white/70">
        More creations every day and every month. Tokens you have already bought keep working, and plans never convert or expire them.
      </p>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {plans.map((p) => (
          <article key={p.id} className="flex flex-col rounded-2xl border border-white/15 bg-white/10 p-5 text-white backdrop-blur transition-transform duration-300 hover:-translate-y-0.5 motion-reduce:transform-none" data-plan-card={p.id}>
            <h3 className="font-display text-xl font-semibold">{p.name}</h3>
            {p.description && <p className="mt-1 text-sm text-white/75">{p.description}</p>}
            <p className="mt-4 text-3xl font-bold">₹{Number(p.price_inr).toString()}<span className="ml-1 text-sm font-normal text-white/70">for {p.duration_days} days</span></p>
            <ul className="mt-4 space-y-1.5 text-sm text-white/90">
              <li>Up to {p.daily_creations} greetings per day</li>
              <li>Up to {p.monthly_creations} greetings per 30-day period</li>
              {p.ad_free_days > 0 && <li>{p.ad_free_days} days ad-free</li>}
              <li>Does not renew automatically</li>
            </ul>
            <Button type="button" variant="gradient" className="mt-5 w-full" disabled={loadingId !== null} onClick={() => onBuy(p.id)}>
              {loadingId === p.id ? 'Starting checkout…' : `Buy ${p.name}`}
            </Button>
          </article>
        ))}
      </div>
    </section>
  );
}
