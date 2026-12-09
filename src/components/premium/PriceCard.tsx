import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface Accent {
  accent: string;
  accentSoft: string;
  shadow: string;
  gradient: string;
  bar: string;
}

interface PriceCardProps {
  accent: Accent;
  popular?: boolean;
  badge?: string;
  title: string;
  description?: string | null;
  price: string;
  priceNote: string;
  pillIcon: ReactNode;
  pillTitle: string;
  pillSub: string;
  features: string[];
  buttonLabel: ReactNode;
  onAction: () => void;
  disabled?: boolean;
  loading?: boolean;
  note: string;
  planId?: string;
}

/**
 * One creation-plan / token-pack card. Both premium carousels use this shell so the boxes keep
 * exactly the same size, spacing and structure. The button is pinned to the bottom so cards line up.
 */
export function PriceCard({
  accent,
  popular,
  badge,
  title,
  description,
  price,
  priceNote,
  pillIcon,
  pillTitle,
  pillSub,
  features,
  buttonLabel,
  onAction,
  disabled,
  loading,
  note,
  planId,
}: PriceCardProps) {
  return (
    <div
      className={cn('prem-card h-full', popular && 'popular')}
      style={{ '--card-accent': accent.accent, '--card-shadow': accent.shadow } as React.CSSProperties}
      data-plan-card={planId}
    >
      <div className="shimmer-layer" />
      <div className="accent-bar" style={{ background: accent.bar }} />
      {popular && <div className="popular-badge">MOST POPULAR</div>}
      {!popular && badge && <div className="corner-badge">{badge}</div>}

      <div
        className="flex h-full flex-col"
        style={{ padding: popular ? '48px 24px 24px' : '28px 24px 24px' }}
      >
        <h3 style={{
          fontFamily: "'DM Serif Display', serif",
          color: '#fff',
          fontSize: '1.45rem',
          fontWeight: 400,
          margin: '0 0 6px',
        }}>
          {title}
        </h3>
        {description && (
          <p style={{ color: 'rgba(255,255,255,0.78)', fontSize: '.85rem', margin: '0 0 18px' }}>
            {description}
          </p>
        )}

        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '6px', marginBottom: '6px' }}>
          <span style={{ fontFamily: "'DM Serif Display',serif", fontSize: '3.1rem', color: '#fff', lineHeight: 1 }}>
            ₹{price}
          </span>
        </div>
        <p style={{ color: 'rgba(255,255,255,0.78)', fontSize: '.78rem', marginBottom: '19px', letterSpacing: '.04em' }}>
          {priceNote}
        </p>

        <div className="prem-divider" />

        <div className="token-pill">
          <span style={{ color: accent.accent, flexShrink: 0, display: 'flex' }}>{pillIcon}</span>
          <div>
            <div style={{ color: '#fff', fontWeight: 800, fontSize: '1.25rem', lineHeight: 1 }}>
              {pillTitle}
            </div>
            <div style={{ color: 'rgba(255,255,255,0.78)', fontSize: '.75rem', marginTop: '3px' }}>
              {pillSub}
            </div>
          </div>
        </div>

        <ul style={{ listStyle: 'none', margin: '0 0 26px', padding: 0, display: 'flex', flexDirection: 'column', gap: '11px' }}>
          {features.map((f) => (
            <li key={f} style={{ display: 'flex', alignItems: 'center', gap: '11px' }}>
              <div className="check-dot" style={{ background: accent.accentSoft, border: `1px solid ${accent.accent}40` }}>
                <Check style={{ width: 11, height: 11, color: accent.accent }} />
              </div>
              <span style={{ color: 'rgba(255,255,255,0.78)', fontSize: '.88rem', lineHeight: 1.4 }}>{f}</span>
            </li>
          ))}
        </ul>

        <div style={{ marginTop: 'auto' }}>
          <button
            className="buy-btn"
            onClick={onAction}
            disabled={disabled}
            style={{ background: accent.gradient, boxShadow: `0 8px 28px ${accent.shadow}` }}
          >
            <div className="btn-shimmer" />
            <span style={{ position: 'relative', zIndex: 1 }}>
              {loading ? <><span className="loader" />Processing...</> : buttonLabel}
            </span>
          </button>

          <p style={{
            textAlign: 'center', color: 'rgba(255,255,255,0.78)',
            fontSize: '.72rem', marginTop: '12px', lineHeight: 1.5,
          }}>
            {note}
          </p>
        </div>
      </div>
    </div>
  );
}
