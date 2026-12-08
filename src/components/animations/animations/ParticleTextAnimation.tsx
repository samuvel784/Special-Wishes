import { useRef } from 'react';
import { useCanvasLoop, type LoopEnv } from '../useCanvasLoop';
import type { AnimationProps } from '../animationTypes';

interface P { x: number; y: number; z: number; tx: number; ty: number; tz: number; seed: number; rate: number; hue: number; on: boolean; delay: number; a: number }
interface Scene { kind: 'sphere' | 'text'; lines: string[]; font: number; hold: number }
interface State { order: number[]; ps: P[]; scenes: Scene[]; idx: number; t: number; angle: number; time: number; targets: { x: number; y: number }[]; props: Pick<AnimationProps, 'recipientName' | 'title' | 'message'> }

let current: Pick<AnimationProps, 'recipientName' | 'title' | 'message'> = { recipientName: '', title: '', message: '' };
const FONT = (px: number, w = 700) => `${w} ${px}px "Playfair Display", Georgia, serif`;

/** Word-wrap `text` into lines that fit; shrink the font until it fits; paginate if it cannot fit at minFont. */
function layout(ctx: CanvasRenderingContext2D, text: string, maxW: number, maxH: number, maxFont: number, minFont: number, weight = 700): { lines: string[]; font: number }[] {
  const wrap = (font: number, words: string[]) => {
    ctx.font = FONT(font, weight);
    const lines: string[] = []; let line = '';
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width <= maxW || !line) line = test; else { lines.push(line); line = w; }
    }
    if (line) lines.push(line);
    return lines;
  };
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [{ lines: [''], font: minFont }];
  for (let f = maxFont; f >= minFont; f -= 2) {
    const lines = wrap(f, words);
    if (lines.length * f * 1.25 <= maxH) return [{ lines, font: f }];
  }
  // Too long even at minFont: split into pages, each filling the box at minFont (no clipping).
  const pages: { lines: string[]; font: number }[] = [];
  let rest = words.slice();
  while (rest.length && pages.length < 40) {
    let take = rest.length;
    while (take > 1 && wrap(minFont, rest.slice(0, take)).length * minFont * 1.25 > maxH) take = Math.max(1, Math.floor(take * 0.85));
    pages.push({ lines: wrap(minFont, rest.slice(0, take)), font: minFont });
    rest = rest.slice(take);
  }
  return pages;
}

function sampleTargets(scene: Scene, env: LoopEnv, wantCount: number): { x: number; y: number }[] {
  const off = document.createElement('canvas');
  off.width = env.width; off.height = env.height;
  const c = off.getContext('2d', { willReadFrequently: true });
  if (!c) return [];
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const lh = scene.font * 1.25;
  const top = env.height / 2 - (scene.lines.length * lh) / 2 + lh / 2;
  c.font = FONT(scene.font, scene.lines.length > 1 && scene.font < 30 ? 500 : 700);
  scene.lines.forEach((l, i) => c.fillText(l, env.width / 2, top + i * lh));
  const data = c.getImageData(0, 0, env.width, env.height).data;
  const stride = env.width < 500 ? 1 : 2; // fine sampling so glyphs are solid, not a dotted grid
  const pts: { x: number; y: number }[] = [];
  for (let y = 0; y < env.height; y += stride) for (let x = 0; x < env.width; x += stride) if (data[(y * env.width + x) * 4 + 3] > 140) pts.push({ x, y });
  for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
  return pts;
}

function buildScenes(env: LoopEnv): Scene[] {
  const off = document.createElement('canvas').getContext('2d');
  const { recipientName, title, message } = current;
  const maxW = env.width * 0.86;
  const maxH = env.height * 0.62;
  if (!off) return [{ kind: 'sphere', lines: [], font: 0, hold: 3 }];
  const one = (text: string, maxFont: number, minFont: number, hold: number): Scene[] =>
    layout(off, text, maxW, maxH, maxFont, minFont).map((p) => ({ kind: 'text', lines: p.lines, font: p.font, hold: Math.max(hold, text.length / 24) }));
  if (env.reduced) return one(title || recipientName, Math.min(64, env.width / 7), 20, 3);
  return [
    { kind: 'sphere', lines: [], font: 0, hold: 2.4 },
    ...one(recipientName, Math.min(84, env.width / 5), 28, 2.6),
    ...one(title, Math.min(60, env.width / 7), 22, 2.8),
    ...one(message, 30, 15, 3.4),
  ];
}

function retarget(s: State, env: LoopEnv) {
  const sc = s.scenes[s.idx];
  if (sc.kind === 'text') {
    s.targets = sampleTargets(sc, env, s.ps.length);
    // Which particles form the text is random (not index order), so the sphere dissolves evenly.
    s.ps.forEach((p) => { p.on = false; p.delay = Math.random() * 0.7; });
    s.targets.forEach((t, i) => {
      const p = s.ps[s.order[i % s.order.length]];
      if (i >= s.ps.length) return;
      p.on = true; p.tx = t.x; p.ty = t.y; p.tz = 0;
    });
  } else {
    s.ps.forEach((p) => { p.on = true; p.delay = Math.random() * 0.4; });
  }
  s.t = 0;
}

