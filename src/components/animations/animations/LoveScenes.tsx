import { GreetingOverlay } from '../GreetingOverlay';
import type { AnimationProps } from '../animationTypes';
import type { LoopEnv } from '../useCanvasLoop';
import { SceneCanvas, TAU, clamp, glow, heartPath, hsl, petalPath, pick, rand } from './kit';

/* -------------------------------- rose petals -------------------------------- */

interface Petal { x: number; y: number; size: number; vy: number; sway: number; phase: number; rot: number; vr: number; flip: number; hue: number; depth: number }
interface PetalState { petals: Petal[]; t: number }

function makePetal(env: LoopEnv, fromTop: boolean): Petal {
  const depth = rand(0.45, 1);
  return {
    x: rand(-30, env.width + 30),
    y: fromTop ? rand(-env.height * 0.3, -20) : rand(-20, env.height),
    size: rand(12, 26) * (0.6 + depth * 0.7),
    vy: rand(26, 58) * (0.55 + depth * 0.75),
    sway: rand(16, 44),
    phase: Math.random() * TAU,
    rot: Math.random() * TAU,
    vr: rand(-0.9, 0.9),
    flip: Math.random() * TAU,
    hue: pick([340, 348, 355, 5, 330]),
    depth,
  };
}

const initPetals = (env: LoopEnv): PetalState => ({ petals: Array.from({ length: Math.round(34 * env.quality) }, () => makePetal(env, false)), t: 0 });

function updatePetals(s: PetalState, dt: number, env: LoopEnv) {
  s.t += dt;
  for (let i = 0; i < s.petals.length; i++) {
    const p = s.petals[i];
    p.y += p.vy * dt;
    p.x += Math.sin(s.t * 0.8 + p.phase) * p.sway * dt;
    p.rot += p.vr * dt;
    p.flip += dt * 1.7;
    if (p.y > env.height + 40 || p.x < -80 || p.x > env.width + 80) s.petals[i] = makePetal(env, true);
  }
}

