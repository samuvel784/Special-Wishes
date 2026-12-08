import { useRef } from 'react';
import { useCanvasLoop, type LoopEnv } from '../useCanvasLoop';
import { GreetingOverlay } from '../GreetingOverlay';
import type { AnimationProps } from '../animationTypes';

interface Comet { phase: number; scale: number; speed: number; sx: number; sy: number; delay: number; trail: { x: number; y: number }[]; hueShift: number }
interface Sparkle { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; ph: number }
interface State { comets: Comet[]; sparkles: Sparkle[]; time: number }

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const ease = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
const TRAIL = 150;
// gold -> purple -> green (RGB so the transitions pass through blended tones, not a rainbow)
const STOPS: [number, number, number][] = [[255, 200, 60], [176, 96, 255], [74, 232, 142]];

function colorAt(t: number): [number, number, number] {
  const n = STOPS.length; const u = ((t % n) + n) % n; const i = Math.floor(u); const f = ease(u - i);
  const a = STOPS[i], b = STOPS[(i + 1) % n];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

/** Classic heart curve; (x, y) in roughly [-17,17] x [-17,13], y flipped for screen space. */
function heart(t: number): [number, number] {
  return [16 * Math.pow(Math.sin(t), 3), -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))];
}

function init(env: LoopEnv): State {
  const comets: Comet[] = [];
  const layers = [1, 0.8, 0.6, 0.4];
  const per = Math.max(3, Math.round(4 * Math.min(1, env.quality + 0.2)));
  layers.forEach((scale, li) => {
    for (let i = 0; i < per; i++) {
      comets.push({
        phase: (i / per) * Math.PI * 2 + li * 0.7, scale, speed: (0.7 + li * 0.05) * (li % 2 ? -1 : 1),
        sx: rand(-0.1, 1.1) * env.width, sy: Math.random() < 0.5 ? -20 : env.height + 20, delay: rand(0, 1.2) + li * 0.3, trail: [], hueShift: li * 0.5 + i * 0.25,
      });
    }
  });
  return { comets, sparkles: [], time: 0 };
}

function geom(env: LoopEnv, time: number) {
  const size = Math.min(env.width * 0.58, env.height * 0.42);
  const beat = Math.sin(time * 2.4);
  const pulse = 1 + 0.035 * (Math.pow(Math.max(0, beat), 6) + 0.5 * Math.pow(Math.max(0, Math.sin(time * 2.4 - 0.9)), 6));
  return { cx: env.width / 2, cy: env.height * 0.31, k: (size / 32) * pulse };
}

function update(s: State, dt: number, env: LoopEnv) {
  s.time += dt;
  const { cx, cy, k } = geom(env, s.time);
  for (const c of s.comets) {
    const form = ease((s.time - c.delay) / 3.2);
    const ph = c.phase + Math.max(0, s.time - c.delay) * c.speed;
    const [hx, hy] = heart(ph);
    const tx = cx + hx * k * c.scale, ty = cy + hy * k * c.scale;
    const x = c.sx + (tx - c.sx) * form, y = c.sy + (ty - c.sy) * form;
    c.trail.push({ x, y });
    if (c.trail.length > TRAIL) c.trail.shift();
    if (form > 0.4 && s.sparkles.length < 420 * env.quality && Math.random() < 0.8) {
      s.sparkles.push({ x, y, vx: rand(-18, 18), vy: rand(-22, 10), life: 0, max: rand(0.7, 1.5), size: rand(0.8, 2.2), ph: Math.random() * 6.28 });
    }
  }
  for (let i = s.sparkles.length - 1; i >= 0; i--) { const p = s.sparkles[i]; p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.life > p.max) s.sparkles.splice(i, 1); }
}

function draw(ctx: CanvasRenderingContext2D, s: State, env: LoopEnv) {
  ctx.clearRect(0, 0, env.width, env.height);
  const { cx, cy, k } = geom(env, s.time);
  const base = s.time / 3; // colour cycles through gold, purple, green
  ctx.globalCompositeOperation = 'lighter';

  const fill = ease((s.time - 2.5) / 3);
  if (fill > 0) {
    ctx.beginPath();
    for (let i = 0; i <= 90; i++) { const [x, y] = heart((i / 90) * Math.PI * 2); const px = cx + x * k, py = cy + y * k; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
    const [r, g, b] = colorAt(base);
    const grad = ctx.createRadialGradient(cx, cy - k * 2, 0, cx, cy, k * 18);
    grad.addColorStop(0, `rgba(${r | 0},${g | 0},${b | 0},${0.16 * fill})`); grad.addColorStop(1, `rgba(${r | 0},${g | 0},${b | 0},0)`);
    ctx.fillStyle = grad; ctx.fill();
  }

  ctx.lineCap = 'round';
  for (const c of s.comets) {
    const n = c.trail.length;
    // Chunked polylines (6 points each) keep the stroke count low while the colour/width still taper along the tail.
    for (let i = 6; i < n; i += 5) {
      const a = i / n;
      const [r, g, b] = colorAt(base + c.hueShift - (1 - a) * 0.35);
      ctx.strokeStyle = `rgba(${r | 0},${g | 0},${b | 0},${a * a * 0.9})`;
      ctx.lineWidth = 0.6 + a * 3.4;
      ctx.beginPath(); ctx.moveTo(c.trail[i - 6].x, c.trail[i - 6].y);
      for (let j = i - 5; j <= i; j++) ctx.lineTo(c.trail[j].x, c.trail[j].y);
      ctx.stroke();
    }
    if (n) {
      const h = c.trail[n - 1]; const [r, g, b] = colorAt(base + c.hueShift);
      const gl = ctx.createRadialGradient(h.x, h.y, 0, h.x, h.y, 14);
      gl.addColorStop(0, 'rgba(255,255,255,0.95)'); gl.addColorStop(0.3, `rgba(${r | 0},${g | 0},${b | 0},0.6)`); gl.addColorStop(1, `rgba(${r | 0},${g | 0},${b | 0},0)`);
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(h.x, h.y, 14, 0, 6.283); ctx.fill();
    }
  }
  for (const p of s.sparkles) {
    const a = Math.sin((p.life / p.max) * Math.PI) * (0.6 + 0.4 * Math.sin(p.life * 22 + p.ph));
    const [r, g, b] = colorAt(base + p.ph);
    ctx.fillStyle = `rgba(${r | 0},${g | 0},${b | 0},${Math.max(0, a)})`;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalCompositeOperation = 'source-over';
}

const ParticleHeartAnimation = ({ recipientName, senderName, title, message, playing, replayKey }: AnimationProps) => {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useCanvasLoop(canvas, box, { playing, replayKey, init, update, draw, settleSeconds: 6 });
  return (
    <div ref={box} data-animation="particle-heart" className="relative h-full w-full overflow-hidden bg-[radial-gradient(ellipse_at_50%_40%,#1a0b2e_0%,#09050f_70%,#030208_100%)]">
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0" />
      <GreetingOverlay recipientName={recipientName} senderName={senderName} title={title} message={message} placement="bottom" />
    </div>
  );
};
export default ParticleHeartAnimation;