function init(env: LoopEnv): State {
  const n = Math.round(4200 * env.quality);
  const ps: P[] = Array.from({ length: n }, (_, i) => ({ x: env.width / 2, y: env.height / 2, z: 0, tx: 0, ty: 0, tz: 0, seed: Math.random() * 6.28, rate: 2.2 + Math.random() * 2.6, hue: 185 + Math.random() * 95, on: true, delay: 0, a: 1 }));
  const order = ps.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const s: State = { order, ps, scenes: buildScenes(env), idx: 0, t: 0, angle: 0, time: 0, targets: [], props: current };
  // start as a scattered cloud that gathers into the sphere
  ps.forEach((p) => { const a = Math.random() * 6.28; const r = Math.max(env.width, env.height) * (0.4 + Math.random() * 0.5); p.x = env.width / 2 + Math.cos(a) * r; p.y = env.height / 2 + Math.sin(a) * r; });
  retarget(s, env);
  return s;
}

function update(s: State, dt: number, env: LoopEnv) {
  s.time += dt; s.t += dt; s.angle += dt * 0.7;
  const sc = s.scenes[s.idx];
  if (s.t > sc.hold && s.idx < s.scenes.length - 1) { s.idx++; retarget(s, env); }
  const R = Math.min(env.width, env.height) * 0.3;
  const sphere = s.scenes[s.idx].kind === 'sphere';
  const n = s.ps.length;
  const ga = Math.PI * (3 - Math.sqrt(5));
  const cosA = Math.cos(s.angle), sinA = Math.sin(s.angle);
  for (let i = 0; i < n; i++) {
    const p = s.ps[i];
    if (sphere) {
      const yy = 1 - (i / (n - 1)) * 2; const rr = Math.sqrt(1 - yy * yy); const th = ga * i;
      const x0 = Math.cos(th) * rr * R, z0 = Math.sin(th) * rr * R;
      p.tx = env.width / 2 + x0 * cosA - z0 * sinA; p.tz = x0 * sinA + z0 * cosA; p.ty = env.height / 2 + yy * R;
    }
    p.a += ((p.on ? 1 : 0.14) - p.a) * (1 - Math.exp(-3 * dt)); // unused particles fade, they don't pop out
    if (s.t < p.delay) continue;
    const k = 1 - Math.exp(-p.rate * dt);
    const dx = p.tx - p.x, dy = p.ty - p.y;
    const curl = Math.min(1, Math.hypot(dx, dy) / 200) * 1.2;
    p.x += dx * k + Math.sin(s.time * 2 + p.seed) * curl * 40 * dt;
    p.y += dy * k + Math.cos(s.time * 2.3 + p.seed) * curl * 40 * dt;
    p.z += (p.tz - p.z) * k;
    if (!p.on) { p.x += (env.width / 2 + Math.cos(p.seed + s.time * 0.2) * R * 1.15 - p.x) * 0.5 * dt; p.y += (env.height / 2 + Math.sin(p.seed + s.time * 0.2) * R * 1.15 - p.y) * 0.5 * dt; }
  }
}

function draw(ctx: CanvasRenderingContext2D, s: State, env: LoopEnv) {
  ctx.clearRect(0, 0, env.width, env.height);
  const sphere = s.scenes[s.idx].kind === 'sphere';
  if (sphere) {
    const g = ctx.createRadialGradient(env.width / 2, env.height / 2, 0, env.width / 2, env.height / 2, Math.min(env.width, env.height) * 0.45);
    g.addColorStop(0, 'rgba(120,90,255,0.30)'); g.addColorStop(1, 'rgba(120,90,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, env.width, env.height);
  }
  ctx.globalCompositeOperation = 'lighter';
  const f = 600;
  for (const p of s.ps) {
    const depth = f / (f + p.z * 0.9);
    const size = (0.9 + 1.4 * p.a) * (0.75 + depth * 0.45);
    const hue = p.hue + Math.sin(s.time * 0.6 + p.seed) * 12;
    ctx.fillStyle = `hsla(${hue},95%,${50 + 18 * p.a}%,${0.12 + 0.83 * p.a})`;
    ctx.fillRect(p.x - size / 2, p.y - size / 2, size, size);
  }
  ctx.globalCompositeOperation = 'source-over';
}

const ParticleTextAnimation = ({ recipientName, title, message, playing, replayKey }: AnimationProps) => {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  current = { recipientName, title, message };
  const { reduced } = useCanvasLoop(canvas, box, { playing, replayKey, init, update, draw, settleSeconds: 4 });
  return (
    <div ref={box} data-animation="particle-text" className="relative h-full w-full overflow-hidden bg-[radial-gradient(ellipse_at_center,#0d0b2a_0%,#05040f_75%)]">
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0" />
      {/* The canvas is decorative; the real text is always available to assistive tech (and shown when motion is reduced). */}
      <div className={reduced ? 'absolute inset-x-0 bottom-0 z-10 max-h-[30%] overflow-y-auto px-4 pb-4 text-center text-white' : 'sr-only'}>
        <h2 className="font-display text-xl font-bold">{title}</h2>
        <p className="whitespace-pre-line break-words">{message}</p>
      </div>
    </div>
  );
};
export default ParticleTextAnimation;
