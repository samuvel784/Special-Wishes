import type { ReactNode } from 'react';
import type { AnimationId } from './animationTypes';

/**
 * Lightweight static art for gallery and library cards.
 *
 * Every scene gets a small, hand-drawn SVG poster (no photos, no canvas, no per-card animation), so a page
 * with 60 cards still paints cheaply. The art is intentionally abstract: it shows the *kind* of scene so a
 * visitor can tell fireworks from a cake at a glance before opening the greeting.
 */

const VIEW = {
  viewBox: '0 0 160 100',
  className: 'h-full w-full',
  preserveAspectRatio: 'xMidYMid slice' as const,
};

function Frame({ label, fill, children }: { label: string; fill: string; children?: ReactNode }) {
  return (
    <svg {...VIEW} role="img" aria-label={label}>
      <rect width="160" height="100" fill={fill} />
      {children}
    </svg>
  );
}

/** Evenly scattered dots; deterministic so the art never jumps between renders. */
function dots(count: number, point: (i: number) => { x: number; y: number; r?: number; fill: string }) {
  return Array.from({ length: count }).map((_, i) => {
    const p = point(i);
    return <circle key={i} cx={p.x} cy={p.y} r={p.r ?? 1} fill={p.fill} />;
  });
}

export function AnimationThumbnail({ id }: { id: AnimationId }) {
  switch (id) {
    case 'fireworks':
      return (
        <Frame label="Fireworks bursting in a night sky" fill="#0a0b25">
          {[[45, 38, '#ff6b9d'], [112, 30, '#ffd166'], [82, 62, '#6ee7ff']].map(([x, y, c], i) => (
            <g key={i} stroke={c as string} strokeWidth="1.6" strokeLinecap="round">
              {Array.from({ length: 14 }).map((_, k) => {
                const a = (k / 14) * 6.283;
                return (
                  <line
                    key={k}
                    x1={(x as number) + Math.cos(a) * 5}
                    y1={(y as number) + Math.sin(a) * 5}
                    x2={(x as number) + Math.cos(a) * 17}
                    y2={(y as number) + Math.sin(a) * 17}
                  />
                );
              })}
              <circle cx={x as number} cy={y as number} r="2" fill="#fff" stroke="none" />
            </g>
          ))}
        </Frame>
      );

    case 'particle-text':
      return (
        <Frame label="Glowing particles forming text" fill="#0b0a24">
          {Array.from({ length: 70 }).map((_, i) => {
            const a = i * 2.399;
            const r = 16 * Math.sqrt(i / 70) * 1.4;
            return <circle key={i} cx={38 + Math.cos(a) * r} cy={50 + Math.sin(a) * r} r="1.2" fill="#8b9bff" />;
          })}
          {Array.from({ length: 46 }).map((_, i) => (
            <circle
              key={`t${i}`}
              cx={84 + (i % 23) * 3.1}
              cy={42 + Math.floor(i / 23) * 14 + Math.sin(i) * 2}
              r="1.3"
              fill={i % 3 ? '#c4b5fd' : '#67e8f9'}
            />
          ))}
        </Frame>
      );

    case 'blossom':
      return (
        <Frame label="A flower blooming on a stem" fill="#26113b">
          <path d="M80 98 C 78 78, 84 62, 80 44" stroke="#4ade80" strokeWidth="2.4" fill="none" />
          <path d="M80 74 q-14 -4 -18 -14 q14 0 18 14z M80 62 q14 -4 18 -14 q-14 0 -18 14z" fill="#34d399" />
          {Array.from({ length: 8 }).map((_, i) => (
            <ellipse key={i} cx="80" cy="30" rx="5" ry="11" fill="#f9a8d4" transform={`rotate(${i * 45} 80 41)`} />
          ))}
          <circle cx="80" cy="41" r="4.5" fill="#fcd34d" />
        </Frame>
      );

    case 'dreamwave-galaxy':
      return (
        <Frame label="A purple and pink spiral galaxy" fill="#07051c">
          <defs>
            <radialGradient id="sw-thumb-galaxy">
              <stop offset="0" stopColor="#ffe6fa" />
              <stop offset="0.4" stopColor="#ff8fdc" stopOpacity="0.7" />
              <stop offset="1" stopColor="#7c5cff" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="80" cy="50" r="30" fill="url(#sw-thumb-galaxy)" />
          {Array.from({ length: 110 }).map((_, i) => {
            const r = Math.pow(i / 110, 0.7) * 60;
            const a = (i % 3) * 2.094 + r * 0.09;
            return (
              <circle
                key={i}
                cx={80 + Math.cos(a) * r}
                cy={50 + Math.sin(a) * r * 0.42}
                r="0.9"
                fill={r < 20 ? '#f9a8d4' : r < 40 ? '#c4b5fd' : '#93c5fd'}
              />
            );
          })}
        </Frame>
      );

    case 'ascii-christmas':
      return (
        <Frame label="A Christmas tree drawn with text characters" fill="#06122b">
          <g fontFamily="Courier New, monospace" fontSize="8" textAnchor="middle">
            <text x="80" y="12" fill="#fde047" fontSize="12">*</text>
            {['^', '*^*', '^*o^*', '*^*^*^*', '^o^*^*^o', '*^*^*^*^*'].map((row, i) => (
              <text key={i} x="80" y={22 + i * 9} fill={i % 2 ? '#22c55e' : '#16a34a'}>{row}</text>
            ))}
            <text x="80" y="78" fill="#a16207">|||</text>
          </g>
        </Frame>
      );

    case 'particle-heart':
      return (
        <Frame label="A heart drawn with trails of light" fill="#10081c">
          <defs>
            <linearGradient id="sw-thumb-heart" x1="0" x2="1">
              <stop offset="0" stopColor="#fbbf24" />
              <stop offset="0.5" stopColor="#a855f7" />
              <stop offset="1" stopColor="#4ade80" />
            </linearGradient>
          </defs>
          {[1, 0.75, 0.5].map((s, i) => (
            <path
              key={i}
              d="M80 82 C 20 44, 44 14, 80 38 C 116 14, 140 44, 80 82z"
              fill="none"
              stroke="url(#sw-thumb-heart)"
              strokeWidth={2.4 - i * 0.6}
              strokeLinecap="round"
              strokeDasharray="40 8"
              transform={`translate(80 50) scale(${s}) translate(-80 -50)`}
            />
          ))}
        </Frame>
      );

    case 'balloons-rise':
      return (
        <Frame label="Colourful balloons rising" fill="#0f1029">
          {[
            [42, 44, '#f472b6'],
            [70, 28, '#fbbf24'],
            [98, 40, '#38bdf8'],
            [122, 24, '#a78bfa'],
          ].map(([x, y, c], i) => (
            <g key={i}>
              <path d={`M${x} ${y} q-3 14 0 26`} stroke="rgba(255,255,255,0.35)" strokeWidth="0.9" fill="none" />
              <ellipse cx={x as number} cy={y as number} rx="8.5" ry="10.5" fill={c as string} />
              <ellipse cx={(x as number) - 2.5} cy={(y as number) - 3} rx="2.2" ry="3" fill="#fff" opacity="0.35" />
              <path d={`M${x} ${(y as number) + 10.5} l-2 3 h4 z`} fill={c as string} />
            </g>
          ))}
          {dots(10, (i) => ({ x: 12 + i * 15, y: 86 - (i % 3) * 8, r: 0.9, fill: 'rgba(255,255,255,0.35)' }))}
        </Frame>
      );

    case 'candle-cake':
      return (
        <Frame label="A birthday cake with lit candles" fill="#2a1030">
          <ellipse cx="80" cy="82" rx="46" ry="9" fill="#1b0a22" />
          <rect x="40" y="56" width="80" height="22" rx="4" fill="#f9a8d4" />
          <rect x="40" y="56" width="80" height="7" rx="3" fill="#fdf2f8" />
          <path d="M40 68 q10 6 20 0 q10 6 20 0 q10 6 20 0 q10 6 20 0" stroke="#ec4899" strokeWidth="2" fill="none" />
          {[56, 80, 104].map((x, i) => (
            <g key={x}>
              <rect x={x - 1.6} y={38} width="3.2" height="18" rx="1" fill={['#fcd34d', '#67e8f9', '#fcd34d'][i]} />
              <ellipse cx={x} cy={33} rx="3.2" ry="5" fill="#fbbf24" />
              <ellipse cx={x} cy={34.5} rx="1.4" ry="2.4" fill="#fff7d6" />
            </g>
          ))}
          {dots(12, (i) => ({ x: 18 + (i * 11) % 128, y: 16 + ((i * 7) % 26), r: 0.9, fill: i % 2 ? '#fde68a' : '#f9a8d4' }))}
        </Frame>
      );

    case 'confetti-pop':
      return (
        <Frame label="Confetti bursting out" fill="#10102a">
          {Array.from({ length: 36 }).map((_, i) => {
            const a = (i / 36) * 6.283;
            const r = 18 + ((i * 37) % 46);
            const x = 80 + Math.cos(a) * r;
            const y = 50 + Math.sin(a) * r * 0.8;
            const c = ['#f472b6', '#fbbf24', '#38bdf8', '#4ade80', '#a78bfa'][i % 5];
            return <rect key={i} x={x} y={y} width="3.4" height="5.4" rx="0.8" fill={c} transform={`rotate(${(i * 47) % 360} ${x} ${y})`} opacity="0.9" />;
          })}
          <circle cx="80" cy="50" r="6" fill="#fff" opacity="0.85" />
        </Frame>
      );

    case 'neon-sign':
      return (
        <Frame label="A glowing neon heart sign" fill="#0a0614">
          <path d="M80 74 C 44 50, 58 26, 80 44 C 102 26, 116 50, 80 74z" fill="none" stroke="#ff4fa3" strokeWidth="7" strokeLinejoin="round" opacity="0.18" />
          <path d="M80 74 C 44 50, 58 26, 80 44 C 102 26, 116 50, 80 74z" fill="none" stroke="#ff6bb5" strokeWidth="3" strokeLinejoin="round" />
          <path d="M80 74 C 44 50, 58 26, 80 44 C 102 26, 116 50, 80 74z" fill="none" stroke="#ffe3f1" strokeWidth="1" strokeLinejoin="round" />
          {dots(16, (i) => ({ x: 14 + ((i * 29) % 132), y: 12 + ((i * 17) % 76), r: 0.8, fill: 'rgba(255,150,200,0.5)' }))}
        </Frame>
      );

    case 'gift-box':
      return (
        <Frame label="A wrapped gift box" fill="#120a24">
          <rect x="46" y="46" width="68" height="42" rx="3" fill="#7c3aed" />
          <rect x="42" y="38" width="76" height="12" rx="3" fill="#a855f7" />
          <rect x="74" y="38" width="12" height="50" fill="#fbbf24" />
          <rect x="42" y="55" width="76" height="6" fill="#fbbf24" opacity="0.9" />
          <path d="M80 38 C 66 30, 58 22, 68 22 C 76 22, 80 32, 80 38" fill="#fbbf24" />
          <path d="M80 38 C 94 30, 102 22, 92 22 C 84 22, 80 32, 80 38" fill="#fbbf24" />
          <circle cx="80" cy="36" r="3" fill="#f59e0b" />
          {dots(10, (i) => ({ x: 16 + ((i * 37) % 128), y: 14 + ((i * 23) % 22), r: 0.9, fill: 'rgba(255,255,255,0.4)' }))}
        </Frame>
      );

    case 'clock-midnight':
      return (
        <Frame label="A clock striking midnight" fill="#0b0820">
          <circle cx="80" cy="50" r="34" fill="#141033" stroke="#fbbf24" strokeWidth="1.5" />
          <circle cx="80" cy="50" r="30" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="0.8" />
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (i / 12) * 6.283;
            const r1 = 26;
            const r2 = i % 3 === 0 ? 21 : 23.5;
            return (
              <line
                key={i}
                x1={80 + Math.sin(a) * r1}
                y1={50 - Math.cos(a) * r1}
                x2={80 + Math.sin(a) * r2}
                y2={50 - Math.cos(a) * r2}
                stroke={i % 3 === 0 ? '#fbbf24' : 'rgba(255,255,255,0.4)'}
                strokeWidth={i % 3 === 0 ? 1.8 : 1}
                strokeLinecap="round"
              />
            );
          })}
          <line x1="80" y1="50" x2="80" y2="30" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="80" y1="50" x2="92" y2="54" stroke="#f472b6" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="80" cy="50" r="2.4" fill="#fbbf24" />
        </Frame>
      );

    case 'rose-petals':
      return (
        <Frame label="Rose petals drifting down" fill="#1b0714">
          {Array.from({ length: 18 }).map((_, i) => {
            const x = 10 + ((i * 41) % 140);
            const y = 8 + ((i * 29) % 84);
            const c = ['#fb7185', '#f472b6', '#e11d48', '#fda4af'][i % 4];
            return (
              <path
                key={i}
                d="M0 0 C 5 -6, 12 -2, 9 5 C 6 10, 2 8, 0 0z"
                fill={c}
                opacity="0.85"
                transform={`translate(${x} ${y}) rotate(${(i * 53) % 360}) scale(${0.7 + (i % 3) * 0.15})`}
              />
            );
          })}
        </Frame>
      );

    case 'bokeh-hearts':
      return (
        <Frame label="Soft glowing hearts" fill="#140a1e">
          {[[38, 34, 18], [92, 26, 12], [112, 62, 20], [58, 68, 14], [82, 50, 9]].map(([x, y, r], i) => (
            <circle key={i} cx={x} cy={y} r={r} fill={['#f472b6', '#a78bfa', '#fb7185', '#f9a8d4', '#c4b5fd'][i]} opacity="0.16" />
          ))}
          {[[38, 34, 1.2], [92, 26, 0.9], [112, 62, 1.4], [58, 68, 1], [82, 50, 0.7]].map(([x, y, s], i) => (
            <path
              key={`h${i}`}
              d="M0 4 C -6 -2, -10 -8, -5 -10 C -2 -11, 0 -8, 0 -7 C 0 -8, 2 -11, 5 -10 C 10 -8, 6 -2, 0 4z"
              fill={['#f9a8d4', '#c4b5fd', '#fda4af', '#fbcfe8', '#ddd6fe'][i]}
              transform={`translate(${x} ${y}) scale(${s})`}
            />
          ))}
          {dots(20, (i) => ({ x: 8 + ((i * 31) % 144), y: 8 + ((i * 19) % 84), r: 0.6, fill: 'rgba(255,255,255,0.4)' }))}
        </Frame>
      );

    case 'kaleidoscope':
      return (
        <Frame label="A colourful kaleidoscope pattern" fill="#0a0a1a">
          {Array.from({ length: 12 }).map((_, i) => {
            const a0 = (i / 12) * 6.283;
            const a1 = ((i + 1) / 12) * 6.283;
            const r = 62;
            const c = ['#f472b6', '#a78bfa', '#38bdf8', '#4ade80', '#fbbf24', '#fb7185'][i % 6];
            return (
              <path
                key={i}
                d={`M80 50 L ${80 + Math.cos(a0) * r} ${50 + Math.sin(a0) * r} L ${80 + Math.cos(a1) * r} ${50 + Math.sin(a1) * r} Z`}
                fill={c}
                opacity={i % 2 ? 0.5 : 0.28}
              />
            );
          })}
          <circle cx="80" cy="50" r="10" fill="#fff" opacity="0.75" />
          <circle cx="80" cy="50" r="4" fill="#0a0a1a" />
        </Frame>
      );

    case 'snow-globe':
      return (
        <Frame label="A snow globe with a small tree" fill="#081326">
          <circle cx="80" cy="46" r="32" fill="#0e2340" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
          <path d="M80 62 L 70 46 L 76 46 L 68 34 L 74 34 L 80 22 L 86 34 L 92 34 L 84 46 L 90 46 Z" fill="#34d399" />
          <rect x="76" y="62" width="8" height="8" fill="#a16207" />
          <path d="M60 78 h40 l-5 8 h-30 z" fill="#1e293b" />
          <rect x="52" y="74" width="56" height="4" rx="2" fill="#334155" />
          {dots(26, (i) => ({ x: 52 + ((i * 37) % 56), y: 20 + ((i * 23) % 48), r: 0.9, fill: 'rgba(255,255,255,0.8)' }))}
        </Frame>
      );

    case 'lantern-release':
      return (
        <Frame label="Paper lanterns floating upward" fill="#0a0a24">
          {[[34, 62, 1], [66, 40, 1.15], [100, 58, 0.9], [126, 30, 1.05]].map(([x, y, s], i) => (
            <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
              <path d="M-9 0 q9 -14 18 0 q-9 12 -18 0z" fill={i % 2 ? '#fbbf24' : '#fb923c'} opacity="0.9" />
              <path d="M-9 0 h18" stroke="#f97316" strokeWidth="1" />
              <path d="M0 6 v6" stroke="rgba(255,255,255,0.35)" strokeWidth="0.8" />
              <ellipse cx="0" cy="3" rx="12" ry="14" fill="#fbbf24" opacity="0.08" />
            </g>
          ))}
          {dots(24, (i) => ({ x: 8 + ((i * 29) % 144), y: 6 + ((i * 17) % 40), r: 0.7, fill: 'rgba(255,255,255,0.5)' }))}
        </Frame>
      );

    case 'diwali-lamps':
      return (
        <Frame label="Rows of glowing diya lamps" fill="#1a0b06">
          {[32, 62, 92, 122].map((x, i) => (
            <g key={x}>
              <ellipse cx={x} cy={70} rx="16" ry="6" fill="#f59e0b" opacity="0.12" />
              <path d={`M${x - 12} 64 q12 12 24 0 q-6 6 -12 6 q-6 0 -12 -6z`} fill="#b45309" />
              <path d={`M${x - 12} 64 q12 6 24 0`} stroke="#fcd34d" strokeWidth="1.2" fill="none" />
              <ellipse cx={x} cy={54} rx="3.2" ry="6" fill="#fbbf24" />
              <ellipse cx={x} cy={56} rx="1.4" ry="3" fill="#fff7d6" />
              {i % 2 === 0 && <circle cx={x} cy={48} r="1" fill="#fde68a" />}
            </g>
          ))}
          {dots(14, (i) => ({ x: 14 + ((i * 41) % 132), y: 16 + ((i * 13) % 34), r: 0.9, fill: i % 2 ? '#fbbf24' : '#fb923c' }))}
        </Frame>
      );

    case 'pumpkin-glow':
      return (
        <Frame label="A carved glowing pumpkin" fill="#180a06">
          <ellipse cx="80" cy="56" rx="34" ry="28" fill="#ea580c" />
          <ellipse cx="70" cy="56" rx="26" ry="27" fill="#f97316" />
          <ellipse cx="90" cy="56" rx="26" ry="27" fill="#f97316" />
          <ellipse cx="80" cy="56" rx="34" ry="28" fill="none" stroke="#9a3412" strokeWidth="1" opacity="0.6" />
          <rect x="76" y="24" width="8" height="10" rx="2" fill="#166534" />
          <path d="M62 50 l10 -8 l6 8 z" fill="#fde68a" />
          <path d="M82 50 l6 -8 l10 8 z" fill="#fde68a" />
          <path d="M64 66 q16 12 32 0 q-16 -4 -32 0z" fill="#fde68a" />
          <ellipse cx="80" cy="58" rx="44" ry="34" fill="#f97316" opacity="0.08" />
        </Frame>
      );

    case 'ocean-waves':
      return (
        <Frame label="Moonlit ocean waves" fill="#061426">
          <circle cx="118" cy="24" r="12" fill="#fef3c7" opacity="0.9" />
          <circle cx="118" cy="24" r="18" fill="#fef3c7" opacity="0.12" />
          <path d="M0 60 q20 -12 40 0 t40 0 t40 0 t40 0 v40 H0z" fill="#0c4a6e" opacity="0.8" />
          <path d="M0 70 q20 -10 40 0 t40 0 t40 0 t40 0 v30 H0z" fill="#075985" opacity="0.9" />
          <path d="M0 80 q20 -8 40 0 t40 0 t40 0 t40 0 v20 H0z" fill="#0e7490" />
          {dots(16, (i) => ({ x: 10 + ((i * 37) % 140), y: 62 + ((i * 11) % 26), r: 0.9, fill: 'rgba(255,255,255,0.5)' }))}
        </Frame>
      );

    case 'aurora-sky':
      return (
        <Frame label="Aurora ribbons over a night sky" fill="#050a18">
          <path d="M-10 68 C 30 34, 60 70, 96 40 S 150 26, 170 44" stroke="#34d399" strokeWidth="14" fill="none" opacity="0.22" />
          <path d="M-10 58 C 34 26, 62 62, 100 32 S 150 20, 170 36" stroke="#22d3ee" strokeWidth="9" fill="none" opacity="0.2" />
          <path d="M-10 78 C 26 48, 64 80, 100 52 S 152 40, 170 56" stroke="#a78bfa" strokeWidth="10" fill="none" opacity="0.18" />
          {dots(30, (i) => ({ x: 6 + ((i * 43) % 148), y: 6 + ((i * 17) % 40), r: 0.7, fill: 'rgba(255,255,255,0.75)' }))}
          <path d="M0 86 L 24 74 L 44 86 L 62 72 L 84 86 L 106 74 L 128 86 L 148 76 L 160 86 V100 H0z" fill="#04121f" />
        </Frame>
      );

    case 'dandelion-wish':
      return (
        <Frame label="Dandelion seeds blowing away" fill="#0b1220">
          <path d="M44 88 C 46 70, 44 56, 46 44" stroke="#64748b" strokeWidth="2" fill="none" />
          {Array.from({ length: 16 }).map((_, i) => {
            const a = (i / 16) * 6.283;
            return <line key={i} x1="46" y1="44" x2={46 + Math.cos(a) * 12} y2={44 + Math.sin(a) * 12} stroke="rgba(226,232,240,0.6)" strokeWidth="0.7" />;
          })}
          <circle cx="46" cy="44" r="3" fill="rgba(241,245,249,0.85)" />
          {Array.from({ length: 12 }).map((_, i) => {
            const x = 62 + ((i * 29) % 90);
            const y = 12 + ((i * 23) % 60);
            return (
              <g key={i} transform={`translate(${x} ${y}) rotate(${(i * 41) % 360})`}>
                <line x1="0" y1="0" x2="0" y2="-6" stroke="rgba(226,232,240,0.55)" strokeWidth="0.6" />
                <circle cx="0" cy="-7" r="1.1" fill="rgba(241,245,249,0.8)" />
              </g>
            );
          })}
        </Frame>
      );

    case 'firefly-forest':
      return (
        <Frame label="Fireflies glowing in a dark forest" fill="#04120c">
          <path d="M0 100 L 30 52 L 60 100 Z" fill="#062e1e" />
          <path d="M46 100 L 88 40 L 130 100 Z" fill="#042417" />
          <path d="M106 100 L 132 62 L 160 100 Z" fill="#062e1e" />
          {Array.from({ length: 26 }).map((_, i) => {
            const x = 8 + ((i * 37) % 146);
            const y = 12 + ((i * 23) % 72);
            return (
              <g key={i}>
                <circle cx={x} cy={y} r="3.2" fill="#fde047" opacity="0.16" />
                <circle cx={x} cy={y} r="1.2" fill="#fde047" />
              </g>
            );
          })}
        </Frame>
      );

    case 'music-notes':
      return (
        <Frame label="Musical notes on a staff" fill="#120b20">
          {[34, 44, 54, 64, 74].map((y) => (
            <line key={y} x1="14" y1={y} x2="146" y2={y} stroke="rgba(196,181,253,0.18)" strokeWidth="0.8" />
          ))}
          {[
            [44, 62, '#f472b6'],
            [78, 44, '#38bdf8'],
            [108, 56, '#fbbf24'],
          ].map(([x, y, c], i) => (
            <g key={i}>
              <ellipse cx={x as number} cy={y as number} rx="6" ry="4.4" fill={c as string} transform={`rotate(-20 ${x} ${y})`} />
              <line x1={(x as number) + 5.4} y1={(y as number) - 1} x2={(x as number) + 5.4} y2={(y as number) - 24} stroke={c as string} strokeWidth="1.6" />
              <path d={`M${(x as number) + 5.4} ${(y as number) - 24} q8 3 6 10`} stroke={c as string} strokeWidth="1.6" fill="none" />
            </g>
          ))}
          {dots(12, (i) => ({ x: 10 + ((i * 31) % 140), y: 14 + ((i * 13) % 20), r: 0.7, fill: 'rgba(255,255,255,0.35)' }))}
        </Frame>
      );

    default:
      return (
        <Frame label="A celebration scene" fill="#140f22">
          {Array.from({ length: 9 }).map((_, i) => {
            const a = (i / 9) * 6.283;
            return (
              <g key={i}>
                <line x1="80" y1="50" x2={80 + Math.cos(a) * (14 + (i % 3) * 8)} y2={50 + Math.sin(a) * (14 + (i % 3) * 8)} stroke="rgba(244,114,182,0.5)" strokeWidth="1.4" />
                <circle cx={80 + Math.cos(a) * (16 + (i % 3) * 10)} cy={50 + Math.sin(a) * (16 + (i % 3) * 10)} r="1.8" fill="#f9a8d4" />
              </g>
            );
          })}
          <circle cx="80" cy="50" r="4" fill="#fff" opacity="0.8" />
        </Frame>
      );
  }
}
