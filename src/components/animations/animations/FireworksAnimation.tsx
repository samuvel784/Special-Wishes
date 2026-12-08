import { useRef } from 'react';
import { useCanvasLoop, type LoopEnv } from '../useCanvasLoop';
import { GreetingOverlay } from '../GreetingOverlay';
import type { AnimationProps } from '../animationTypes';

interface Rocket { x: number; y: number; vy: number; decel: number; targetY: number; hue: number; trail: { x: number; y: number }[]; kind: Kind }
interface Spark { x: number; y: number; vx: number; vy: number; life: number; max: number; hue: number; light: number; size: number; grav: number; flick: number }
type Kind = 'peony' | 'ring' | 'willow' | 'crackle';
interface State { rockets: Rocket[]; sparks: Spark[]; stars: { x: number; y: number; r: number; p: number }[]; time: number; next: number; launched: number }

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const KINDS: Kind[] = ['peony', 'peony', 'ring', 'willow', 'crackle'];

function init(env: LoopEnv): State {
  const stars = Array.from({ length: Math.round(70 * env.quality) }, () => ({ x: Math.random() * env.width, y: Math.random() * env.height * 0.7, r: rand(0.4, 1.3), p: Math.random() * 6.28 }));
  return { rockets: [], sparks: [], stars, time: 0, next: 0.35, launched: 0 };
}

function launch(s: State, env: LoopEnv) {
  const h = env.height;
  const targetY = h * rand(0.12, 0.55); // bursts fill the upper sky, not just the middle
  const decel = h * rand(0.95, 1.2);
  s.rockets.push({
    x: env.width * rand(0.1, 0.9), y: h + 6, vy: -Math.sqrt(2 * decel * (h + 6 - targetY)) * 1.03, decel, targetY,
    hue: rand(0, 360), trail: [], kind: KINDS[Math.floor(Math.random() * KINDS.length)],
  });
  s.launched++;
}

function burst(s: State, r: Rocket, env: LoopEnv) {
  const scale = Math.min(env.width, env.height) / 520;
  const size = [0.55, 0.85, 1.2][Math.floor(Math.random() * 3)];
  const count = Math.round((r.kind === 'ring' ? 72 : 120) * size * env.quality);
  const hue2 = (r.hue + rand(40, 170)) % 360;
  const base = rand(90, 150) * size * scale;
  for (let i = 0; i < count && s.sparks.length < 1100 * env.quality; i++) {
    const a = r.kind === 'ring' ? (i / count) * Math.PI * 2 : Math.random() * Math.PI * 2;
    const sp = r.kind === 'ring' ? base : base * Math.sqrt(Math.random());
    const willow = r.kind === 'willow';
    s.sparks.push({
      x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0, max: willow ? rand(2.2, 3.0) : rand(1.2, 2.1),
      hue: i % 2 ? r.hue : hue2, light: rand(55, 78), size: rand(1.1, 2.2) * (0.6 + scale * 0.5),
      grav: (willow ? 55 : 85) * scale, flick: Math.random() * 6.28,
    });
  }
  if (r.kind === 'crackle') {
    for (let i = 0; i < 24 * env.quality; i++) {
      const a = Math.random() * 6.28;
      s.sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * base * 0.35, vy: Math.sin(a) * base * 0.35, life: -rand(0.5, 1.1), max: 0.5, hue: 50, light: 85, size: 1.6, grav: 40 * scale, flick: 0 });
    }
  }
}

function update(s: State, dt: number, env: LoopEnv) {
  s.time += dt;
  s.next -= dt;
  if (s.next <= 0) {
    launch(s, env);
    s.next = s.launched < 3 ? 0.3 : rand(0.4, 1.3);
  }
  for (let i = s.rockets.length - 1; i >= 0; i--) {
    const r = s.rockets[i];
    r.vy += r.decel * dt;
    r.y += r.vy * dt;
    r.x += Math.sin(r.y * 0.04) * 6 * dt;
    r.trail.push({ x: r.x, y: r.y });
    if (r.trail.length > 14) r.trail.shift();
    if (r.y <= r.targetY || r.vy >= -env.height * 0.03) { burst(s, r, env); s.rockets.splice(i, 1); }
  }
  const drag = Math.pow(0.5, dt * 1.6);
  for (let i = s.sparks.length - 1; i >= 0; i--) {
    const p = s.sparks[i];
    p.life += dt;
    if (p.life < 0) continue;
    if (p.life > p.max) { s.sparks.splice(i, 1); continue; }
    p.vx *= drag; p.vy = p.vy * drag + p.grav * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
  }
}

function draw(ctx: CanvasRenderingContext2D, s: State, env: LoopEnv) {
  // Fade previous frame toward transparent: gives soft trails without any full-screen flash.
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = env.reduced ? 'rgba(0,0,0,1)' : 'rgba(0,0,0,0.2)';
  ctx.fillRect(0, 0, env.width, env.height);
  ctx.globalCompositeOperation = 'lighter';

  for (const st of s.stars) {
    ctx.fillStyle = `rgba(255,255,255,${0.25 + 0.25 * Math.sin(s.time * 1.5 + st.p)})`;
    ctx.fillRect(st.x, st.y, st.r, st.r);
  }
  for (const r of s.rockets) {
    ctx.lineCap = 'round';
    for (let i = 1; i < r.trail.length; i++) {
      const k = i / r.trail.length;
      ctx.strokeStyle = `hsla(40,100%,75%,${k * 0.8})`; ctx.lineWidth = 0.8 + k * 2.2;
      ctx.beginPath(); ctx.moveTo(r.trail[i - 1].x, r.trail[i - 1].y); ctx.lineTo(r.trail[i].x, r.trail[i].y); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,240,200,0.95)';
    ctx.beginPath(); ctx.arc(r.x, r.y, 2.4, 0, 6.283); ctx.fill();
  }
  for (const p of s.sparks) {
    if (p.life < 0) continue;
    const k = 1 - p.life / p.max;
    const a = Math.max(0, k * k) * (0.75 + 0.25 * Math.sin(p.life * 30 + p.flick));
    ctx.fillStyle = `hsla(${p.hue},100%,${p.light}%,${a * 0.3})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size * 3, 0, 6.283); ctx.fill();
    ctx.fillStyle = `hsla(${p.hue},100%,${p.light + 12}%,${a})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.283); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
}

const FireworksAnimation = ({ recipientName, senderName, title, message, playing, replayKey }: AnimationProps) => {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  // Reduced motion: still frame taken mid-show.
  useCanvasLoop(canvas, box, { playing, replayKey, init, update, draw, settleSeconds: 2.4 });
  return (
    <div ref={box} data-animation="fireworks" className="relative h-full w-full overflow-hidden bg-[radial-gradient(ellipse_at_50%_100%,#1b1448_0%,#0a0b25_55%,#04040f_100%)]">
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0" />
      <GreetingOverlay recipientName={recipientName} senderName={senderName} title={title} message={message} />
    </div>
  );
};
export default FireworksAnimation;
