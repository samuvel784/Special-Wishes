import { useRef } from 'react';
import { Flower2 } from 'lucide-react';
import { useCanvasLoop, type LoopEnv } from '../useCanvasLoop';
import { GreetingOverlay } from '../GreetingOverlay';
import type { AnimationProps } from '../animationTypes';

interface Leaf { at: number; side: 1 | -1; size: number }
interface Flower { x: number; base: number; h: number; hue: number; start: number; stemDur: number; bloomDur: number; leaves: Leaf[]; petals: number; r: number; seed: number; age: number }
interface Mote { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; hue: number }
interface Heart { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; hue: number }
interface State { flowers: Flower[]; motes: Mote[]; hearts: Heart[]; time: number; heartTimer: number; pending: number[] }

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const easeOut = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
const easeBack = (t: number) => { const c = 1.70158; const x = Math.min(1, Math.max(0, t)); return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const HUES = [340, 320, 350, 20, 290, 45];

function makeFlower(env: LoopEnv, x: number, start: number, scale: number, quick = false): Flower {
  const h = env.height * rand(0.27, 0.37) * scale;
  return {
    x, base: env.height * 0.94, h, hue: HUES[Math.floor(Math.random() * HUES.length)], start,
    stemDur: quick ? 1.5 : rand(1.8, 2.4) * (0.7 + scale * 0.3), bloomDur: quick ? 1.0 : 1.5,
    leaves: [{ at: 0.32, side: -1, size: rand(0.8, 1) }, { at: 0.52, side: 1, size: rand(0.8, 1.1) }, { at: 0.7, side: -1, size: rand(0.6, 0.8) }],
    petals: 7 + Math.floor(Math.random() * 3), r: Math.min(env.width, env.height) * 0.085 * (0.7 + scale * 0.5), seed: Math.random() * 6.28, age: 0,
  };
}

function init(env: LoopEnv): State {
  const s: State = { flowers: [], motes: [], hearts: [], time: 0, heartTimer: 0, pending: [] };
  const cx = env.width / 2;
  s.flowers.push(makeFlower(env, cx, 1.0, 1));
  if (env.width > 360) {
    s.flowers.push(makeFlower(env, env.width * 0.27, 4.4, 0.78), makeFlower(env, env.width * 0.73, 5.1, 0.82));
    s.flowers.push(makeFlower(env, env.width * 0.1, 6.0, 0.6), makeFlower(env, env.width * 0.9, 6.5, 0.62));
  } else {
    s.flowers.push(makeFlower(env, env.width * 0.2, 4.6, 0.7), makeFlower(env, env.width * 0.8, 5.2, 0.72));
  }
  for (let i = 0; i < 46 * env.quality; i++) s.motes.push(newMote(env, true));
  return s;
}

function newMote(env: LoopEnv, initial = false): Mote {
  return { x: Math.random() * env.width, y: initial ? Math.random() * env.height : env.height + 10, vx: rand(-6, 6), vy: -rand(8, 26), life: initial ? rand(0, 5) : 0, max: rand(4, 8), size: rand(1, 2.6), hue: rand(300, 360) };
}

function stemPoint(f: Flower, t: number, time: number) {
  const sway = Math.sin(time * 0.9 + f.seed) * f.h * 0.035;
  const bend = f.h * 0.12 * Math.sin(f.seed) + sway;
  const x = f.x + bend * t * t * 2 + (bend * 0.4) * t;
  const y = f.base - f.h * t;
  return { x, y };
}

function update(s: State, dt: number, env: LoopEnv) {
  s.time += dt;
  while (s.pending.length) { const x = s.pending.pop() as number; s.flowers.push(makeFlower(env, x, s.time, rand(0.55, 0.9), true)); if (s.flowers.length > 14) s.flowers.shift(); }
  for (const f of s.flowers) f.age = s.time - f.start;
  for (let i = s.motes.length - 1; i >= 0; i--) {
    const m = s.motes[i]; m.life += dt; m.x += m.vx * dt; m.y += m.vy * dt;
    if (m.life > m.max || m.y < -10) s.motes[i] = newMote(env);
  }
  s.heartTimer -= dt;
  const bloomed = s.flowers.filter((f) => f.age > f.stemDur + 0.4);
  if (s.heartTimer <= 0 && bloomed.length && s.hearts.length < 40 * env.quality) {
    const f = bloomed[Math.floor(Math.random() * bloomed.length)];
    const p = stemPoint(f, 1, s.time);
    s.hearts.push({ x: p.x + rand(-8, 8), y: p.y, vx: rand(-14, 14), vy: -rand(22, 48), life: 0, max: rand(2.4, 4), size: rand(5, 11), hue: rand(330, 355) });
    s.heartTimer = rand(0.25, 0.6);
  }
  for (let i = s.hearts.length - 1; i >= 0; i--) {
    const h = s.hearts[i]; h.life += dt; h.x += h.vx * dt + Math.sin(h.life * 3 + i) * 10 * dt; h.y += h.vy * dt;
    if (h.life > h.max) s.hearts.splice(i, 1);
  }
}

function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.35);
  ctx.bezierCurveTo(x - size, y - size * 0.2, x - size * 0.5, y - size * 0.9, x, y - size * 0.35);
  ctx.bezierCurveTo(x + size * 0.5, y - size * 0.9, x + size, y - size * 0.2, x, y + size * 0.35);
  ctx.fill();
}

