import { useRef } from 'react';
import { useCanvasLoop, type LoopEnv } from '../useCanvasLoop';
import type { ThemeMeta } from '../themes';
import type { EffectId } from './effectRegistry';

interface P {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vr: number;
  a: number;
  phase: number;
  seed: number;
}

interface State {
  ps: P[];
  t: number;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;

const BASE_COUNT: Record<Exclude<EffectId, 'none'>, number> = {
  sparkles: 70,
  petals: 52,
  snow: 90,
  hearts: 28,
  confetti: 80,
  bubbles: 38,
  fireflies: 42,
  stars: 110,
  embers: 44,
  rain: 130,
  butterflies: 14,
  'light-rays': 0,
};

function spawn(kind: Exclude<EffectId, 'none'>, env: LoopEnv, fromTop = true): P {
  const x = rand(-20, env.width + 20);
  const phase = rand(0, TAU);
  switch (kind) {
    case 'snow':
      return { x, y: fromTop ? rand(-env.height * 0.2, -10) : rand(0, env.height), vx: 0, vy: rand(14, 38), size: rand(1.2, 3.4), rot: 0, vr: 0, a: rand(0.5, 0.95), phase, seed: Math.random() };
    case 'petals':
      return { x, y: fromTop ? rand(-env.height * 0.2, -10) : rand(0, env.height), vx: 0, vy: rand(18, 44), size: rand(5, 11), rot: rand(0, TAU), vr: rand(-1.4, 1.4), a: rand(0.55, 0.95), phase, seed: Math.random() };
    case 'rain':
      return { x, y: fromTop ? rand(-env.height, -10) : rand(0, env.height), vx: -18, vy: rand(380, 720), size: rand(8, 20), rot: 0, vr: 0, a: rand(0.18, 0.45), phase, seed: Math.random() };
    case 'confetti':
      return { x, y: fromTop ? rand(-env.height * 0.3, -10) : rand(0, env.height), vx: rand(-14, 14), vy: rand(40, 95), size: rand(3, 7), rot: rand(0, TAU), vr: rand(-4, 4), a: rand(0.7, 1), phase, seed: Math.random() };
    case 'hearts':
      return { x, y: fromTop ? env.height + 20 : rand(0, env.height), vx: rand(-8, 8), vy: -rand(18, 46), size: rand(4, 9), rot: 0, vr: 0, a: rand(0.4, 0.85), phase, seed: Math.random() };
    case 'embers':
      return { x, y: fromTop ? env.height + 12 : rand(0, env.height), vx: rand(-6, 6), vy: -rand(18, 55), size: rand(1, 2.6), rot: 0, vr: 0, a: rand(0.4, 0.95), phase, seed: Math.random() };
    case 'bubbles':
      return { x, y: fromTop ? env.height + 20 : rand(0, env.height), vx: 0, vy: -rand(12, 32), size: rand(4, 14), rot: 0, vr: 0, a: rand(0.15, 0.4), phase, seed: Math.random() };
    case 'fireflies':
      return { x: rand(0, env.width), y: rand(0, env.height), vx: rand(-6, 6), vy: rand(-6, 6), size: rand(1.2, 2.8), rot: 0, vr: 0, a: rand(0.35, 1), phase, seed: Math.random() };
    case 'stars':
      return { x: rand(0, env.width), y: rand(0, env.height), vx: 0, vy: 0, size: rand(0.7, 2.2), rot: 0, vr: 0, a: rand(0.2, 0.9), phase, seed: Math.random() };
    case 'sparkles':
      return { x: rand(0, env.width), y: rand(0, env.height), vx: rand(-3, 3), vy: rand(-8, -1), size: rand(1.2, 3.6), rot: 0, vr: 0, a: 0, phase, seed: Math.random() };
    case 'butterflies':
      return { x: rand(0, env.width), y: rand(env.height * 0.2, env.height * 0.9), vx: rand(-14, 14), vy: rand(-8, 8), size: rand(6, 12), rot: rand(-0.3, 0.3), vr: 0, a: rand(0.5, 0.9), phase, seed: Math.random() };
    default:
      return { x, y: rand(0, env.height), vx: 0, vy: 0, size: 2, rot: 0, vr: 0, a: 1, phase, seed: Math.random() };
  }
}

function init(env: LoopEnv, kind: Exclude<EffectId, 'none'>, density: number): State {
  if (kind === 'light-rays') return { ps: [], t: 0 };
  const base = BASE_COUNT[kind];
  const count = Math.max(6, Math.round(base * env.quality * density));
  const ps = Array.from({ length: count }, () => spawn(kind, env, false));
  return { ps, t: 0 };
}

function update(s: State, dt: number, env: LoopEnv, kind: Exclude<EffectId, 'none'>) {
  s.t += dt;
  const t = s.t;
  for (let i = 0; i < s.ps.length; i++) {
    const p = s.ps[i];
    switch (kind) {
      case 'snow':
        p.x += Math.sin(t * 0.7 + p.phase) * 12 * dt + p.vx * dt;
        p.y += p.vy * dt;
        break;
      case 'petals':
        p.x += (Math.sin(t * 0.9 + p.phase) * 26 + p.vx) * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        break;
      case 'rain':
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        break;
      case 'confetti':
        p.x += (Math.sin(t * 1.6 + p.phase) * 22 + p.vx) * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        break;
      case 'hearts':
      case 'embers':
      case 'bubbles':
        p.x += (Math.sin(t * 0.8 + p.phase) * 16 + p.vx) * dt;
        p.y += p.vy * dt;
        break;
      case 'fireflies':
        p.x += (Math.sin(t * 0.6 + p.phase) * 14 + p.vx) * dt;
        p.y += (Math.cos(t * 0.5 + p.phase * 1.7) * 12 + p.vy) * dt;
        break;
      case 'stars':
        p.a = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(t * 1.4 + p.phase));
        break;
      case 'sparkles':
        p.phase += dt * 0.8;
        p.a = Math.max(0, Math.sin(p.phase));
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.a <= 0.01) { Object.assign(p, spawn('sparkles', env, false)); p.a = 0; }
        break;
      case 'butterflies':
        p.x += (Math.sin(t * 0.5 + p.phase) * 22 + p.vx) * dt;
        p.y += (Math.cos(t * 0.9 + p.phase) * 20 + p.vy) * dt;
        p.rot = Math.sin(t * 0.6 + p.phase) * 0.5;
        break;
      default:
        break;
    }
    // recycle off-screen particles
    const out =
      p.y > env.height + 40 ||
      p.y < -60 ||
      p.x < -60 ||
      p.x > env.width + 60;
    if (out) Object.assign(p, spawn(kind, env, kind !== 'hearts' && kind !== 'embers' && kind !== 'bubbles'));
  }
}

