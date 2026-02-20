// src/components/StarryBackground.tsx
// ─────────────────────────────────────────────────────────────────────────────
// Drop this component inside ANY page as the very first child.
// It is fixed/absolute, pointer-events:none, so it never blocks clicks.
//
// USAGE:
//   import StarryBackground from '@/components/StarryBackground';
//   <div className="relative min-h-screen">
//     <StarryBackground />
//     {/* your page content here */}
//   </div>
// ─────────────────────────────────────────────────────────────────────────────

import { useMemo } from 'react';

interface StarryBackgroundProps {
  /** Number of twinkling stars  (default 100) */
  starCount?: number;
  /** Show the left pink glow blob  (default true) */
  pinkBlob?: boolean;
  /** Show the right purple glow blob  (default true) */
  purpleBlob?: boolean;
  /** Extra third blob in centre  (default false) */
  centreBlob?: boolean;
  /** Base background colour  (default #07060f) */
  bgColor?: string;
  /** Use position:fixed (full-viewport) or position:absolute (parent-relative) */
  fixed?: boolean;
}

const StarryBackground = ({
  starCount   = 100,
  pinkBlob    = true,
  purpleBlob  = true,
  centreBlob  = false,
  bgColor     = '#07060f',
  fixed       = true,
}: StarryBackgroundProps) => {

  // Memoised so star positions never re-randomise on re-renders
  const stars = useMemo(() =>
    Array.from({ length: starCount }, (_, i) => ({
      id:       i,
      left:     `${Math.random() * 100}%`,
      top:      `${Math.random() * 100}%`,
      size:     1 + Math.random() * 2.5,
      duration: 2  + Math.random() * 3,
      delay:    Math.random() * 6,
    })),
  [starCount]);

  const pos = fixed ? 'fixed' : 'absolute';

  return (
    <>
      {/* ── Inline keyframes (injected once, harmless if duplicated) ──── */}
      <style>{`
        @keyframes sb-twinkle {
          0%,100% { opacity:.1;  transform:scale(.65); }
          30%      { opacity:.55; transform:scale(1);   }
          60%      { opacity:1;   transform:scale(1.35);}
        }
        @keyframes sb-blob-a {
          0%,100% { transform:scale(1)   translate(0px,   0px);  }
          33%      { transform:scale(1.08) translate(22px, -18px); }
          66%      { transform:scale(.95) translate(-14px,  12px); }
        }
        @keyframes sb-blob-b {
          0%,100% { transform:scale(1)   translate(0px,   0px);  }
          33%      { transform:scale(1.1) translate(-20px, 16px); }
          66%      { transform:scale(.96) translate(18px, -14px); }
        }
        @keyframes sb-blob-c {
          0%,100% { transform:scale(1)   translate(0px, 0px);   }
          50%      { transform:scale(1.12) translate(10px,-24px); }
        }
        @keyframes sb-drift {
          0%   { transform:translateX(0)   translateY(0); }
          25%  { transform:translateX(8px) translateY(-6px); }
          50%  { transform:translateX(0)   translateY(-12px); }
          75%  { transform:translateX(-8px) translateY(-6px); }
          100% { transform:translateX(0)   translateY(0); }
        }
      `}</style>

      {/* ── Solid background fill ──────────────────────────────────────── */}
      <div
        aria-hidden="true"
        style={{
          position:     pos,
          inset:        0,
          background:   bgColor,
          zIndex:       0,
          pointerEvents:'none',
        }}
      />

      {/* ── Subtle noise/grain texture overlay ────────────────────────── */}
      <div
        aria-hidden="true"
        style={{
          position:     pos,
          inset:        0,
          zIndex:       0,
          pointerEvents:'none',
          opacity:      0.035,
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
          backgroundSize: '180px 180px',
        }}
      />

      {/* ── Stars ─────────────────────────────────────────────────────── */}
      <div
        aria-hidden="true"
        style={{
          position:     pos,
          inset:        0,
          overflow:     'hidden',
          pointerEvents:'none',
          zIndex:       1,
        }}
      >
        {stars.map(s => (
          <div
            key={s.id}
            style={{
              position:        'absolute',
              left:            s.left,
              top:             s.top,
              width:           `${s.size}px`,
              height:          `${s.size}px`,
              borderRadius:    '50%',
              background:      '#ffffff',
              boxShadow:       `0 0 ${s.size * 2}px rgba(255,255,255,0.6)`,
              animation:       `sb-twinkle ${s.duration}s ease-in-out infinite`,
              animationDelay:  `${s.delay}s`,
              willChange:      'opacity, transform',
            }}
          />
        ))}
      </div>

      {/* ── Shooting-star streaks (5 slow diagonal lines) ─────────────── */}
      <div
        aria-hidden="true"
        style={{
          position:     pos,
          inset:        0,
          overflow:     'hidden',
          pointerEvents:'none',
          zIndex:       1,
        }}
      >
        {[
          { top:'12%', delay:'0s',  dur:'6s'  },
          { top:'28%', delay:'2.5s',dur:'7s'  },
          { top:'45%', delay:'4s',  dur:'5.5s'},
          { top:'62%', delay:'1.5s',dur:'8s'  },
          { top:'78%', delay:'3s',  dur:'6.5s'},
        ].map((streak, i) => (
          <div
            key={i}
            style={{
              position:   'absolute',
              top:        streak.top,
              left:       '-10%',
              width:      '120px',
              height:     '1.5px',
              background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.55), transparent)',
              borderRadius:'99px',
              animation:  `sb-drift ${streak.dur} ease-in-out infinite`,
              animationDelay: streak.delay,
              transform:  'rotate(-18deg)',
              opacity:    0.4,
              filter:     'blur(0.5px)',
            }}
          />
        ))}
      </div>

      {/* ── Pink blob – top-left ──────────────────────────────────────── */}
      {pinkBlob && (
        <div
          aria-hidden="true"
          style={{
            position:     pos,
            top:          '-140px',
            left:         '-140px',
            width:        '560px',
            height:       '560px',
            borderRadius: '50%',
            background:   'radial-gradient(circle, rgba(244,63,94,0.13) 0%, transparent 68%)',
            filter:       'blur(60px)',
            animation:    'sb-blob-a 11s ease-in-out infinite',
            pointerEvents:'none',
            zIndex:       0,
          }}
        />
      )}

      {/* ── Purple blob – bottom-right ────────────────────────────────── */}
      {purpleBlob && (
        <div
          aria-hidden="true"
          style={{
            position:     pos,
            bottom:       '-140px',
            right:        '-140px',
            width:        '580px',
            height:       '580px',
            borderRadius: '50%',
            background:   'radial-gradient(circle, rgba(168,85,247,0.12) 0%, transparent 68%)',
            filter:       'blur(60px)',
            animation:    'sb-blob-b 14s ease-in-out infinite',
            pointerEvents:'none',
            zIndex:       0,
          }}
        />
      )}

      {/* ── Optional centre rose-gold blob ───────────────────────────── */}
      {centreBlob && (
        <div
          aria-hidden="true"
          style={{
            position:     pos,
            top:          '50%',
            left:         '50%',
            transform:    'translate(-50%,-50%)',
            width:        '480px',
            height:       '480px',
            borderRadius: '50%',
            background:   'radial-gradient(circle, rgba(251,113,133,0.07) 0%, transparent 68%)',
            filter:       'blur(55px)',
            animation:    'sb-blob-c 9s ease-in-out infinite',
            pointerEvents:'none',
            zIndex:       0,
          }}
        />
      )}
    </>
  );
};

export default StarryBackground;