function drawFlower(ctx: CanvasRenderingContext2D, f: Flower, time: number) {
  const stemP = easeOut(f.age / f.stemDur);
  if (f.age < 0 || stemP <= 0) return;
  // stem
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(2, f.h * 0.012);
  const g = ctx.createLinearGradient(0, f.base - f.h, 0, f.base);
  g.addColorStop(0, '#7be39a'); g.addColorStop(1, '#1f7a4a');
  ctx.strokeStyle = g;
  ctx.beginPath();
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const p = stemPoint(f, (i / steps) * stemP, time);
    if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y);
  }
  ctx.stroke();
  // leaves
  for (const lf of f.leaves) {
    const k = easeBack((stemP - lf.at) / 0.25);
    if (stemP < lf.at || k <= 0) continue;
    const p = stemPoint(f, lf.at, time);
    const len = f.h * 0.2 * lf.size * k;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate((lf.side === 1 ? -0.8 : -(Math.PI - 0.8)) + Math.sin(time + f.seed) * 0.05); // leaf points up-right / up-left
    ctx.fillStyle = 'rgba(90,210,130,0.9)';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * 0.5, -len * 0.28, len, 0); ctx.quadraticCurveTo(len * 0.5, len * 0.28, 0, 0); ctx.fill();
    ctx.restore();
  }
  // bloom
  const b = easeBack((f.age - f.stemDur * 0.9) / f.bloomDur);
  if (b <= 0) return;
  const top = stemPoint(f, 1, time);
  const R = f.r * b;
  ctx.save(); ctx.translate(top.x, top.y); ctx.rotate(Math.sin(time * 0.5 + f.seed) * 0.05 + f.age * 0.04);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 2.6);
  glow.addColorStop(0, `hsla(${f.hue},100%,75%,0.35)`); glow.addColorStop(1, `hsla(${f.hue},100%,75%,0)`);
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, R * 2.6, 0, 6.283); ctx.fill();
  for (let layer = 0; layer < 2; layer++) {
    const n = f.petals; const L = R * (layer ? 0.68 : 1);
    for (let i = 0; i < n; i++) {
      ctx.save(); ctx.rotate((i / n) * 6.283 + layer * (3.1416 / n));
      const pg = ctx.createRadialGradient(0, -L * 0.5, 1, 0, -L * 0.5, L * 0.7);
      pg.addColorStop(0, `hsl(${f.hue},95%,${layer ? 88 : 80}%)`); pg.addColorStop(1, `hsl(${f.hue},85%,${layer ? 62 : 58}%)`);
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.ellipse(0, -L * 0.55, L * 0.3, L * 0.55, 0, 0, 6.283); ctx.fill();
      ctx.restore();
    }
  }
  ctx.fillStyle = '#ffd86b'; ctx.beginPath(); ctx.arc(0, 0, R * 0.22, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#ffb347'; for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; ctx.beginPath(); ctx.arc(Math.cos(a) * R * 0.12, Math.sin(a) * R * 0.12, R * 0.03, 0, 6.283); ctx.fill(); }
  ctx.restore();
}

function draw(ctx: CanvasRenderingContext2D, s: State, env: LoopEnv) {
  ctx.clearRect(0, 0, env.width, env.height);
  ctx.globalCompositeOperation = 'lighter';
  for (const m of s.motes) {
    const a = Math.sin((m.life / m.max) * Math.PI) * 0.8;
    ctx.fillStyle = `hsla(${m.hue},100%,80%,${a * 0.25})`; ctx.beginPath(); ctx.arc(m.x, m.y, m.size * 3, 0, 6.283); ctx.fill();
    ctx.fillStyle = `hsla(${m.hue},100%,90%,${a})`; ctx.beginPath(); ctx.arc(m.x, m.y, m.size, 0, 6.283); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  const order = [...s.flowers].sort((a, b) => a.h - b.h);
  for (const f of order) drawFlower(ctx, f, s.time);
  for (const h of s.hearts) {
    ctx.fillStyle = `hsla(${h.hue},95%,72%,${Math.sin((h.life / h.max) * Math.PI) * 0.85})`;
    drawHeart(ctx, h.x, h.y, h.size);
  }
}

const BlossomAnimation = ({ recipientName, senderName, title, message, playing, replayKey }: AnimationProps) => {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { reduced, stateRef, envRef, redraw } = useCanvasLoop(canvas, box, { playing, replayKey, init, update, draw, settleSeconds: 8 });

  const bloomAt = (x: number) => {
    const s = stateRef.current; const env = envRef.current;
    if (!s || !env) return;
    s.pending.push(x);
    if (reduced) { for (let i = 0; i < 90; i++) update(s, 1 / 30, env); redraw(); } // no loop in reduced motion: settle the new bloom at once
  };
  const onPointer = (e: React.PointerEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    bloomAt(e.clientX - r.left);
  };

  return (
    <div ref={box} data-animation="blossom" className="relative h-full w-full overflow-hidden bg-[radial-gradient(ellipse_at_50%_100%,#4a1d4f_0%,#1d0f2e_55%,#0a0614_100%)]">
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 cursor-pointer touch-manipulation" onPointerDown={onPointer} />
      <GreetingOverlay recipientName={recipientName} senderName={senderName} title={title} message={message} className="[&>div]:-translate-y-[14%]" />
      <button
        type="button"
        onClick={() => { const env = envRef.current; if (env) bloomAt(env.width * (0.15 + Math.random() * 0.7)); }}
        className="absolute left-1/2 top-3 z-20 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium text-white backdrop-blur hover:bg-white/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
      >
        <Flower2 className="h-3.5 w-3.5" aria-hidden="true" /> Tap anywhere or press to bloom
      </button>
    </div>
  );
};
export default BlossomAnimation;
