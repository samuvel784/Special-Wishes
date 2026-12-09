import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabaseClient';
import { CalendarDays, Check, Gift } from 'lucide-react';

interface DbPlan {
  id: string; slug: string; name: string; description: string | null; price_inr: number;
  duration_days: number; daily_creations: number; monthly_creations: number; ad_free_days: number;
}

interface Accent {
  accent: string;
  accentSoft: string;
  shadow: string;
  gradient: string;
  bar: string;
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

/** Shared card shell so plans and token packs use exactly the same box structure. */
function CardShell({ accent, popular, badge, children }: {
  accent: Accent; popular?: boolean; badge?: string; children: React.ReactNode;
}) {
  return (
    <div
      className={`prem-card${popular ? ' popular' : ''}`}
      style={{ '--card-accent': accent.accent, '--card-shadow': accent.shadow } as React.CSSProperties}
    >
      <div className="shimmer-layer" />
      <div className="accent-bar" style={{ background: accent.bar }} />
      {popular && <div className="popular-badge">MOST POPULAR</div>}
      {!popular && badge && <div className="corner-badge">{badge}</div>}
      <div style={{ padding: popular ? '52px 28px 28px' : '32px 28px 28px' }}>{children}</div>
    </div>
  );
}

function Feature({ accent, children }: { accent: Accent; children: React.ReactNode }) {
  return (
    <li style={{ display: 'flex', alignItems: 'center', gap: '11px' }}>
      <div className="check-dot" style={{ background: accent.accentSoft, border: `1px solid ${accent.accent}40` }}>
        <Check style={{ width: 11, height: 11, color: accent.accent }} />
      </div>
      <span style={{ color: 'rgba(255,255,255,0.78)', fontSize: '.88rem', lineHeight: 1.4 }}>{children}</span>
    </li>
  );
}

/**
 * Creation plans, straight from the database: nothing is hard-coded or invented except the free plan,
 * which is a display-only summary of the free daily allowance that already exists. Paid plans appear
 * only when the owner has fully configured and switched them on (RLS). The cards use the same grid,
 * padding and structure as the token packs on /premium, and the free plan is always first.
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

  return (
    <section aria-labelledby="creation-plans-heading" className="mx-auto mb-12 w-full px-1" data-testid="creation-plans">
      <h2 id="creation-plans-heading" className="mb-1 text-center font-display text-2xl font-bold text-white">Creation Plans</h2>
      <p className="mb-7 text-center text-sm text-white/70">
        Start free with 1 greeting every day, or pick a plan for a bigger daily allowance. Pay once, no
        auto-renewal, and any tokens you already own stay yours.
      </p>

      {/* Exactly the same grid as the token top-ups. */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))',
        gap: '28px',
        alignItems: 'start',
      }}>
        {/* Free plan first. */}
        <CardShell accent={FREE_ACCENT} badge="FREE FOREVER">
          <h3 style={{
            fontFamily: "'DM Serif Display', serif",
            color: '#fff',
            fontSize: '1.45rem',
            fontWeight: 400,
            margin: '0 0 6px',
          }}>
            Free Plan
          </h3>
          <p style={{ color: 'rgba(255,255,255,0.78)', fontSize: '.85rem', margin: '0 0 22px' }}>
            Everything you need to send your first wishes.
          </p>

          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '6px', marginBottom: '6px' }}>
            <span style={{ fontFamily: "'DM Serif Display',serif", fontSize: '3.6rem', color: '#fff', lineHeight: 1 }}>
              ₹0
            </span>
          </div>
          <p style={{ color: 'rgba(255,255,255,0.78)', fontSize: '.78rem', marginBottom: '24px', letterSpacing: '.04em' }}>
            Free forever · no card needed
          </p>

          <div className="prem-divider" />

          <div className="token-pill">
            <Gift style={{ width: 26, height: 26, color: FREE_ACCENT.accent, flexShrink: 0 }} />
            <div>
              <div style={{ color: '#fff', fontWeight: 800, fontSize: '1.25rem', lineHeight: 1 }}>
                1 greeting
              </div>
              <div style={{ color: 'rgba(255,255,255,0.78)', fontSize: '.75rem', marginTop: '3px' }}>
                Every day · resets at midnight IST
              </div>
            </div>
          </div>

          <ul style={{ listStyle: 'none', margin: '0 0 26px', padding: 0, display: 'flex', flexDirection: 'column', gap: '11px' }}>
            {FREE_FEATURES.map((f) => <Feature key={f} accent={FREE_ACCENT}>{f}</Feature>)}
          </ul>

          <button
            className="buy-btn"
            onClick={() => navigate('/create')}
            style={{ background: FREE_ACCENT.gradient, boxShadow: `0 8px 28px ${FREE_ACCENT.shadow}` }}
          >
            <div className="btn-shimmer" />
            <span style={{ position: 'relative', zIndex: 1 }}>Start creating</span>
          </button>

          <p style={{
            textAlign: 'center', color: 'rgba(255,255,255,0.78)',
            fontSize: '.72rem', marginTop: '12px', lineHeight: 1.5,
          }}>
            No payment needed · ads keep this free
          </p>
        </CardShell>

        {plans.map((p, i) => {
          const c = ACCENTS[i % ACCENTS.length];
          const popular = p.duration_days === 30;
          const perThirty = p.duration_days <= 30
            ? `${unit(p.monthly_creations, 'greeting')} in ${unit(p.duration_days, 'day')}`
            : `${unit(p.monthly_creations, 'greeting')} per 30 days`;
          return (
            <CardShell key={p.id} accent={c} popular={popular} badge={badgeFor(plans, p)}>
              <div data-plan-card={p.id}>
                <h3 style={{
                  fontFamily: "'DM Serif Display', serif",
                  color: '#fff',
                  fontSize: '1.45rem',
                  fontWeight: 400,
                  margin: '0 0 6px',
                }}>
                  {p.name}
                </h3>
                {p.description && (
                  <p style={{ color: 'rgba(255,255,255,0.78)', fontSize: '.85rem', margin: '0 0 22px' }}>
                    {p.description}
                  </p>
                )}

                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '6px', marginBottom: '6px' }}>
                  <span style={{ fontFamily: "'DM Serif Display',serif", fontSize: '3.6rem', color: '#fff', lineHeight: 1 }}>
                    ₹{Number(p.price_inr).toString()}
                  </span>
                </div>
                <p style={{ color: 'rgba(255,255,255,0.78)', fontSize: '.78rem', marginBottom: '24px', letterSpacing: '.04em' }}>
                  for {unit(p.duration_days, 'day')} · one-time payment
                </p>

                <div className="prem-divider" />

                <div className="token-pill">
                  <CalendarDays style={{ width: 26, height: 26, color: c.accent, flexShrink: 0 }} />
                  <div>
                    <div style={{ color: '#fff', fontWeight: 800, fontSize: '1.25rem', lineHeight: 1 }}>
                      {unit(p.duration_days, 'day')}
                    </div>
                    <div style={{ color: 'rgba(255,255,255,0.78)', fontSize: '.75rem', marginTop: '3px' }}>
                      Active immediately after payment · no auto-renewal
                    </div>
                  </div>
                </div>

                <ul style={{ listStyle: 'none', margin: '0 0 26px', padding: 0, display: 'flex', flexDirection: 'column', gap: '11px' }}>
                  <Feature accent={c}>
                    Up to {unit(p.daily_creations + 1, 'greeting')} per day
                  </Feature>
                  <Feature accent={c}>
                    Includes your free 1 greeting every day
                  </Feature>
                  <Feature accent={c}>
                    Up to {perThirty}
                  </Feature>
                  <Feature accent={c}>
                    {p.ad_free_days > 0 ? `${unit(p.ad_free_days, 'day')} completely ad-free` : 'Ads shown as usual'}
                  </Feature>
                  <Feature accent={c}>All celebration animations</Feature>
                  <Feature accent={c}>Existing tokens keep working</Feature>
                </ul>

                <button
                  className="buy-btn"
                  onClick={() => onBuy(p.id)}
                  disabled={loadingId !== null}
                  style={{ background: c.gradient, boxShadow: `0 8px 28px ${c.shadow}` }}
                >
                  <div className="btn-shimmer" />
                  <span style={{ position: 'relative', zIndex: 1 }}>
                    {loadingId === p.id
                      ? <><span className="loader" />Processing...</>
                      : `Buy ${p.name} · ₹${Number(p.price_inr).toString()}`}
                  </span>
                </button>

                <p style={{
                  textAlign: 'center', color: 'rgba(255,255,255,0.78)',
                  fontSize: '.72rem', marginTop: '12px', lineHeight: 1.5,
                }}>
                  Secure payment via Cashfree · Plan activated instantly
                </p>
              </div>
            </CardShell>
          );
        })}
      </div>
    </section>
  );
}