function heartPath(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  const s = size / 16;
  ctx.beginPath();
  ctx.moveTo(x, y + 4 * s);
  ctx.bezierCurveTo(x, y, x - 8 * s, y - 2 * s, x - 8 * s, y - 6 * s);
  ctx.bezierCurveTo(x - 8 * s, y - 11 * s, x - 2 * s, y - 12 * s, x, y - 7 * s);
  ctx.bezierCurveTo(x + 2 * s, y - 12 * s, x + 8 * s, y - 11 * s, x + 8 * s, y - 6 * s);
  ctx.bezierCurveTo(x + 8 * s, y - 2 * s, x, y, x, y + 4 * s);
  ctx.closePath();
}

function starPath(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, points = 4) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rad = i % 2 === 0 ? r : r * 0.28;
    const a = (i / (points * 2)) * TAU - Math.PI / 2;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function draw(ctx: CanvasRenderingContext2D, s: State, env: LoopEnv, kind: Exclude<EffectId, 'none'>, theme: ThemeMeta) {
  ctx.clearRect(0, 0, env.width, env.height);
  const { primary, secondary, accent } = theme.palette;

  if (kind === 'light-rays') {
    const cx = env.width * 0.5;
    const cy = -env.height * 0.15;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI + Math.sin(s.t * 0.18 + i) * 0.06;
      const spread = 0.09 + 0.02 * Math.sin(s.t * 0.3 + i);
      const len = env.height * 1.35;
      const g = ctx.createLinearGradient(cx, cy, cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      g.addColorStop(0, `${i % 2 ? secondary : primary}55`);
      g.addColorStop(1, 'transparent');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a - spread) * len, cy + Math.sin(a - spread) * len);
      ctx.lineTo(cx + Math.cos(a + spread) * len, cy + Math.sin(a + spread) * len);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  for (const p of s.ps) {
    switch (kind) {
      case 'snow':
        ctx.fillStyle = `rgba(255,255,255,${p.a})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, TAU);
        ctx.fill();
        break;
      case 'petals': {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        const g = ctx.createLinearGradient(-p.size, 0, p.size, 0);
        g.addColorStop(0, primary);
        g.addColorStop(1, secondary);
        ctx.fillStyle = g;
        ctx.globalAlpha = p.a;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
        break;
      }
      case 'rain':
        ctx.strokeStyle = `rgba(186,230,253,${p.a})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + p.vx * 0.02, p.y + p.size);
        ctx.stroke();
        break;
      case 'confetti':
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = p.a;
        ctx.fillStyle = [primary, secondary, accent][Math.floor(p.seed * 3)];
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
        break;
      case 'hearts':
        ctx.save();
        ctx.globalAlpha = p.a;
        ctx.fillStyle = p.seed > 0.5 ? primary : secondary;
        ctx.shadowColor = primary;
        ctx.shadowBlur = 8;
        heartPath(ctx, p.x, p.y, p.size);
        ctx.fill();
        ctx.restore();
        break;
      case 'embers': {
        const flicker = 0.6 + 0.4 * Math.sin(s.t * 6 + p.phase);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 4);
        g.addColorStop(0, `rgba(255,214,150,${p.a * flicker})`);
        g.addColorStop(0.4, `rgba(251,146,60,${p.a * flicker * 0.55})`);
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 4, 0, TAU);
        ctx.fill();
        ctx.restore();
        break;
      }
      case 'bubbles':
        ctx.save();
        ctx.strokeStyle = `rgba(255,255,255,${p.a + 0.15})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, TAU);
        ctx.stroke();
        ctx.fillStyle = `rgba(255,255,255,${p.a * 0.35})`;
        ctx.beginPath();
        ctx.arc(p.x - p.size * 0.3, p.y - p.size * 0.3, p.size * 0.28, 0, TAU);
        ctx.fill();
        ctx.restore();
        break;
      case 'fireflies': {
        const glow = 0.45 + 0.55 * Math.sin(s.t * 1.8 + p.phase);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 7);
        g.addColorStop(0, `rgba(253,230,138,${0.85 * glow})`);
        g.addColorStop(0.35, `rgba(190,242,100,${0.35 * glow})`);
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 7, 0, TAU);
        ctx.fill();
        ctx.restore();
        break;
      }
      case 'stars':
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(255,255,255,${p.a})`;
        starPath(ctx, p.x, p.y, p.size * 2.4, 4);
        ctx.fill();
        ctx.restore();
        break;
      case 'sparkles':
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(255,255,255,${p.a})`;
        starPath(ctx, p.x, p.y, p.size * 3, 4);
        ctx.fill();
        ctx.restore();
        break;
      case 'butterflies': {
        const flap = 0.35 + 0.65 * Math.abs(Math.sin(s.t * 5 + p.phase));
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = p.a;
        ctx.fillStyle = p.seed > 0.5 ? primary : secondary;
        ctx.beginPath();
        ctx.ellipse(-p.size * 0.55 * flap, -p.size * 0.15, p.size * 0.6 * flap + 1, p.size * 0.45, -0.4, 0, TAU);
        ctx.ellipse(p.size * 0.55 * flap, -p.size * 0.15, p.size * 0.6 * flap + 1, p.size * 0.45, 0.4, 0, TAU);
        ctx.fill();
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 0.09, p.size * 0.45, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
        break;
      }
      default:
        break;
    }
  }
}

interface Props {
  effect: EffectId;
  playing: boolean;
  replayKey: number;
  theme: ThemeMeta;
  /** 0.55 subtle · 1 balanced · 1.6 rich */
  density: number;
  /** 0.7 slow · 1 normal · 1.4 fast */
  speed: number;
}

/** Ambient particle layer drawn above the scene and below the controls. */
export function EffectCanvas({ effect, playing, replayKey, theme, density, speed }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const kind = effect === 'none' ? null : effect;

  useCanvasLoop(canvas, box, {
    playing,
    replayKey,
    speed,
    settleSeconds: 8,
    init: (env) => init(env, kind ?? 'sparkles', density),
    update: (s, dt, env) => { if (kind) update(s, dt, env, kind); },
    draw: (ctx, s, env) => { if (kind) draw(ctx, s, env, kind, theme); },
  });

  if (!kind) return null;

  return (
    <div
      ref={box}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
      style={{ mixBlendMode: theme.blend === 'screen' ? 'screen' : effect === 'sparkles' || effect === 'stars' || effect === 'fireflies' || effect === 'embers' || effect === 'light-rays' ? 'screen' : 'normal' }}
    >
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
