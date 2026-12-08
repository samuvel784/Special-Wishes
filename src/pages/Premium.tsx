import PageLayout from "@/components/PageLayout";
import { CreationPlansSection } from "@/components/CreationPlansSection";
import { Check, Coins, Sparkles } from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from '@/lib/supabaseClient';
import { applyPageMeta } from '@/lib/pageMeta';
import { greetingsForTokens, tokensForAmount, TOKENS_PER_GREETING } from '@/lib/tokenPricing';
import type { User } from '@supabase/supabase-js';
import { toast } from 'sonner';

interface CashfreeCheckoutOptions {
  paymentSessionId: string;
  redirectTarget?: '_self' | '_blank' | '_modal';
}

interface CashfreeSdk {
  checkout(options: CashfreeCheckoutOptions): Promise<unknown> | void;
}

declare global {
  interface Window {
    Cashfree?: new (options: { mode: 'sandbox' | 'production' }) => CashfreeSdk;
  }
}

const Premium = () => {
  // ─── STATE ─────────────────────────────────────────────────────────────────
  const [loading, setLoading] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    applyPageMeta({
      title: "Plans & Pricing",
      description: "Choose a creation plan for a daily allowance, or buy a one-time token top-up. Each animated greeting costs 100 tokens, and purchased tokens never expire.",
    });
  }, []);

  const starfield = useMemo(() => (
    Array.from({ length: 90 }).map((_, i) => ({
      id: i,
      left: Math.random() * 100,
      top: Math.random() * 100,
      size: 1 + Math.random() * 2.5,
      duration: 2 + Math.random() * 3,
      delay: Math.random() * 5
    }))
  ), []);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data?.user ?? null);
    });
  }, []);

  // ─── CASHFREE INTEGRATION ──────────────────────────────────────────────────
  const CASHFREE_ORDER_API = `${import.meta.env.VITE_API_BASE}/api/payment/create-order`;

  const loadCashfreeSdk = (): Promise<void> => {
    return new Promise((resolve, reject) => {
      if (window.Cashfree) { resolve(); return; }

      const script = document.createElement("script");
      script.src = "https://sdk.cashfree.com/js/ui/2.0.0/cashfree.prod.js";
      script.onload = () => resolve();
      script.onerror = () => reject(new Error("Failed to load Cashfree SDK"));
      document.body.appendChild(script);
    });
  };

  // 1️⃣ Create order from backend
  // NOTE: token counts are decided by the SERVER from the amount (backend/lib/cashfree.js).
  // The browser cannot ask for a token quantity, so this only sends the price (token packs)
  // or a database plan id (subscription plans).
  const handleActivatePlan = async (
    planAmount: number,
    planId: string,
    dbPlanId?: string
  ) => {
    if (!user) {
      navigate("/google-auth");
      return;
    }

    try {
      setLoading(planId);

      if (!import.meta.env.VITE_API_BASE) {
        toast.error("Payments are not configured on this deployment.");
        return;
      }

      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (!accessToken) {
        navigate("/google-auth");
        return;
      }

      const response = await fetch(CASHFREE_ORDER_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          // A creation plan is identified by id only: its price is read from the database on the server.
          ...(dbPlanId ? { planId: dbPlanId } : { amount: planAmount }),
          customerName: user.user_metadata?.full_name || "Customer",
          customerEmail: user.email,
          customerPhone: user.user_metadata?.phone || "9999999999",
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data?.message || "Order creation failed");
      }

      const sessionId = data.paymentSessionId;

      if (!sessionId) {
        throw new Error("No payment session id received");
      }

      await loadCashfreeSdk();
      if (!window.Cashfree) throw new Error("Cashfree SDK unavailable");

      const cashfree = new window.Cashfree({
        mode: import.meta.env.VITE_CASHFREE_ENV === "sandbox" ? "sandbox" : "production",
      });

      cashfree.checkout({
        paymentSessionId: sessionId,
        redirectTarget: "_self",
      });

    } catch (error) {
      console.error("Payment error:", error);
      toast.error("Failed to start payment. Please try again.");
    } finally {
      setLoading(null);
    }
  };

  // ─── TOKEN PACKS ──────────────────────────────────────────────────────────
  // One-time token top-ups. Token counts are DERIVED from the server's own pricing rule
  // (src/lib/tokenPricing.ts mirrors backend/lib/cashfree.js), so the card can never promise a
  // different balance than the payment actually credits. Insertion order says "Subscription
  // Method", which was wrong: these are one-time purchases.
  const tokenPacks = [
    {
      id: "starter",
      name: "Starter Pack",
      price: 5,
      description: "A small top-up for a single greeting",
      isPopular: false,
      accent: "#f43f5e",
      accentSoft: "rgba(244,63,94,0.12)",
      buttonShadow: "rgba(244,63,94,0.35)",
      gradient: "linear-gradient(135deg, #e11d48, #e7e7e7c7)",
      barGradient: "linear-gradient(90deg, #e11d48, #f43f5e, #fb7185)",
    },
    {
      id: "pro",
      name: "Pro Pack",
      price: 20,
      description: "A little extra for a few celebrations",
      isPopular: true,
      accent: "#a855f7",
      accentSoft: "rgba(168,85,247,0.12)",
      buttonShadow: "rgba(168,85,247,0.4)",
      gradient: "linear-gradient(135deg, #7c3aed, #e7e7e7c7)",
      barGradient: "linear-gradient(90deg, #7c3aed, #a855f7, #c084fc)",
    },
    {
      id: "premium",
      name: "Premium Pack",
      price: 100,
      description: "For a busy year of celebrations",
      isPopular: false,
      accent: "#d414df",
      accentSoft: "rgba(179, 29, 137, 0.41)",
      buttonShadow: "rgba(255, 0, 242, 0.31)",
      gradient: "linear-gradient(135deg, #fc08f4, #e7e7e7a9)",
      barGradient: "linear-gradient(90deg, #db2398, #bd3aa7, #b90a84)",
    },
    {
      id: "elite",
      name: "Elite Pack",
      price: 200,
      description: "A large top-up for regular senders",
      isPopular: false,
      accent: "#0ea5e9",
      accentSoft: "rgba(14,165,233,0.12)",
      buttonShadow: "rgba(14,165,233,0.35)",
      gradient: "linear-gradient(135deg, #0284c7, #e7e7e7c7)",
      barGradient: "linear-gradient(90deg, #0284c7, #0ea5e9, #38bdf8)",
    },
  ].map((pack) => {
    const tokens = tokensForAmount(pack.price);
    const greetingCount = greetingsForTokens(tokens);
    return {
      ...pack,
      tokens,
      greetingCount,
      badge: `${greetingCount} ${greetingCount === 1 ? 'Greeting' : 'Greetings'}`,
      features: [
        `Up to ${greetingCount} animated greetings`,
        '2D envelope animations',
        'Background music & slideshow',
        'Mobile & desktop optimised',
        'Secure cloud storage',
        'Shareable link',
      ],
    };
  });

  return (
    <PageLayout>
      {/* ── Inline keyframes ─────────────────────────────────────────── */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:wght@300;400;500;600;700&display=swap');

        .prem-root {
          font-family: 'DM Sans', sans-serif;
          background: #07060f;
          min-height: 100%;
        }

        /* Stars */
        @keyframes twk {
          0%,100% { opacity:.15; transform:scale(.7); }
          50%      { opacity:.9;  transform:scale(1.3); }
        }

        /* Soft pulse for glow blobs */
        @keyframes blobPulse {
          0%,100% { transform:scale(1)   translateY(0px); }
          50%      { transform:scale(1.08) translateY(-12px); }
        }

        /* Card shimmer on hover */
        @keyframes shimmer {
          from { transform: translateX(-100%); }
          to   { transform: translateX(200%);  }
        }

        /* Spin for loader */
        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        /* Bounce-in for popular badge */
        @keyframes bounceIn {
          0%   { transform: translateX(-50%) scale(.5); opacity:0; }
          70%  { transform: translateX(-50%) scale(1.1); }
          100% { transform: translateX(-50%) scale(1);  opacity:1; }
        }

        /* ── Card styles ─────────────────────────── */
        .prem-card {
          position: relative;
          border-radius: 24px;
          overflow: hidden;
          background: rgba(255,255,255,0.04);
          border: 1.5px solid rgba(255,255,255,0.09);
          backdrop-filter: blur(18px);
          transition: transform .35s cubic-bezier(.34,1.56,.64,1),
                      box-shadow .35s ease,
                      border-color .35s ease;
          cursor: default;
        }

        /* HOVER — lift + glow, NO scale weirdness */
        .prem-card:hover {
          transform: translateY(-10px);
          border-color: var(--card-accent, rgba(255,255,255,0.2));
          box-shadow: 0 24px 60px var(--card-shadow, rgba(0,0,0,.5));
        }

        /* Popular card gets a permanent glow ring */
        .prem-card.popular {
          border-color: rgba(168,85,247,0.35);
          box-shadow: 0 0 0 1px rgba(168,85,247,0.18),
                      0 16px 48px rgba(168,85,247,0.18);
        }
        .prem-card.popular:hover {
          box-shadow: 0 0 0 1px rgba(168,85,247,0.4),
                      0 24px 64px rgba(168,85,247,0.3);
        }

        /* Shimmer layer */
        .prem-card .shimmer-layer {
          pointer-events: none;
          position: absolute;
          inset: 0;
          background: linear-gradient(
            105deg,
            transparent 40%,
            rgba(255,255,255,0.07) 50%,
            transparent 60%
          );
          transform: translateX(-100%);
          transition: none;
        }
        .prem-card:hover .shimmer-layer {
          animation: shimmer .7s ease forwards;
        }

        /* Top accent bar */
        .prem-card .accent-bar {
          position: absolute;
          top: 0; left: 0; right: 0;
          height: 3px;
          border-radius: 24px 24px 0 0;
        }

        /* Feature check dot */
        .check-dot {
          width: 20px; height: 20px;
          border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
        }

        /* Buy button */
        .buy-btn {
          width: 100%;
          padding: 15px;
          border: none;
          border-radius: 14px;
          font-family: 'DM Sans', sans-serif;
          font-size: 1rem;
          font-weight: 700;
          color: #fff;
          cursor: pointer;
          position: relative;
          overflow: hidden;
          transition: transform .2s ease, box-shadow .2s ease, opacity .2s ease;
          letter-spacing: .02em;
        }
        .buy-btn:hover:not(:disabled) {
          transform: translateY(-2px) scale(1.02);
        }
        .buy-btn:active:not(:disabled) {
          transform: scale(.97);
        }
        .buy-btn:disabled {
          opacity: .55;
          cursor: not-allowed;
        }
        .buy-btn .btn-shimmer {
          pointer-events: none;
          position: absolute;
          inset: 0;
          background: linear-gradient(
            105deg,
            transparent 35%,
            rgba(255,255,255,0.22) 50%,
            transparent 65%
          );
          transform: translateX(-100%);
        }
        .buy-btn:hover:not(:disabled) .btn-shimmer {
          animation: shimmer .6s ease forwards;
        }

        /* Spinner */
        .loader {
          display: inline-block;
          width: 18px; height: 18px;
          border: 2.5px solid rgba(255,255,255,.25);
          border-top-color: #fff;
          border-radius: 50%;
          animation: spin .7s linear infinite;
          vertical-align: middle;
          margin-right: 8px;
        }

        /* Popular badge */
        .popular-badge {
          position: absolute;
          top: 14px;
          left: 50%;
          transform: translateX(-50%);
          white-space: nowrap;
          background: linear-gradient(135deg, #7c3aed, #a855f7);
          color: #fff;
          font-size: .7rem;
          font-weight: 700;
          letter-spacing: .08em;
          padding: 5px 14px;
          border-radius: 99px;
          display: flex;
          align-items: center;
          gap: 5px;
          box-shadow: 0 4px 18px rgba(168,85,247,.45);
          animation: bounceIn .5s cubic-bezier(.34,1.56,.64,1) both;
          z-index: 10;
        }

        /* Token pill */
        .token-pill {
          display: flex;
          align-items: center;
          gap: 10px;
          border-radius: 14px;
          padding: 14px 16px;
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,255,255,0.08);
          margin-bottom: 22px;
        }

        /* Badge top-right */
        .corner-badge {
          position: absolute;
          top: 16px; right: 16px;
          background: rgba(255,255,255,0.07);
          border: 1px solid rgba(255,255,255,0.12);
          border-radius: 99px;
          padding: 4px 12px;
          font-size: .72rem;
          font-weight: 600;
          color: rgba(255,255,255,0.5);
          letter-spacing: .04em;
        }

        /* Divider */
        .prem-divider {
          height: 1px;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.08), transparent);
          margin: 20px 0;
        }
      `}</style>

      <div className="prem-root">
        {/* ── Starfield ───────────────────────────────────────────────── */}
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 0 }}>
          {starfield.map((star) => (
            <div key={star.id} style={{
              position: 'absolute',
              borderRadius: '50%',
              background: '#fff',
              left: `${star.left}%`,
              top: `${star.top}%`,
              width: `${star.size}px`,
              height: `${star.size}px`,
              animation: `twk ${star.duration}s ease-in-out infinite`,
              animationDelay: `${star.delay}s`,
            }} />
          ))}
        </div>

        {/* ── Glow blobs ──────────────────────────────────────────────── */}
        <div style={{
          position: 'absolute', top: '-80px', left: '-80px',
          width: '420px', height: '420px', borderRadius: '50%', zIndex: 0, pointerEvents: 'none',
          background: 'radial-gradient(circle, rgba(244,63,94,0.1) 0%, transparent 70%)',
          filter: 'blur(55px)', animation: 'blobPulse 8s ease-in-out infinite',
        }} />
        <div style={{
          position: 'absolute', bottom: '-80px', right: '-80px',
          width: '460px', height: '460px', borderRadius: '50%', zIndex: 0, pointerEvents: 'none',
          background: 'radial-gradient(circle, rgba(168,85,247,0.1) 0%, transparent 70%)',
          filter: 'blur(55px)', animation: 'blobPulse 10s ease-in-out infinite reverse',
        }} />

        {/* ── Main content ────────────────────────────────────────────── */}
        <div style={{ position: 'relative', zIndex: 1, maxWidth: '900px', margin: '0 auto', padding: '64px 20px 80px' }}>

          {/* Header */}
          <div style={{ textAlign: 'center', marginBottom: '56px' }}>

            {/* Eyebrow badge */}
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: '8px',
              background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.14)',
              borderRadius: '99px', padding: '7px 18px', marginBottom: '24px',
              backdropFilter: 'blur(12px)',
            }}>
              <Sparkles style={{ width: 15, height: 15, color: '#fbbf24' }} />
              <span style={{ color: 'rgba(255,255,255,0.78)', fontSize: '.82rem', fontWeight: 500, letterSpacing: '.06em' }}>
                TOKEN-BASED SYSTEM
              </span>
            </div>

            {/* Title */}
            <h1 style={{
              fontFamily: "'DM Serif Display', serif",
              fontSize: 'clamp(2.2rem, 5vw, 3.8rem)',
              color: '#fff',
              lineHeight: 1.15,
              margin: '0 0 18px',
              fontWeight: 400,
            }}>
              Choose Your{' '}
              <span style={{
                background: 'linear-gradient(135deg, #fb7185, #c084fc, #818cf8)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                fontStyle: 'italic',
              }}>
                Plan
              </span>
            </h1>

            {/* Subtitle */}
            <p style={{
              color: 'rgba(255,255,255,0.78)',
              fontSize: '1rem',
              maxWidth: '520px',
              margin: '0 auto',
              lineHeight: 1.7,
            }}>
              Pick a creation plan for a daily allowance, or a one-time token top-up.
              Every greeting costs{' '}
              <span style={{ color: 'rgba(255,255,255,0.8)', fontWeight: 600 }}>100 tokens</span>, and tokens never expire.
            </p>

            {/* Thin divider */}
            <div style={{
              width: '60px', height: '2px', borderRadius: '2px',
              background: 'linear-gradient(90deg,#f43f5e,#a855f7)',
              margin: '28px auto 0',
            }} />
          </div>

          <CreationPlansSection onBuy={(id) => handleActivatePlan(0, id, id)} loadingId={loading} />

          {/* ── Token top-ups heading ───────────────────────────────── */}
          <div style={{ textAlign: 'center', margin: '8px 0 28px' }}>
            <h2 style={{
              fontFamily: "'DM Serif Display', serif",
              color: '#fff',
              fontSize: '1.7rem',
              fontWeight: 400,
              margin: '0 0 6px',
            }}>
              Token Top-ups
            </h2>
            <p style={{ color: 'rgba(255,255,255,0.78)', fontSize: '.9rem', margin: 0 }}>
              Prefer pay-as-you-go? Buy tokens once — they never expire and work with every plan.
            </p>
          </div>

          {/* ── Cards grid ──────────────────────────────────────────── */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))',
            gap: '28px',
            alignItems: 'start',
          }}>
            {tokenPacks.map(plan => (
              <div
                key={plan.id}
                className={`prem-card${plan.isPopular ? ' popular' : ''}`}
                style={{
                  '--card-accent': plan.accent,
                  '--card-shadow': `${plan.accentSoft.replace('0.12', '0.35')}`,
                } as React.CSSProperties}
              >
                {/* Shimmer layer */}
                <div className="shimmer-layer" />

                {/* Top accent bar */}
                <div className="accent-bar" style={{
                  background: plan.barGradient,
                }} />

                {/* Popular badge */}
                {plan.isPopular && (
                  <div className="popular-badge">
                    <Sparkles style={{ width: 15, height: 28 }} />
                    MOST POPULAR
                  </div>
                )}

                {/* Corner badge */}
                {!plan.isPopular && <div className="corner-badge">{plan.badge}</div>}

                {/* ── Card body ──────────────────────────────────────── */}
                <div style={{ padding: plan.isPopular ? '52px 28px 28px' : '32px 28px 28px' }}>

                  {/* Plan name */}
                  <h3 style={{
                    fontFamily: "'DM Serif Display', serif",
                    color: '#fff',
                    fontSize: '1.45rem',
                    fontWeight: 400,
                    margin: '0 0 6px',
                  }}>
                    {plan.name}
                  </h3>
                  <p style={{ color: 'rgba(255,255,255,0.78)', fontSize: '.85rem', margin: '0 0 22px' }}>
                    {plan.description}
                  </p>

                  {/* Price */}
                  <div style={{ display: 'flex', alignItems: 'flex-end', gap: '6px', marginBottom: '6px' }}>
                    <span style={{ fontFamily: "'DM Serif Display',serif", fontSize: '3.6rem', color: '#fff', lineHeight: 1 }}>
                      ₹{plan.price}
                    </span>
                  </div>
                  <p style={{ color: 'rgba(255,255,255,0.78)', fontSize: '.78rem', marginBottom: '24px', letterSpacing: '.04em' }}>
                    One-time purchase · no auto-renewal
                  </p>

                  <div className="prem-divider" />

                  {/* Token pill */}
                  <div className="token-pill">
                    <Coins style={{ width: 26, height: 26, color: '#fb5624', flexShrink: 0 }} fill="currentColor" />
                    <div>
                      <div style={{ color: '#fff', fontWeight: 800, fontSize: '1.4rem', lineHeight: 1 }}>
                        {plan.tokens} Tokens
                      </div>
                      <div style={{ color: 'rgba(255,255,255,0.78)', fontSize: '.75rem', marginTop: '3px' }}>
                        About {plan.greetingCount} greeting{plan.greetingCount === 1 ? '' : 's'} at {TOKENS_PER_GREETING} tokens each
                      </div>
                    </div>
                  </div>

                  {/* Features */}
                  <ul style={{ listStyle: 'none', margin: '0 0 26px', padding: 0, display: 'flex', flexDirection: 'column', gap: '11px' }}>
                    {plan.features.map((f, i) => (
                      <li key={i} style={{ display: 'flex', alignItems: 'center', gap: '11px' }}>
                        <div className="check-dot" style={{ background: plan.accentSoft, border: `1px solid ${plan.accent}40` }}>
                          <Check style={{ width: 11, height: 11, color: plan.accent }} />
                        </div>
                        <span style={{ color: 'rgba(255,255,255,0.78)', fontSize: '.88rem', lineHeight: 1.4 }}>{f}</span>
                      </li>
                    ))}
                  </ul>

                  {/* ✅ BUY BUTTON */}
                  <button
                    className="buy-btn"
                    onClick={() => handleActivatePlan(plan.price, plan.id)}
                    disabled={loading !== null}
                    style={{
                      background: plan.gradient,
                      boxShadow: `0 8px 28px ${plan.buttonShadow}`,
                    }}
                  >
                    <div className="btn-shimmer" />
                    <span style={{ position: 'relative', zIndex: 1 }}>
                      {loading === plan.id
                        ? <><span className="loader" />Processing...</>
                        : `Buy Now · ₹${plan.price}`}
                    </span>
                  </button>

                  <p style={{
                    textAlign: 'center', color: 'rgba(255,255,255,0.78)',
                    fontSize: '.72rem', marginTop: '12px', lineHeight: 1.5,
                  }}>
                    Secure payment via Cashfree · Tokens added instantly
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Footer note */}
          <p style={{
            textAlign: 'center', color: 'rgba(255,255,255,0.78)',
            fontSize: '.8rem', marginTop: '48px', letterSpacing: '.04em',
          }}>
            Tokens never expire · Use anytime · Any occasion
          </p>
        </div>
      </div>
    </PageLayout>
  );
};

export default Premium;
