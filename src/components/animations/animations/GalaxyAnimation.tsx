import { useRef } from 'react';
import { Waves } from 'lucide-react';
import { useCanvasLoop, type LoopEnv } from '../useCanvasLoop';
import { GreetingOverlay } from '../GreetingOverlay';
import type { AnimationProps } from '../animationTypes';

interface Star { r: number; th: number; z: number; size: number; tw: number; ph: number; hue: number }
interface Wave { r: number }
interface State { stars: Star[]; far: { x: number; y: number; s: number; p: number }[]; time: number; tiltX: number; tiltY: number; tx: number; ty: number; waves: Wave[]; pending: number }

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const easeOut = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
const ARMS = 3;

function init(env: LoopEnv): State {
  const n = Math.round(3400 * env.quality);
  const stars: Star[] = Array.from({ length: n }, (_, i) => {
    const r = Math.pow(Math.random(), 0.62);
    const th = ((i % ARMS) / ARMS) * Math.PI * 2 + r * 5.2 + gauss() * (0.22 + (1 - r) * 0.55);
    // inner = pink, middle = purple, outer = blue
    const hue = r < 0.35 ? rand(320, 345) : r < 0.7 ? rand(262, 292) : rand(205, 235);
    return { r, th, z: gauss() * 0.05 * (1 - r * 0.6), size: rand(1.1, 2.6) * (r < 0.2 ? 1.3 : 1), tw: rand(0.8, 3), ph: Math.random() * 6.28, hue };
  });
  const far = Array.from({ length: Math.round(110 * env.quality) }, () => ({ x: Math.random() * env.width, y: Math.random() * env.height, s: rand(0.4, 1.3), p: Math.random() * 6.28 }));
  return { stars, far, time: 0, tiltX: 1.0, tiltY: 0, tx: 1.0, ty: 0, waves: [], pending: 0 };
}

function update(s: State, dt: number) {
  s.time += dt;
  s.tiltX += (s.tx - s.tiltX) * Math.min(1, dt * 3);
  s.tiltY += (s.ty - s.tiltY) * Math.min(1, dt * 3);
  while (s.pending > 0) { s.waves.push({ r: 0 }); s.pending--; if (s.waves.length > 4) s.waves.shift(); }
  for (let i = s.waves.length - 1; i >= 0; i--) { s.waves[i].r += dt * 0.55; if (s.waves[i].r > 1.4) s.waves.splice(i, 1); }
}

function draw(ctx: CanvasRenderingContext2D, s: State, env: LoopEnv) {
  const { width: w, height: h } = env;
  ctx.clearRect(0, 0, w, h);
  const cx = w / 2, cy = h * 0.46;
  const R = Math.min(w, h * 1.05) * 0.46;
  // 0-1.3s core appears, 1.3-4.6s expands into the galaxy
  const core = easeOut(s.time / 1.3);
  const grow = easeOut((s.time - 1.0) / 3.6);

  ctx.globalCompositeOperation = 'lighter';
  for (const f of s.far) {
    ctx.fillStyle = `rgba(200,200,255,${(0.18 + 0.18 * Math.sin(s.time * 1.2 + f.p)) * core})`;
    ctx.fillRect(f.x + s.tiltY * -12, f.y, f.s, f.s);
  }
  const cr = R * (0.1 + 0.16 * grow) * core;
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, cr * 3.2);
  g.addColorStop(0, 'rgba(255,230,250,0.95)'); g.addColorStop(0.25, 'rgba(255,140,220,0.55)'); g.addColorStop(0.6, 'rgba(140,90,255,0.22)'); g.addColorStop(1, 'rgba(80,60,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, cr * 3.2, 0, 6.283); ctx.fill();

  if (grow > 0) {
    const cosX = Math.cos(s.tiltX), sinX = Math.sin(s.tiltX);
    const cosY = Math.cos(s.tiltY), sinY = Math.sin(s.tiltY);
    for (const st of s.stars) {
      const rr = st.r * R * grow;
      const ang = st.th + s.time * (0.32 / (0.35 + st.r * 1.3));
      const x = Math.cos(ang) * rr, y = Math.sin(ang) * rr, z = st.z * R;
      // tilt around X (galaxy plane) then rotate around Y (pointer parallax)
      const y1 = y * cosX - z * sinX, z1 = y * sinX + z * cosX;
      const x2 = x * cosY + z1 * sinY, z2 = -x * sinY + z1 * cosY;
      const depth = 700 / (700 + z2); // closer = bigger/brighter
      const px = cx + x2 * depth, py = cy + y1 * depth;
      let a = (0.5 + 0.5 * Math.sin(s.time * st.tw + st.ph)) * (1 - st.r * 0.35) * Math.min(1, grow * 1.6);
      for (const wv of s.waves) { const d = Math.abs(st.r - wv.r); if (d < 0.07) a += (1 - d / 0.07) * 1.1; }
      if (a <= 0.02) continue;
      const sz = st.size * depth * (0.8 + env.quality * 0.4) * (a > 1 ? 1.6 : 1);
      ctx.fillStyle = `hsla(${st.hue},95%,${a > 1 ? 88 : 68}%,${Math.min(1, a)})`;
      ctx.fillRect(px - sz / 2, py - sz / 2, sz, sz);
    }
  }
  ctx.globalCompositeOperation = 'source-over';
}

const GalaxyAnimation = ({ recipientName, senderName, title, message, playing, replayKey }: AnimationProps) => {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { stateRef, redraw, reduced } = useCanvasLoop(canvas, box, { playing, replayKey, init, update: (s, dt) => update(s, dt), draw, settleSeconds: 6 });

  const onMove = (e: React.PointerEvent) => {
    const s = stateRef.current; if (!s) return;
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    s.ty = ((e.clientX - r.left) / r.width - 0.5) * 0.7;
    s.tx = 1.0 + ((e.clientY - r.top) / r.height - 0.5) * 0.35;
    if (reduced) redraw();
  };
  const onTap = () => { const s = stateRef.current; if (s && !reduced) s.pending++; };

  return (
    <div ref={box} data-animation="dreamwave-galaxy" className="relative h-full w-full overflow-hidden bg-[radial-gradient(ellipse_at_center,#150a3a_0%,#07051c_60%,#020210_100%)]">
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 cursor-pointer touch-manipulation" onPointerMove={onMove} onPointerDown={onTap} />
      <GreetingOverlay recipientName={recipientName} senderName={senderName} title={title} message={message} />
      {/* Keyboard/touch alternative to tapping the canvas */}
      <button type="button" onClick={onTap} disabled={reduced} className="absolute left-1/2 top-3 z-20 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium text-white backdrop-blur hover:bg-white/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white disabled:opacity-50">
        <Waves className="h-3.5 w-3.5" aria-hidden="true" /> Send a wave
      </button>
    </div>
  );
};
export default GalaxyAnimation;
