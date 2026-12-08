// src/components/Envelope3D.tsx
// Ultra-premium 3D envelope — deep crimson velvet with gold accents

import { useState, useEffect, useRef, useMemo } from 'react';
import StarryBackground from './StarryBackground';
import { playSound } from '@/lib/sounds';

interface Envelope3DProps {
  onOpen: () => void;
  occasionGradient?: string;
}

interface Particle {
  id: number;
  x: number; y: number;
  vx: number; vy: number;
  size: number;
  color: string;
  rotation: number;
  rotSpeed: number;
  life: number;
  maxLife: number;
  type: 'heart' | 'star' | 'dot' | 'ring';
}

// Rich jewel palette — no dirty or dull colours
const JEWEL = [
  '#ff3d6b', '#ff6b9d', '#ffd700', '#ffec80',
  '#c084fc', '#e879f9', '#38bdf8', '#ffffff',
  '#f472b6', '#fb923c', '#a78bfa', '#34d399',
];

export default function Envelope3D({ onOpen }: Envelope3DProps) {
  const [phase, setPhase] = useState<
    'idle' | 'hover' | 'seal-click' | 'shake' | 'flap' | 'rise' | 'done'
  >('idle');
  const [particles, setParticles] = useState<Particle[]>([]);
  const [tick, setTick]           = useState(0);
  const [sealed, setSealed]       = useState(true);
  const rafRef   = useRef<number>(0);
  const pRef     = useRef<Particle[]>([]);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Ambient pulse tick
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 40);
    return () => clearInterval(id);
  }, []);

  // Any opening step still pending when the visitor leaves must not run on an unmounted screen.
  useEffect(() => {
    return () => {
      for (const timer of timersRef.current) clearTimeout(timer);
      timersRef.current = [];
    };
  }, []);

  // Particle loop
  useEffect(() => {
    if (!particles.length) return;
    pRef.current = particles;

    const loop = () => {
      pRef.current = pRef.current
        .map(p => ({
          ...p,
          x:        p.x + p.vx,
          y:        p.y + p.vy,
          vy:       p.vy + 0.22,
          vx:       p.vx * 0.98,
          rotation: p.rotation + p.rotSpeed,
          life:     p.life - 1,
        }))
        .filter(p => p.life > 0);
      setParticles([...pRef.current]);
      if (pRef.current.length) rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [particles.length > 0]);

  const spawnBurst = () => {
    const list: Particle[] = [];
    const total = 40; // Reduced from 70 for better performance
    for (let i = 0; i < total; i++) {
      const a = (Math.PI * 2 * i) / total + (Math.random() - 0.5) * 0.5;
      const s = 3 + Math.random() * 6;
      const types: Particle['type'][] = ['heart', 'star', 'dot', 'ring'];
      list.push({
        id:      Date.now() + i,
        x: 0, y: 0,
        vx:      Math.cos(a) * s,
        vy:      Math.sin(a) * s - 4,
        size:    5 + Math.random() * 10,
        color:   JEWEL[Math.floor(Math.random() * JEWEL.length)],
        rotation: Math.random() * 360,
        rotSpeed: (Math.random() - 0.5) * 15,
        life:    70 + Math.random() * 35,
        maxLife: 105,
        type:    types[Math.floor(Math.random() * types.length)],
      });
    }
    setParticles(list);
  };

  const handleClick = () => {
    if (!['idle','hover'].includes(phase)) return;
    setPhase('seal-click');
    timersRef.current.push(
      setTimeout(() => { setSealed(false); setPhase('shake'); spawnBurst(); }, 350),
      setTimeout(() => setPhase('flap'),  800),
      setTimeout(() => setPhase('rise'), 2000),
      setTimeout(() => { setPhase('done'); onOpen(); }, 3400),
    );
  };

  const isOpening  = !['idle','hover'].includes(phase);
  const flapOpen   = ['flap','rise','done'].includes(phase);
  const letterRise = ['rise','done'].includes(phase);
  const pulse      = Math.sin((tick * Math.PI) / 25);

  return (
    <div style={{
      position: 'relative', minHeight: '100vh', width: '100%',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      overflow: 'hidden', background: '#06040f',
      fontFamily: "'DM Sans', sans-serif",
    }}>
      <StarryBackground starCount={110} centreBlob pinkBlob purpleBlob bgColor="#06040f" />

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:wght@400;600;700&display=swap');

        @keyframes env-idle {
          0%,100% { transform: translateY(0px) rotateX(3deg) rotateY(0deg); }
          33%      { transform: translateY(-16px) rotateX(1deg) rotateY(2deg); }
          66%      { transform: translateY(-8px) rotateX(2deg) rotateY(-2deg); }
        }
        @keyframes env-hover {
          0%,100% { transform: translateY(-8px) rotateX(5deg) rotateY(-4deg) scale(1.03); }
          50%      { transform: translateY(-14px) rotateX(3deg) rotateY(4deg) scale(1.04); }
        }
        @keyframes env-shake {
          0%,100%{ transform:translate(0,0) rotate(0deg); }
          12%    { transform:translate(-7px,5px) rotate(-2deg); }
          25%    { transform:translate(7px,-5px) rotate(2deg); }
          37%    { transform:translate(-5px,7px) rotate(-1.5deg); }
          50%    { transform:translate(5px,-7px) rotate(1.5deg); }
          62%    { transform:translate(-3px,3px) rotate(-0.5deg); }
          75%    { transform:translate(3px,-3px) rotate(0.5deg); }
        }
        @keyframes env-sink {
          to { transform: translateY(28px) scale(0.95); }
        }
        @keyframes flap-open {
          0%  { transform: rotateX(0deg); }
          25% { transform: rotateX(-30deg); }
          100%{ transform: rotateX(-190deg); }
        }
        @keyframes letter-up {
          0%  { transform: translateY(70px) scale(0.9);  opacity: 0; }
          40% { transform: translateY(10px) scale(0.98); opacity: 0.8; }
          70% { transform: translateY(-50px) scale(1.02); opacity: 1; }
          100%{ transform: translateY(-100px) scale(1.04); opacity: 1; }
        }
        @keyframes seal-glow {
          0%,100%{ box-shadow: 0 0 18px rgba(255,215,0,0.45), 0 0 36px rgba(255,215,0,0.2), inset 0 1px 0 rgba(255,255,255,0.2); }
          50%    { box-shadow: 0 0 32px rgba(255,215,0,0.9), 0 0 64px rgba(255,215,0,0.5), inset 0 1px 0 rgba(255,255,255,0.3); }
        }
        @keyframes shimmer-sweep {
          0%  { left:-80%; }
          100%{ left:160%; }
        }
        @keyframes ring-pulse {
          0%  { transform: translate(-50%,-50%) scale(0.85); opacity: 0.7; }
          100%{ transform: translate(-50%,-50%) scale(2.2);  opacity: 0; }
        }
        @keyframes ray-burst {
          0%  { opacity:0; transform: rotate(var(--r)) scaleY(0); }
          30% { opacity:1; transform: rotate(var(--r)) scaleY(1); }
          100%{ opacity:0; transform: rotate(var(--r)) scaleY(1.5); }
        }
        @keyframes crack-draw {
          from{ stroke-dashoffset:50; opacity:0; }
          to  { stroke-dashoffset:0;  opacity:1; }
        }
        @keyframes fade-up {
          from{ opacity:0; transform:translateY(14px); }
          to  { opacity:1; transform:translateY(0); }
        }
        @keyframes hint-bob {
          0%,100%{ transform:translateY(0); }
          50%    { transform:translateY(-7px); }
        }
        @keyframes line-in {
          from{ transform:scaleX(0); opacity:0; }
          to  { transform:scaleX(1); opacity:1; }
        }
        @keyframes heart-beat {
          0%,100%{ transform:scale(1); }
          50%    { transform:scale(1.15); }
        }
      `}</style>

      {/* ── Radial halo behind envelope ─────────────────────────────── */}
      <div style={{
        position: 'absolute',
        width: `${340 + pulse * 40}px`,
        height: `${200 + pulse * 25}px`,
        borderRadius: '50%',
        background: `radial-gradient(circle,
          rgba(220,50,90,${0.18 + pulse * 0.06}) 0%,
          rgba(180,30,80,${0.1  + pulse * 0.04}) 40%,
          transparent 72%)`,
        filter: 'blur(40px)',
        pointerEvents: 'none', zIndex: 2,
        transition: 'all 0.3s ease',
      }}/>

      {/* ── Expanding rings (idle only) ──────────────────────────────── */}
      {!isOpening && [0,1,2].map(i => (
        <div key={i} style={{
          position: 'absolute',
          width: '360px', height: '210px',
          top: '50%', left: '50%',
          border: '1.5px solid rgba(167, 16, 172, 0.97)',
          borderRadius: '24px',
          pointerEvents: 'none', zIndex: 2,
          animation: 'ring-pulse 3s ease-out infinite',
          animationDelay: `${i * 1}s`,
        }}/>
      ))}

      {/* ── Particle field ──────────────────────────────────────────── */}
      <div style={{ position:'absolute', width:'500px', height:'380px', pointerEvents:'none', zIndex:20 }}>
        {particles.map(p => {
          const alpha = p.life / p.maxLife;
          return (
            <div key={p.id} style={{
              position:'absolute',
              left:`calc(50% + ${p.x}px)`,
              top: `calc(50% + ${p.y}px)`,
              width:`${p.size}px`, height:`${p.size}px`,
              opacity: alpha,
              transform:`rotate(${p.rotation}deg)`,
              willChange:'transform,opacity',
            }}>
              {p.type === 'heart' && (
                <div style={{
                  position:'relative', width:'100%', height:'100%',
                  background: p.color, transform:'rotate(45deg)',
                  filter:`drop-shadow(0 0 ${p.size * 0.4}px ${p.color})`,
                }}>
                  <div style={{ position:'absolute', width:'100%', height:'100%', background:'inherit', borderRadius:'50%', top:'-50%' }}/>
                  <div style={{ position:'absolute', width:'100%', height:'100%', background:'inherit', borderRadius:'50%', left:'-50%' }}/>
                </div>
              )}
              {p.type === 'star' && (
                <svg viewBox="0 0 24 24" style={{ width:'100%', height:'100%', filter:`drop-shadow(0 0 4px ${p.color})` }}>
                  <polygon points="12,2 15,9 22,9 16,14 18,21 12,17 6,21 8,14 2,9 9,9" fill={p.color}/>
                </svg>
              )}
              {p.type === 'dot' && (
                <div style={{
                  width:'100%', height:'100%', borderRadius:'50%',
                  background: p.color,
                  boxShadow:`0 0 ${p.size * 0.6}px ${p.color}`,
                }}/>
              )}
              {p.type === 'ring' && (
                <div style={{
                  width:'100%', height:'100%', borderRadius:'50%',
                  border:`2px solid ${p.color}`,
                  boxShadow:`0 0 ${p.size * 0.5}px ${p.color}`,
                }}/>
              )}
            </div>
          );
        })}
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          ENVELOPE WRAPPER — 3D perspective container
      ═══════════════════════════════════════════════════════════════ */}
      <div
        onClick={handleClick}
        onMouseEnter={() => { if (phase === 'idle') setPhase('hover'); }}
        onMouseLeave={() => { if (phase === 'hover') setPhase('idle'); }}
        style={{
          position: 'relative', zIndex: 10,
          cursor: isOpening ? 'default' : 'pointer',
          perspective: '1400px',
          width: 'clamp(300px, 85vw, 440px)',
          userSelect: 'none',
          animation:
            phase === 'idle'        ? 'env-idle 5s ease-in-out infinite' :
            phase === 'hover'       ? 'env-hover 3.5s ease-in-out infinite' :
            phase === 'shake'       ? 'env-shake 0.5s ease-in-out' :
            letterRise              ? 'env-sink 1.4s ease-out forwards' : 'none',
          filter: letterRise
            ? 'drop-shadow(0 40px 80px rgba(220,50,90,0.6))'
            : phase === 'hover'
            ? 'drop-shadow(0 24px 50px rgba(220,50,90,0.5))'
            : 'drop-shadow(0 16px 36px rgba(0,0,0,0.6))',
          transition: 'filter 0.5s ease',
        }}
      >
        <div style={{
          position: 'relative',
          width: '100%',
          paddingBottom: '60%',
          transformStyle: 'preserve-3d',
        }}>

          {/* ── BACK BODY — deep crimson velvet ──────────────────── */}
          <div style={{
            position: 'absolute', inset: 0,
            borderRadius: '18px',
            background: 'linear-gradient(150deg, #7f1d3f 0%, #9d1d4f 30%, #be1858 60%, #9d174d 100%)',
            boxShadow: `
              inset 0 0 0 1px rgb(145, 2, 38),
              inset 0 1px 0 rgba(255,180,200,0.15),
              0 2px 0 rgba(255,255,255,0.08),
              0 12px 40px rgba(0,0,0,0.5),
              0 32px 80px rgba(0,0,0,0.35)`,
            overflow: 'hidden',
          }}>
            {/* Velvet texture overlay */}
            <div style={{
              position:'absolute', inset:0,
              backgroundImage:`repeating-linear-gradient(
                0deg,
                rgba(255,255,255,0.018) 0px,
                rgba(255,255,255,0.018) 1px,
                transparent 1px,
                transparent 14px
              )`,
              pointerEvents:'none',
            }}/>
            {/* Centre radial sheen */}
            <div style={{
              position:'absolute', inset:0,
              background:'radial-gradient(ellipse at 50% 0%, rgba(255,150,180,0.12) 0%, transparent 65%)',
              pointerEvents:'none',
            }}/>
          </div>

          {/* ── INSIDE LEFT FOLD ─────────────────────────────────── */}
          <div style={{
            position:'absolute', inset:0,
            borderRadius:'18px', overflow:'hidden', pointerEvents:'none',
          }}>
            <div style={{
              position:'absolute', top:0, left:0, bottom:0, width:'50%',
              clipPath:'polygon(0% 0%, 100% 50%, 0% 100%)',
              background:'linear-gradient(90deg, #6b1836 0%, #8b1d43 100%)',
              boxShadow:'inset -3px 0 10px rgba(0,0,0,0.2)',
            }}>
              {/* Edge highlight */}
              <div style={{
                position:'absolute', top:0, bottom:0, right:0,
                width:'2px',
                background:'linear-gradient(to bottom, transparent, rgba(255,100,140,0.3), transparent)',
              }}/>
            </div>
          </div>

          {/* ── INSIDE RIGHT FOLD ────────────────────────────────── */}
          <div style={{
            position:'absolute', inset:0,
            borderRadius:'18px', overflow:'hidden', pointerEvents:'none',
          }}>
            <div style={{
              position:'absolute', top:0, right:0, bottom:0, width:'50%',
              clipPath:'polygon(100% 0%, 0% 50%, 100% 100%)',
              background:'linear-gradient(270deg, #6b1836 0%, #8b1d43 100%)',
              boxShadow:'inset 3px 0 10px rgba(0,0,0,0.2)',
            }}>
              <div style={{
                position:'absolute', top:0, bottom:0, left:0,
                width:'2px',
                background:'linear-gradient(to bottom, transparent, rgba(255,100,140,0.3), transparent)',
              }}/>
            </div>
          </div>

          {/* ── BOTTOM FOLD ──────────────────────────────────────── */}
          <div style={{
            position:'absolute', inset:0,
            borderRadius:'18px', overflow:'hidden', pointerEvents:'none',
          }}>
            <div style={{
              position:'absolute', bottom:0, left:0, right:0, height:'60%',
              clipPath:'polygon(0% 100%, 50% 10%, 100% 100%)',
              background:'linear-gradient(180deg, #6d223c 0%, #5e1530 100%)',
              boxShadow:'inset 0 3px 10px rgba(0,0,0,0.25)',
            }}>
              {/* Centre crease */}
              <div style={{
                position:'absolute', bottom:0, left:'50%', transform:'translateX(-50%)',
                width:'1.5px', height:'100%',
                background:'linear-gradient(to bottom, rgba(255,120,160,0.2), transparent)',
              }}/>
            </div>
          </div>

          {/* ── LETTER CARD ──────────────────────────────────────── */}
          <div style={{
            position: 'absolute',
            left: '7%', right: '7%', top: '10%', height: '82%',
            zIndex: letterRise ? 9 : 3,
            animation: letterRise
              ? 'letter-up 1.6s cubic-bezier(0.34,1.4,0.64,1) forwards'
              : 'none',
            transformOrigin: 'bottom center',
          }}>
            <div style={{
              width:'100%', height:'100%',
              borderRadius:'12px',
              background:'linear-gradient(160deg, #fff8f0 0%, #fff0f5 50%, #fce7f3 100%)',
              boxShadow: letterRise
                ? '0 24px 70px rgba(220,50,90,0.35), 0 8px 30px rgba(0,0,0,0.3)'
                : '0 4px 16px rgba(0,0,0,0.2)',
              border:'1px solid rgba(255,180,200,0.4)',
              padding:'18px 16px',
              boxSizing:'border-box',
              overflow:'hidden',
              position:'relative',
            }}>
              {/* Letter top flourish */}
              {letterRise && (
                <>
                  <div style={{
                    width:'40px', height:'3px', borderRadius:'99px',
                    background:'linear-gradient(90deg,#f43f5e,#ec4899)',
                    margin:'0 auto 14px',
                    animation:'line-in 0.5s ease forwards',
                    animationDelay:'0.7s', opacity:0,
                    transformOrigin:'center',
                  }}/>
                  {[
                    { w:'75%', d:'0.9s',  c:'rgba(244,63,94,0.3)'  },
                    { w:'60%', d:'1.1s',  c:'rgba(236,72,153,0.25)'},
                    { w:'80%', d:'1.3s',  c:'rgba(244,63,94,0.2)'  },
                    { w:'55%', d:'1.5s',  c:'rgba(168,85,247,0.2)' },
                    { w:'70%', d:'1.7s',  c:'rgba(244,63,94,0.15)' },
                  ].map((l,i) => (
                    <div key={i} style={{
                      height:'3px', width:l.w, borderRadius:'99px',
                      background:l.c, marginBottom:'10px',
                      animation:'line-in 0.5s ease forwards',
                      animationDelay:l.d, opacity:0, transformOrigin:'left',
                    }}/>
                  ))}
                  {/* Heart watermark */}
                  <div style={{
                    position:'absolute', bottom:'12px', right:'14px',
                    fontSize:'24px',
                    filter:'drop-shadow(0 0 8px rgba(244,63,94,0.5))',
                    opacity:0,
                    animationName:'fade-up,heart-beat',
                    animationDuration:'0.5s,1.2s',
                    animationDelay:'1.9s,2.5s',
                    animationFillMode:'forwards,none',
                    animationIterationCount:'1,infinite',
                  }}>💌</div>
                </>
              )}
            </div>
          </div>

          {/* ── TOP FLAP ─────────────────────────────────────────── */}
          <div style={{
            position:'absolute', top:0, left:0, right:0, height:'56%',
            transformOrigin:'top center',
            transformStyle:'preserve-3d',
            zIndex: flapOpen ? 1 : 14,
            animation: flapOpen
              ? 'flap-open 1.2s cubic-bezier(0.4,0,0.2,1) forwards'
              : 'none',
            pointerEvents: flapOpen ? 'none' : 'auto',
          }}>
            {/* Front face */}
            <div style={{
              position:'absolute', inset:0,
              overflow:'hidden', borderRadius:'18px 18px 0 0',
              backfaceVisibility:'hidden',
            }}>
              <div style={{
                position:'absolute', inset:0,
                clipPath:'polygon(0% 0%, 50% 100%, 100% 0%)',
                background:'linear-gradient(175deg, #a10000 0%, #99008c 40%, #860098 80%, #200080 100%)',
                boxShadow:'inset 0 -4px 16px rgba(0,0,0,0.25)',
              }}>
                {/* Flap velvet lines */}
                {Array.from({length:5}).map((_,i) => (
                  <div key={i} style={{
                    position:'absolute', left:0, right:0,
                    top:`${15+i*14}%`, height:'1px',
                    background:'rgba(143, 0, 41, 0.07)',
                  }}/>
                ))}
                {/* Top edge highlight */}
                <div style={{
                  position:'absolute', top:0, left:'20%', right:'20%', height:'2px',
                  background:'rgb(122, 0, 63)',
                  borderRadius:'0 0 99px 99px',
                }}/>
                {/* Shimmer */}
                <div style={{
                  position:'absolute', top:0, bottom:0, width:'50%',
                  background:'linear-gradient(90deg,transparent,rgba(255,200,220,0.1),transparent)',
                  animation:'shimmer-sweep 4s ease-in-out infinite',
                }}/>
              </div>
            </div>

            {/* Inside face */}
            <div style={{
              position:'absolute', inset:0, overflow:'hidden',
              borderRadius:'18px 18px 0 0',
              backfaceVisibility:'hidden',
              transform:'rotateX(180deg)',
            }}>
              <div style={{
                position:'absolute', inset:0,
                clipPath:'polygon(0% 0%, 50% 100%, 100% 0%)',
                background:'linear-gradient(180deg, #fce7f3 0%, #fbcfe8 100%)',
              }}/>
            </div>

            {/* ── WAX SEAL ─────────────────────────────────────── */}
            {sealed && (
              <div style={{
                position:'absolute',
                bottom:'-26px', left:'50%', transform:'translateX(-50%)',
                zIndex:20,
              }}>
                {/* Outer decorative ring */}
                <div style={{
                  position:'absolute',
                  width:'80px', height:'80px',
                  borderRadius:'50%',
                  border:`2px solid rgba(255,215,0,${0.2 + Math.abs(pulse) * 0.15})`,
                  top:'50%', left:'50%',
                  transform:'translate(-50%,-50%)',
                  animation:'ring-pulse 2s ease-out infinite',
                  pointerEvents:'none',
                }}/>

                {/* Main seal disc */}
                <div style={{
                  width:'72px', height:'72px', borderRadius:'50%',
                  background:'conic-gradient(from 0deg, #cf0808, #eb1ad9, #9e0916, #f314e0, #71051d, #b80ea4, #b70d0d)',
                  boxShadow:`
                    0 0 0 2px rgba(255,215,0,0.3),
                    0 4px 20px rgba(0,0,0,0.5),
                    0 0 ${20 + Math.abs(pulse) * 18}px rgba(255,215,0,${0.4 + Math.abs(pulse) * 0.3})
                  `,
                  display:'flex', alignItems:'center', justifyContent:'center',
                  position:'relative', cursor:'pointer',
                  animation:`seal-glow 2.2s ease-in-out infinite`,
                  transition:'transform 0.2s ease',
                  transform: phase === 'hover' ? 'scale(1.1)' : 'scale(1)',
                }}>
                  {/* Inner emboss */}
                  <div style={{
                    width:'58px', height:'58px', borderRadius:'50%',
                    background:'linear-gradient(135deg, #8b6914 0%, #a07820 30%, #c9971c 50%, #a07820 70%, #8b6914 100%)',
                    boxShadow:'inset 0 2px 8px rgba(255,255,255,0.2), inset 0 -2px 8px rgba(0,0,0,0.3)',
                    display:'flex', alignItems:'center', justifyContent:'center',
                    position:'relative', overflow:'hidden',
                  }}>
                    {/* Decorative inner ring */}
                    <div style={{
                      position:'absolute', inset:'7px', borderRadius:'50%',
                      border:'1.5px solid rgba(255,230,120,0.35)',
                    }}/>
                    {/* Shine */}
                    <div style={{
                      position:'absolute',
                      top:'9px', left:'11px',
                      width:'18px', height:'9px',
                      background:'rgba(255,255,255,0.28)',
                      borderRadius:'50%',
                      transform:'rotate(-30deg)',
                    }}/>
                    {/* Seal icon */}
                    <span style={{
                      fontSize:'86px',
                      filter:'drop-shadow(0 1px 3px rgba(0,0,0,0.4))',
                      position:'relative', zIndex:1,
                    }}>💌</span>
                  </div>

                  {/* Crack overlay */}
                  {phase === 'seal-click' && (
                    <svg style={{
                      position:'absolute', inset:0, width:'72px', height:'72px',
                      pointerEvents:'none',
                    }} viewBox="0 0 72 72">
                      <path d="M36,8 L29,26 L18,22 L31,40" stroke="#ffe566" strokeWidth="2" fill="none" strokeDasharray="50" style={{ animation:'crack-draw 0.3s ease forwards' }}/>
                      <path d="M36,8 L43,28 L55,23 L40,42" stroke="#ffd700" strokeWidth="1.5" fill="none" strokeDasharray="50" style={{ animation:'crack-draw 0.3s ease 0.1s forwards', opacity:0 }}/>
                      <path d="M18,50 L31,38 L26,54" stroke="#ffe566" strokeWidth="1" fill="none" strokeDasharray="30" style={{ animation:'crack-draw 0.3s ease 0.15s forwards', opacity:0 }}/>
                    </svg>
                  )}
                </div>

                {/* Hover sparkle dots */}
                {phase === 'hover' && [
                  {top:'-10px',left:'50%',d:'0s'},
                  {top:'50%',left:'-10px',d:'0.5s'},
                  {top:'50%',right:'-10px',d:'1s'},
                  {bottom:'-10px',left:'50%',d:'1.5s'},
                ].map((sp,i) => (
                  <div key={i} style={{
                    position:'absolute', ...sp,
                    width:'7px', height:'7px',
                    background:'#cf0edc', borderRadius:'50%',
                    boxShadow:'0 0 10px #ac025d, 0 0 20px rgba(141, 4, 93, 0.5)',
                    animation:`ring-pulse 1.8s ease-out infinite`,
                    animationDelay:sp.d,
                  }}/>
                ))}
              </div>
            )}
          </div>

          {/* ── Full envelope edge glow ───────────────────────────── */}
          <div style={{
            position:'absolute', inset:0, borderRadius:'18px',
            boxShadow:'inset 0 1px 0 rgba(255,150,180,0.3), inset 0 -1px 0 rgba(0,0,0,0.15)',
            pointerEvents:'none', zIndex:15,
          }}/>
          {/* Shimmer sweep on envelope */}
          <div style={{
            position:'absolute', inset:0, overflow:'hidden',
            borderRadius:'18px', pointerEvents:'none', zIndex:15,
          }}>
            <div style={{
              position:'absolute', top:0, bottom:0, width:'35%',
              background:'linear-gradient(90deg,transparent,rgba(255,200,220,0.1),transparent)',
              animation:'shimmer-sweep 5s ease-in-out infinite',
            }}/>
          </div>
        </div>

        {/* ── Light rays on flap open ──────────────────────────────── */}
        {flapOpen && (
          <div style={{
            position:'absolute', top:'28%', left:'50%',
            width:'1px', height:'1px',
            pointerEvents:'none', zIndex:5,
          }}>
            {Array.from({length:16}).map((_,i) => (
              <div key={i} style={{
                position:'absolute',
                width:'2px',
                height:'clamp(55px,9vw,90px)',
                background:'linear-gradient(to top, rgba(255,200,80,0.85), rgba(255,150,180,0.3), transparent)',
                transformOrigin:'bottom center',
                transform:`rotate(${i*22.5}deg) translateY(-50%)`,
                borderRadius:'99px',
                filter:'blur(1.5px)',
                opacity:0,
                animation:'ray-burst 1.2s ease-out forwards',
                animationDelay:`${0.1 + i * 0.04}s`,
              } as React.CSSProperties}/>
            ))}
          </div>
        )}
      </div>

      {/* ── Status message ──────────────────────────────────────────── */}
      <div style={{
        position:'relative', zIndex:11,
        marginTop:'44px', textAlign:'center', minHeight:'56px',
        display:'flex', flexDirection:'column',
        alignItems:'center', justifyContent:'center',
      }}>
        {phase === 'idle' && (
          <div style={{
            display:'flex', alignItems:'center', gap:'10px',
            background:'rgba(255,255,255,0.06)',
            border:'1px solid rgba(255,100,140,0.2)',
            borderRadius:'99px', padding:'10px 24px',
            backdropFilter:'blur(14px)',
            animation:'fade-up 0.7s ease forwards',
          }}>
            <span style={{
              fontSize:'1.1rem',
              animation:'hint-bob 1.8s ease-in-out infinite',
              display:'inline-block',
            }}>👆</span>
            <span style={{ color:'rgba(255,255,255,0.55)', fontSize:'0.88rem', fontWeight:500 }}>
              Tap to open
            </span>
          </div>
        )}

        {phase === 'hover' && (
          <div style={{
            color:'#a3075d', fontSize:'0.9rem', fontWeight:700,
            letterSpacing:'0.08em', textTransform:'uppercase',
            textShadow:'0 0 24px rgba(255,215,0,0.7)',
            animation:'fade-up 0.3s ease forwards',
          }}>
            ✦ Click to reveal ✦
          </div>
        )}

        {phase === 'seal-click' && (
          <div style={{
            color:'#fb7185', fontSize:'0.95rem', fontWeight:600,
            animation:'fade-up 0.3s ease forwards',
          }}>
            ...Breaking the seal...
          </div>
        )}

        {phase === 'shake' && (
          <div style={{
            fontSize:'1rem', fontWeight:700,
            background:'linear-gradient(90deg,#ffd700,#fb7185,#c084fc)',
            WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent', backgroundClip:'text',
            animation:'fade-up 0.3s ease forwards',
          }}>
            ✨ Opening your surprise...
          </div>
        )}

        {phase === 'flap' && (
          <div style={{
            color:'#c084fc', fontSize:'0.95rem', fontWeight:600,
            textShadow:'0 0 20px rgba(192,132,252,0.6)',
            animation:'fade-up 0.3s ease forwards',
          }}>
            Revealing your message...
          </div>
        )}

        {letterRise && (
          <div style={{
            fontSize:'1.05rem', fontWeight:700,
            background:'linear-gradient(90deg,#fb7185,#ffd700,#c084fc)',
            WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent', backgroundClip:'text',
            textShadow:'none',
            animation:'fade-up 0.5s ease forwards',
          }}>
            💌 Your special message awaits...
          </div>
        )}
      </div>
    </div>
  );
}