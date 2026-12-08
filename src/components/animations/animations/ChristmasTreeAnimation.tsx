import { useRef } from 'react';
import { useCanvasLoop, type LoopEnv } from '../useCanvasLoop';
import { GreetingOverlay } from '../GreetingOverlay';
import type { AnimationProps } from '../animationTypes';

type Kind = 'leaf' | 'ornament' | 'light' | 'trunk' | 'star' | 'ray';
interface Cell { ch: string; col: number; row: number; kind: Kind; sx: number; sy: number; delay: number; dur: number; hue: number; ph: number; dust: string }
interface Snow { x: number; y: number; v: number; ch: string; d: number }
interface State { cells: Cell[]; stars: { x: number; y: number; ch: string; ph: number }[]; snow: Snow[]; time: number; cols: number; rows: number; fs: number; ox: number; oy: number }

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const ease = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const LEAF = ['*', '^', '#', '&', '%', '+'];
const DUST = ['.', ':', '+', '*', '`', "'", '~'];
const ORN = ['o', 'O', '@', '0'];
const FONT = (fs: number) => `${fs}px "Courier New", ui-monospace, Menlo, Consolas, monospace`;

function init(env: LoopEnv): State {
  const H = 15;                       // tree rows
  const cols = H * 2 + 3, rows = H + 5;
  const fs = Math.max(8, Math.min(22, Math.floor(Math.min((env.width * 0.92) / (cols * 0.6), (env.height * 0.5) / (rows * 1.12)))));
  const cw = fs * 0.6, ch = fs * 1.12;
  const ox = env.width / 2 - (cols * cw) / 2 + cw / 2, oy = env.height * 0.04 + ch / 2;
  const cells: Cell[] = [];
  const add = (c: string, col: number, row: number, kind: Kind, hue = 0) => cells.push({
    ch: c, col, row, kind, sx: rand(0, env.width), sy: rand(-env.height * 0.2, env.height * 1.1), delay: rand(0.2, 2.6) + row * 0.05, dur: rand(1.2, 2.0), hue, ph: Math.random() * 6.28, dust: DUST[Math.floor(Math.random() * DUST.length)],
  });
  const mid = Math.floor(cols / 2);
  add('*', mid, 0, 'star', 48);
  [[-1, 0], [1, 0], [0, -0.0]].forEach(([dx]) => dx && add('-', mid + dx * 2, 0, 'ray', 48));
  for (let r = 0; r < H; r++) {
    const half = r;
    for (let c = -half; c <= half; c++) {
      const roll = Math.random();
      if (roll < 0.09 && Math.abs(c) < half) add(ORN[Math.floor(Math.random() * ORN.length)], mid + c, r + 1, 'ornament', [0, 48, 210, 300][Math.floor(Math.random() * 4)]);
      else if (roll < 0.17) add('*', mid + c, r + 1, 'light', [48, 0, 190, 130, 300][Math.floor(Math.random() * 5)]);
      else add(LEAF[Math.floor(Math.random() * LEAF.length)], mid + c, r + 1, 'leaf', rand(120, 150));
    }
  }
  for (let r = 0; r < 3; r++) for (let c = -1; c <= 1; c++) add(r === 1 && c === 0 ? '|' : '#', mid + c, H + 1 + r, 'trunk', 28);
  const stars = Array.from({ length: Math.round(90 * env.quality) }, () => ({ x: Math.random() * env.width, y: Math.random() * env.height, ch: Math.random() < 0.7 ? '.' : '+', ph: Math.random() * 6.28 }));
  const snow = Array.from({ length: env.reduced ? 0 : Math.round(34 * env.quality) }, () => ({ x: Math.random() * env.width, y: Math.random() * env.height, v: rand(12, 34), ch: Math.random() < 0.5 ? '*' : '.', d: rand(-10, 10) }));
  return { cells, stars, snow, time: 0, cols, rows, fs, ox, oy };
}

function update(s: State, dt: number, env: LoopEnv) {
  s.time += dt;
  for (const f of s.snow) { f.y += f.v * dt; f.x += Math.sin(s.time + f.d) * 8 * dt; if (f.y > env.height + 6) { f.y = -6; f.x = Math.random() * env.width; } }
}

