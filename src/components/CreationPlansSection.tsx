import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabaseClient';
import { CalendarDays, Gift } from 'lucide-react';
import { PlanCarousel } from '@/components/premium/PlanCarousel';
import { PriceCard, type Accent } from '@/components/premium/PriceCard';

interface DbPlan {
  id: string; slug: string; name: string; description: string | null; price_inr: number;
  duration_days: number; daily_creations: number; monthly_creations: number; ad_free_days: number;
}

/** Card accents, assigned in price order so the grid always looks the same. */
const ACCENTS: Accent[] = [
  {
    accent: '#f43f5e',
    accentSoft: 'rgba(244,63,94,0.12)',
    shadow: 'rgba(244,63,94,0.35)',
    gradient: 'linear-gradient(135deg, #e11d48, #fb7185)',
    bar: 'linear-gradient(90deg, #e11d48, #f43f5e, #fb7185)',
  },
  {
    accent: '#a855f7',
    accentSoft: 'rgba(168,85,247,0.12)',
    shadow: 'rgba(168,85,247,0.4)',
    gradient: 'linear-gradient(135deg, #7c3aed, #a855f7)',
    bar: 'linear-gradient(90deg, #7c3aed, #a855f7, #c084fc)',
  },
  {
    accent: '#0ea5e9',
    accentSoft: 'rgba(14,165,233,0.12)',
    shadow: 'rgba(14,165,233,0.35)',
    gradient: 'linear-gradient(135deg, #0284c7, #38bdf8)',
    bar: 'linear-gradient(90deg, #0284c7, #0ea5e9, #38bdf8)',
  },
  {
    accent: '#f59e0b',
    accentSoft: 'rgba(245,158,11,0.14)',
    shadow: 'rgba(245,158,11,0.35)',
    gradient: 'linear-gradient(135deg, #d97706, #fbbf24)',
    bar: 'linear-gradient(90deg, #d97706, #f59e0b, #fbbf24)',
  },
];

/** The always-available plan. It is UI-only: the free daily greeting comes from app_settings. */
const FREE_ACCENT: Accent = {
  accent: '#22c55e',
  accentSoft: 'rgba(34,197,94,0.14)',
  shadow: 'rgba(34,197,94,0.35)',
  gradient: 'linear-gradient(135deg, #15803d, #4ade80)',
  bar: 'linear-gradient(90deg, #15803d, #22c55e, #4ade80)',
};

const FREE_FEATURES = [
  '1 free greeting every day',
  'All celebration animations',
  '2D envelope animations',
  'Background music & slideshow',
  'Shareable link & secure storage',
  'Ads shown',
];

/** Percentage saved versus the 30-day plan, per day. Only meaningful for longer plans. */
function savingsPercent(plans: DbPlan[], plan: DbPlan): number | null {
  const monthly = plans.find((p) => p.duration_days === 30);
  if (!monthly || plan.duration_days < 30) return null;
  const monthlyPerDay = Number(monthly.price_inr) / monthly.duration_days;
  const planPerDay = Number(plan.price_inr) / plan.duration_days;
  if (!monthlyPerDay || planPerDay >= monthlyPerDay) return null;
  return Math.round((1 - planPerDay / monthlyPerDay) * 100);
}

/** "1 day" but "7 days". */
function unit(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

function badgeFor(plans: DbPlan[], plan: DbPlan): string {
  if (plan.duration_days <= 1) return '1-DAY PASS';
  if (plan.duration_days < 30) return 'FLEXIBLE';
  const saved = savingsPercent(plans, plan);
  const longest = plans.every((p) => p.duration_days <= plan.duration_days);
  if (longest && plan.duration_days > 30) return saved ? `BEST VALUE · SAVE ${saved}%` : 'BEST VALUE';
  if (saved) return `SAVE ${saved}%`;
  return 'BEST FOR MOST';
}

/**
 * Creation plans, straight from the database: nothing is hard-coded or invented except the free plan,
 * which is a display-only summary of the free daily allowance that already exists. Paid plans appear
 * only when the owner has fully configured and switched them on (RLS). The cards run in one centred
 * carousel: the active card is sharp, neighbours are blurred at the sides.
 */
export function CreationPlansSection({ onBuy, loadingId }: { onBuy: (planId: string) => void; loadingId: string | null }) {
  const [plans, setPlans] = useState<DbPlan[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    let live = true;
    supabase.from('plans')
      .select('id,slug,name,description,price_inr,duration_days,daily_creations,monthly_creations,ad_free_days')
      .order('price_inr', { ascending: true })
      .then(({ data, error }) => { if (live && !error && data) setPlans(data as DbPlan[]); });
    return () => { live = false; };
  }, []);

  const cards = [
    <PriceCard
      key="free"
      accent={FREE_ACCENT}
      badge="FREE FOREVER"
      title="Free Plan"
      description="Everything you need to send your first wishes."
      price="0"
      priceNote="Free forever · no card needed"
      pillIcon={<Gift style={{ width: 26, height: 26 }} />}
      pillTitle="1 greeting"
      pillSub="Every day · resets at midnight IST"
      features={FREE_FEATURES}
      buttonLabel="Start creating"
      onAction={() => navigate('/create')}
      note="No payment needed · ads keep this free"
    />,
    ...plans.map((p, i) => {
      const c = ACCENTS[i % ACCENTS.length];
      const popular = p.duration_days === 30;
      const perThirty = p.duration_days <= 30
        ? `${unit(p.monthly_creations, 'greeting')} in ${unit(p.duration_days, 'day')}`
        : `${unit(p.monthly_creations, 'greeting')} per 30 days`;
      return (
        <PriceCard
          key={p.id}
          planId={p.id}
          accent={c}
          popular={popular}
          badge={badgeFor(plans, p)}
          title={p.name}
          description={p.description}
          price={Number(p.price_inr).toString()}
          priceNote={`for ${unit(p.duration_days, 'day')} · one-time payment`}
          pillIcon={<CalendarDays style={{ width: 26, height: 26 }} />}
          pillTitle={unit(p.duration_days, 'day')}
          pillSub="Active immediately after payment · no auto-renewal"
          features={[
            `Up to ${unit(p.daily_creations + 1, 'greeting')} per day`,
            'Includes your free 1 greeting every day',
            `Up to ${perThirty}`,
            p.ad_free_days > 0 ? `${unit(p.ad_free_days, 'day')} completely ad-free` : 'Ads shown as usual',
            'All celebration animations',
            'Existing tokens keep working',
          ]}
          buttonLabel={`Buy ${p.name} · ₹${Number(p.price_inr).toString()}`}
          onAction={() => onBuy(p.id)}
          disabled={loadingId !== null}
          loading={loadingId === p.id}
          note="Secure payment via Cashfree · Plan activated instantly"
        />
      );
    }),
  ];

  const labels = ['Free Plan', ...plans.map((p) => p.name)];

  return (
    <section aria-labelledby="creation-plans-heading" className="mx-auto mb-12 w-full" data-testid="creation-plans">
      <h2 id="creation-plans-heading" className="mb-1 text-center font-display text-2xl font-bold text-white">Creation Plans</h2>
      <p className="mb-7 text-center text-sm text-white/70">
        Start free with 1 greeting every day, or pick a plan for a bigger daily allowance.
        <br className="hidden sm:block" />
        Pay once, no auto-renewal, and any tokens you already own stay yours.
      </p>

      <PlanCarousel ariaLabel="Creation plans" labels={labels}>
        {cards}
      </PlanCarousel>
    </section>
  );
}