function drawPetals(ctx: CanvasRenderingContext2D, s: PetalState, env: LoopEnv) {
  const { width: w, height: h } = env;
  ctx.clearRect(0, 0, w, h);

  // soft romantic light wash
  const wash = ctx.createRadialGradient(w * 0.5, h * 0.2, 0, w * 0.5, h * 0.3, Math.max(w, h) * 0.75);
  wash.addColorStop(0, 'rgba(255,150,190,0.18)');
  wash.addColorStop(1, 'rgba(255,150,190,0)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, w, h);

  const sorted = [...s.petals].sort((a, b) => a.depth - b.depth);
  for (const p of sorted) {
    const squash = 0.35 + 0.65 * Math.abs(Math.cos(p.flip));
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.scale(squash, 1);
    const g = ctx.createLinearGradient(0, -p.size, 0, p.size);
    g.addColorStop(0, hsl(p.hue, 95, 88, 0.95));
    g.addColorStop(0.55, hsl(p.hue, 88, 66, 0.95));
    g.addColorStop(1, hsl(p.hue - 8, 82, 46, 0.92));
    ctx.fillStyle = g;
    petalPath(ctx, p.size * 0.72, p.size * 1.5);
    ctx.fill();
    ctx.strokeStyle = `rgba(255,255,255,${0.22 * p.depth})`;
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.restore();
  }
}

export const RosePetalsScene = (p: AnimationProps) => (
  <SceneCanvas
    id="rose-petals"
    background="radial-gradient(ellipse at 50% 0%,#4a1029 0%,#2a0a1d 55%,#140510 100%)"
    playing={p.playing}
    replayKey={p.replayKey}
    init={initPetals}
    update={updatePetals}
    draw={drawPetals}
    settleSeconds={5}
    overlay={<GreetingOverlay recipientName={p.recipientName} senderName={p.senderName} title={p.title} message={p.message} />}
  />
);

/* -------------------------------- bokeh hearts -------------------------------- */

interface Floater { x: number; y: number; size: number; vy: number; sway: number; phase: number; hue: number; kind: 'heart' | 'bokeh'; alpha: number }
interface BokehState { list: Floater[]; t: number }

function makeFloater(env: LoopEnv, fromBottom: boolean): Floater {
  const kind: 'heart' | 'bokeh' = Math.random() < 0.62 ? 'heart' : 'bokeh';
  return {
    x: rand(0, env.width),
    y: fromBottom ? env.height + rand(20, 120) : rand(0, env.height),
    size: kind === 'heart' ? rand(10, 26) : rand(30, 90),
    vy: rand(12, 30),
    sway: rand(8, 24),
    phase: Math.random() * TAU,
    hue: pick([335, 345, 355, 5, 320]),
    kind,
    alpha: kind === 'heart' ? rand(0.65, 1) : rand(0.08, 0.2),
  };
}

const initBokeh = (env: LoopEnv): BokehState => ({ list: Array.from({ length: Math.round(40 * env.quality) }, () => makeFloater(env, false)), t: 0 });

function updateBokeh(s: BokehState, dt: number, env: LoopEnv) {
  s.t += dt;
  for (let i = 0; i < s.list.length; i++) {
    const f = s.list[i];
    f.y -= f.vy * dt;
    f.x += Math.sin(s.t * 0.7 + f.phase) * f.sway * dt;
    if (f.y < -f.size * 2) s.list[i] = makeFloater(env, true);
  }
}

function drawBokeh(ctx: CanvasRenderingContext2D, s: BokehState, env: LoopEnv) {
  const { width: w, height: h } = env;
  ctx.clearRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'lighter';
  for (const f of s.list) {
    const twinkle = 0.75 + 0.25 * Math.sin(s.t * 1.6 + f.phase);
    if (f.kind === 'bokeh') {
      glow(ctx, f.x, f.y, f.size, hsl(f.hue, 90, 62, f.alpha * twinkle), 1);
    } else {
      glow(ctx, f.x, f.y, f.size * 1.9, hsl(f.hue, 90, 55, 0.14 * twinkle), 1);
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(Math.sin(s.t * 0.6 + f.phase) * 0.18);
      ctx.fillStyle = hsl(f.hue, 92, 68, f.alpha * twinkle);
      heartPath(ctx, 0, 0, f.size * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.globalCompositeOperation = 'source-over';
}

export const BokehHeartsScene = (p: AnimationProps) => (
  <SceneCanvas
    id="bokeh-hearts"
    background="radial-gradient(ellipse at 50% 55%,#3c0d2c 0%,#21061a 55%,#0d020a 100%)"
    playing={p.playing}
    replayKey={p.replayKey}
    init={initBokeh}
    update={updateBokeh}
    draw={drawBokeh}
    settleSeconds={5}
    overlay={<GreetingOverlay recipientName={p.recipientName} senderName={p.senderName} title={p.title} message={p.message} />}
  />
);

/* --------------------------------- kaleidoscope -------------------------------- */

interface KaleidoState { t: number; hue: number }
const initKaleido = (_env: LoopEnv): KaleidoState => ({ t: 0, hue: 0 });

function updateKaleido(s: KaleidoState, dt: number) {
  s.t += dt;
  s.hue = (s.hue + dt * 14) % 360;
}

function drawKaleido(ctx: CanvasRenderingContext2D, s: KaleidoState, env: LoopEnv) {
  const { width: w, height: h } = env;
  ctx.clearRect(0, 0, w, h);
  const cx = w / 2;
  const cy = h * 0.46;
  const R = Math.min(w, h) * 0.46;
  const folds = 8;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalCompositeOperation = 'lighter';

  for (let f = 0; f < folds; f++) {
    ctx.save();
    ctx.rotate((f / folds) * TAU + s.t * 0.14);
    for (let ring = 0; ring < 4; ring++) {
      const rr = R * (0.26 + ring * 0.22);
      const petals = 5 + ring;
      for (let i = 0; i < petals; i++) {
        const a = (i / petals) * (TAU / folds) * 1.5 + s.t * (0.25 + ring * 0.12);
        const x = Math.cos(a) * rr;
        const y = Math.sin(a) * rr * 0.96;
        const size = (12 + ring * 8) * (0.75 + 0.25 * Math.sin(s.t * 1.4 + ring + i));
        const hue = (s.hue + ring * 34 + i * 12) % 360;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a + Math.PI / 2);
        ctx.fillStyle = hsl(hue, 88, 62, 0.5);
        petalPath(ctx, size * 0.5, size * 1.15);
        ctx.fill();
        ctx.fillStyle = hsl(hue, 95, 82, 0.35);
        petalPath(ctx, size * 0.22, size * 0.55);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // central bloom
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU + s.t * 0.4;
    const r = R * 0.12 * (1 + 0.18 * Math.sin(s.t * 2 + i));
    ctx.fillStyle = hsl((s.hue + 180 + i * 18) % 360, 95, 70, 0.55);
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 5, 0, TAU);
    ctx.fill();
  }
  glow(ctx, 0, 0, R * 0.2, `rgba(255,240,255,${0.18 + 0.1 * Math.sin(s.t * 2)})`, 1);
  ctx.restore();
  ctx.globalCompositeOperation = 'source-over';

  // vignette keeps the text readable
  const vg = ctx.createRadialGradient(cx, cy, Math.min(w, h) * 0.12, cx, cy, Math.max(w, h) * 0.72);
  vg.addColorStop(0, 'rgba(0,0,0,0.42)');
  vg.addColorStop(0.55, 'rgba(0,0,0,0.16)');
  vg.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);
}

export const KaleidoscopeScene = (p: AnimationProps) => (
  <SceneCanvas
    id="kaleidoscope"
    background="radial-gradient(ellipse at 50% 45%,#1a0f3a 0%,#0f0722 60%,#05030f 100%)"
    playing={p.playing}
    replayKey={p.replayKey}
    init={initKaleido}
    update={updateKaleido}
    draw={drawKaleido}
    settleSeconds={4}
    overlay={<GreetingOverlay recipientName={p.recipientName} senderName={p.senderName} title={p.title} message={p.message} />}
  />
);