function draw(ctx: CanvasRenderingContext2D, s: State, env: LoopEnv) {
  ctx.clearRect(0, 0, env.width, env.height);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = FONT(Math.max(8, Math.round(s.fs * 0.7)));
  for (const st of s.stars) { ctx.fillStyle = `rgba(210,220,255,${0.25 + 0.35 * Math.sin(s.time * 1.4 + st.ph)})`; ctx.fillText(st.ch, st.x, st.y); }
  for (const f of s.snow) { ctx.fillStyle = 'rgba(235,245,255,0.75)'; ctx.fillText(f.ch, f.x, f.y); }

  const cw = s.fs * 0.6, chh = s.fs * 1.12;
  const assembled = Math.min(1, Math.max(0, (s.time - 3.2) / 1));
  ctx.font = FONT(s.fs);
  for (const c of s.cells) {
    const p = ease((s.time - c.delay) / c.dur);
    if (s.time < c.delay) continue;
    const tx = s.ox + c.col * cw, ty = s.oy + c.row * chh;
    const x = c.sx + (tx - c.sx) * p, y = c.sy + (ty - c.sy) * p;
    const settled = p >= 1;
    const glyph = settled ? c.ch : p > 0.7 ? c.ch : c.dust;
    let color: string;
    switch (c.kind) {
      case 'leaf': color = `hsl(${c.hue + Math.sin(s.time * 0.8 + c.ph) * 8},65%,${42 + 10 * Math.sin(s.time * 1.1 + c.ph)}%)`; break;
      case 'trunk': color = 'hsl(28,55%,38%)'; break;
      case 'ornament': color = `hsl(${(c.hue + s.time * 25) % 360},85%,${60 + 8 * Math.sin(s.time * 2 + c.ph)}%)`; break;
      case 'light': { const on = 0.5 + 0.5 * Math.sin(s.time * 3 + c.ph); color = `hsla(${c.hue},100%,${55 + on * 25}%,${0.35 + on * 0.65})`; break; }
      default: color = 'hsl(48,100%,70%)';
    }
    ctx.globalAlpha = Math.min(1, p * 1.4);
    ctx.fillStyle = color;
    if (c.kind === 'star' || c.kind === 'ornament' || (c.kind === 'light' && settled)) { ctx.shadowColor = color; ctx.shadowBlur = c.kind === 'star' ? s.fs * (1.1 + 0.5 * Math.sin(s.time * 2.2)) : s.fs * 0.5; }
    if (c.kind === 'star') ctx.font = FONT(Math.round(s.fs * (1.9 + 0.15 * Math.sin(s.time * 2.2))));
    ctx.fillText(glyph, x, y);
    if (c.kind === 'star') ctx.font = FONT(s.fs);
    ctx.shadowBlur = 0;
  }
  ctx.globalAlpha = 1;
  // soft glow under the tree once assembled
  if (assembled > 0) {
    const g = ctx.createRadialGradient(env.width / 2, s.oy + s.fs * 9, 0, env.width / 2, s.oy + s.fs * 9, s.fs * 14);
    g.addColorStop(0, `rgba(80,200,120,${0.1 * assembled})`); g.addColorStop(1, 'rgba(80,200,120,0)');
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(0, 0, env.width, env.height); ctx.globalCompositeOperation = 'source-over';
  }
}

const ChristmasTreeAnimation = ({ recipientName, senderName, title, message, playing, replayKey }: AnimationProps) => {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useCanvasLoop(canvas, box, { playing, replayKey, init, update, draw, settleSeconds: 5 });
  return (
    <div ref={box} data-animation="ascii-christmas" className="relative h-full w-full overflow-hidden bg-[linear-gradient(180deg,#020512_0%,#07122b_60%,#0b1b2e_100%)]">
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0" />
      <GreetingOverlay recipientName={recipientName} senderName={senderName} title={title} message={message} placement="bottom" />
    </div>
  );
};
export default ChristmasTreeAnimation;
