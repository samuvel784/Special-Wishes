import { GreetingOverlay } from '../GreetingOverlay';
import type { AnimationProps } from '../animationTypes';
import type { LoopEnv } from '../useCanvasLoop';
import { SceneCanvas, TAU, clamp, glow, heartPath, hsl, makeStars, pick, rand, drawStars } from './kit';

/* ---------------------------------- balloons --------------------------------- */

interface Balloon { x: number; y: number; r: number; hue: number; vy: number; sway: number; phase: number }
interface BalloonState { list: Balloon[]; t: number }

const BALLOON_HUES = [345, 10, 28, 48, 140, 175, 205, 260, 285, 320];

function spawnBalloon(env: LoopEnv, fromBottom: boolean): Balloon {
  const r = rand(22, 40) * clamp(Math.min(env.width, env.height) / 620, 0.7, 1.25);
  return {
    x: rand(r, Math.max(r + 1, env.width - r)),
    y: fromBottom ? env.height + r * 1.6 : rand(0, env.height),
    r,
    hue: pick(BALLOON_HUES),
    vy: rand(16, 34) * (env.height / 600),
    sway: rand(10, 26),
    phase: Math.random() * TAU,
  };
}

const initBalloons = (env: LoopEnv): BalloonState => ({
  list: Array.from({ length: Math.round(11 * env.quality) }, () => spawnBalloon(env, false)),
  t: 0,
});

function updateBalloons(s: BalloonState, dt: number, env: LoopEnv) {
  s.t += dt;
  for (let i = 0; i < s.list.length; i++) {
    const b = s.list[i];
    b.y -= b.vy * dt;
    b.x += Math.sin(s.t * 0.9 + b.phase) * b.sway * dt;
    if (b.y < -b.r * 3) s.list[i] = spawnBalloon(env, true);
  }
}

function drawBalloons(ctx: CanvasRenderingContext2D, s: BalloonState, env: LoopEnv) {
  ctx.clearRect(0, 0, env.width, env.height);
  for (const b of s.list) {
    const rx = b.r * 0.86;
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y + b.r * 1.1);
    ctx.quadraticCurveTo(b.x + Math.sin(s.t * 1.6 + b.phase) * b.r * 0.6, b.y + b.r * 2.2, b.x, b.y + b.r * 3.1);
    ctx.stroke();

    const g = ctx.createRadialGradient(b.x - rx * 0.35, b.y - b.r * 0.45, rx * 0.12, b.x, b.y, b.r * 1.15);
    g.addColorStop(0, hsl(b.hue, 100, 88, 0.98));
    g.addColorStop(0.45, hsl(b.hue, 92, 66, 0.95));
    g.addColorStop(1, hsl(b.hue, 85, 40, 0.92));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(b.x, b.y, rx, b.r, 0, 0, TAU);
    ctx.fill();

    ctx.fillStyle = hsl(b.hue, 90, 45);
    ctx.beginPath();
    ctx.moveTo(b.x - 4, b.y + b.r * 0.97);
    ctx.lineTo(b.x + 4, b.y + b.r * 0.97);
    ctx.lineTo(b.x, b.y + b.r * 1.12);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(b.x - rx * 0.32, b.y - b.r * 0.42, rx * 0.16, b.r * 0.24, -0.5, 0, TAU);
    ctx.fill();
  }
}

export const BalloonsScene = (p: AnimationProps) => (
  <SceneCanvas
    id="balloons-rise"
    background="linear-gradient(180deg,#2b1055 0%,#512b81 45%,#8f5a9e 100%)"
    playing={p.playing}
    replayKey={p.replayKey}
    init={initBalloons}
    update={updateBalloons}
    draw={drawBalloons}
    settleSeconds={4}
    overlay={<GreetingOverlay recipientName={p.recipientName} senderName={p.senderName} title={p.title} message={p.message} />}
  />
);

/* --------------------------------- candle cake -------------------------------- */

interface Flame { phase: number }
interface Puff { x: number; y: number; vy: number; life: number; r: number }
interface CakeState { t: number; lit: boolean; relightAt: number; candles: { x: number; y: number; flame: Flame }[]; puffs: Puff[] }

function initCake(env: LoopEnv): CakeState {
  const count = env.width < 420 ? 3 : 5;
  const spread = Math.min(env.width * 0.46, 240);
  const top = env.height * 0.52;
  const candles = Array.from({ length: count }, (_, i) => ({
    x: env.width / 2 + (i - (count - 1) / 2) * (spread / Math.max(1, count - 1)),
    y: top,
    flame: { phase: Math.random() * TAU },
  }));
  return { t: 0, lit: true, relightAt: 0, candles, puffs: [] };
}

function updateCake(s: CakeState, dt: number, env: LoopEnv) {
  s.t += dt;
  if (!s.lit && s.t > s.relightAt) s.lit = true;
  for (let i = s.puffs.length - 1; i >= 0; i--) {
    const p = s.puffs[i];
    p.life -= dt;
    p.y -= p.vy * dt;
    p.vy *= 0.995;
    p.r += 16 * dt;
    if (p.life <= 0 || p.y < -20) s.puffs.splice(i, 1);
  }
  if (!s.lit && s.puffs.length < 60 && Math.random() < dt * 6) {
    const c = pick(s.candles);
    s.puffs.push({ x: c.x + rand(-2, 2), y: c.y - 14, vy: rand(14, 26), life: rand(1.2, 2.2), r: rand(3, 6) });
  }
  void env;
}

function blowCandles(s: CakeState) {
  if (s.lit) {
    s.lit = false;
    s.relightAt = s.t + 4.5;
    for (const c of s.candles) {
      for (let i = 0; i < 6; i++) s.puffs.push({ x: c.x, y: c.y - 14, vy: rand(18, 34), life: rand(1.4, 2.6), r: rand(3, 7) });
    }
  } else {
    s.lit = true;
  }
}

function drawCake(ctx: CanvasRenderingContext2D, s: CakeState, env: LoopEnv) {
  const { width: w, height: h } = env;
  ctx.clearRect(0, 0, w, h);
  const cx = w / 2;
  const baseY = h * 0.78;
  const cakeW = Math.min(w * 0.62, 380);
  const tiers = [
    { y: baseY, w: cakeW, h: Math.min(h * 0.13, 74), c1: '#f9d7e3', c2: '#e79cb4' },
    { y: baseY - Math.min(h * 0.13, 74), w: cakeW * 0.74, h: Math.min(h * 0.11, 62), c1: '#fdeaf1', c2: '#f2b8ca' },
  ];

  // plate + glow
  glow(ctx, cx, baseY + 6, cakeW * 0.7, 'rgba(255,200,120,0.30)', 0.9);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.ellipse(cx, baseY + 6, cakeW * 0.66, 14, 0, 0, TAU);
  ctx.fill();

  for (const t of tiers) {
    const g = ctx.createLinearGradient(cx - t.w / 2, t.y - t.h, cx + t.w / 2, t.y);
    g.addColorStop(0, t.c2);
    g.addColorStop(0.35, t.c1);
    g.addColorStop(1, t.c2);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(cx - t.w / 2, t.y - t.h, t.w, t.h, 10);
    ctx.fill();

    // frosting drips
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.roundRect(cx - t.w / 2, t.y - t.h, t.w, 12, 8);
    ctx.fill();
    const drips = Math.round(t.w / 26);
    for (let i = 0; i < drips; i++) {
      const x = cx - t.w / 2 + 10 + i * ((t.w - 20) / Math.max(1, drips - 1));
      const dh = 10 + 8 * (0.5 + 0.5 * Math.sin(i * 1.9));
      ctx.beginPath();
      ctx.arc(x, t.y - t.h + 10, 7, 0, Math.PI);
      ctx.fill();
      ctx.fillRect(x - 7, t.y - t.h + 4, 14, dh);
      ctx.beginPath();
      ctx.arc(x, t.y - t.h + 4 + dh, 7, 0, TAU);
      ctx.fill();
    }
    // sprinkles
    const confettiHues = [340, 20, 50, 160, 200, 280];
    for (let i = 0; i < Math.round(t.w / 34); i++) {
      ctx.fillStyle = hsl(pick(confettiHues), 90, 70, 0.9);
      ctx.fillRect(cx - t.w / 2 + 8 + ((i * 47) % (t.w - 16)), t.y - t.h * 0.55 + ((i * 29) % (t.h * 0.4)), 4, 7);
    }
  }

  for (const c of s.candles) {
    ctx.fillStyle = '#fff6f0';
    ctx.fillRect(c.x - 3.5, c.y - 26, 7, 30);
    ctx.fillStyle = hsl((c.x * 3) % 360, 80, 62);
    for (let i = 0; i < 3; i++) ctx.fillRect(c.x - 3.5, c.y - 24 + i * 9, 7, 3);

    if (s.lit) {
      const f = 1 + 0.18 * Math.sin(s.t * 9 + c.flame.phase);
      glow(ctx, c.x, c.y - 34, 16 * f, 'rgba(255,170,60,0.65)', 0.9);
      ctx.fillStyle = 'rgba(255,233,170,0.98)';
      ctx.beginPath();
      ctx.moveTo(c.x, c.y - 26);
      ctx.quadraticCurveTo(c.x + 6, c.y - 36, c.x, c.y - 44 * f);
      ctx.quadraticCurveTo(c.x - 6, c.y - 36, c.x, c.y - 26);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.arc(c.x, c.y - 32, 1.8, 0, TAU);
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(60,60,60,0.8)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(c.x, c.y - 26);
      ctx.lineTo(c.x, c.y - 30);
      ctx.stroke();
    }
  }

  for (const p of s.puffs) {
    ctx.fillStyle = `rgba(220,220,230,${clamp(p.life / 2.4, 0, 1) * 0.55})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, TAU);
    ctx.fill();
  }

  const hint = s.lit ? 'Tap the cake to blow out the candles' : 'Wish made ✨';
  ctx.font = '500 12px ui-sans-serif, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.62)';
  ctx.fillText(hint, cx, h - 14);
}

export const CandleCakeScene = (p: AnimationProps) => (
  <SceneCanvas
    id="candle-cake"
    background="linear-gradient(180deg,#2a1030 0%,#44163f 55%,#1c0b20 100%)"
    playing={p.playing}
    replayKey={p.replayKey}
    init={initCake}
    update={updateCake}
    draw={drawCake}
    settleSeconds={5}
    onPointer={(s) => blowCandles(s)}
    overlay={<GreetingOverlay recipientName={p.recipientName} senderName={p.senderName} title={p.title} message={p.message} placement="bottom" />}
  />
);

/* -------------------------------- confetti pop -------------------------------- */

interface Flake { x: number; y: number; vx: number; vy: number; rot: number; vr: number; w: number; h: number; hue: number; life: number; max: number; ribbon: boolean; phase: number }
interface ConfettiState { flakes: Flake[]; t: number; next: number; side: number }

function shoot(s: ConfettiState, env: LoopEnv) {
  const fromLeft = s.side % 2 === 0;
  s.side++;
  const ox = fromLeft ? -6 : env.width + 6;
  const oy = env.height + 10;
  const angle = fromLeft ? rand(-72, -44) : rand(-136, -108);
  const power = rand(620, 900) * clamp(env.height / 620, 0.75, 1.3);
  const count = Math.round(70 * env.quality);
  for (let i = 0; i < count; i++) {
    const a = (angle * Math.PI) / 180 + rand(-0.22, 0.22);
    const v = power * rand(0.55, 1.15);
    s.flakes.push({
      x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      rot: Math.random() * TAU, vr: rand(-9, 9),
      w: rand(5, 11), h: rand(8, 17),
      hue: pick([350, 12, 32, 48, 95, 160, 205, 265, 300]),
      life: 0, max: rand(3.4, 6), ribbon: Math.random() < 0.22, phase: Math.random() * TAU,
    });
  }
  if (s.flakes.length > 700) s.flakes.splice(0, s.flakes.length - 700);
}

const initConfetti = (env: LoopEnv): ConfettiState => {
  const s: ConfettiState = { flakes: [], t: 0, next: 0.9, side: 0 };
  shoot(s, env);
  shoot(s, env);
  return s;
};

function updateConfetti(s: ConfettiState, dt: number, env: LoopEnv) {
  s.t += dt;
  s.next -= dt;
  if (s.next <= 0) {
    shoot(s, env);
    s.next = rand(1.1, 1.9);
  }
  for (let i = s.flakes.length - 1; i >= 0; i--) {
    const f = s.flakes[i];
    f.life += dt;
    const drag = Math.pow(0.55, dt);
    f.vx *= drag;
    f.vy = f.vy * drag + 210 * dt;
    f.x += f.vx * dt + Math.sin(f.life * 5 + f.phase) * 26 * dt;
    f.y += f.vy * dt;
    f.rot += f.vr * dt;
    if (f.life > f.max || f.y > env.height + 60) s.flakes.splice(i, 1);
  }
}

function drawConfetti(ctx: CanvasRenderingContext2D, s: ConfettiState, env: LoopEnv) {
  ctx.clearRect(0, 0, env.width, env.height);
  for (const f of s.flakes) {
    const k = clamp(f.life / f.max, 0, 1);
    const alpha = k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.rot);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = hsl(f.hue, 95, 68);
    if (f.ribbon) {
      ctx.fillRect(-f.w * 0.3, -f.h * 1.1, f.w * 0.6, f.h * 2.2);
      ctx.fillStyle = hsl(f.hue, 95, 86, 0.8);
      ctx.fillRect(-f.w * 0.15, -f.h, f.w * 0.3, f.h * 0.6);
    } else {
      const squash = Math.abs(Math.cos(f.life * 6 + f.phase));
      ctx.fillRect(-f.w / 2, (-f.h * squash) / 2, f.w, f.h * squash + 1);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(-f.w / 2, (-f.h * squash) / 2, f.w * 0.4, f.h * squash + 1);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }
}

export const ConfettiPopScene = (p: AnimationProps) => (
  <SceneCanvas
    id="confetti-pop"
    background="linear-gradient(160deg,#1b1035 0%,#2b1550 50%,#40205e 100%)"
    playing={p.playing}
    replayKey={p.replayKey}
    init={initConfetti}
    update={updateConfetti}
    draw={drawConfetti}
    settleSeconds={3}
    overlay={<GreetingOverlay recipientName={p.recipientName} senderName={p.senderName} title={p.title} message={p.message} />}
  />
);

/* ---------------------------------- neon sign --------------------------------- */

interface NeonState { t: number; stars: ReturnType<typeof makeStars>; burst: number }

const initNeon = (env: LoopEnv): NeonState => ({ t: 0, stars: makeStars(env, 70), burst: 0 });

function updateNeon(s: NeonState, dt: number) {
  s.t += dt;
  s.burst = Math.max(0, s.burst - dt);
}

function drawNeon(ctx: CanvasRenderingContext2D, s: NeonState, env: LoopEnv) {
  const { width: w, height: h } = env;
  ctx.clearRect(0, 0, w, h);
  drawStars(ctx, s.stars, s.t);

  const cx = w / 2;
  const cy = h * 0.44;
  const size = Math.min(w, h) * 0.32;
  const flicker = 0.78 + 0.22 * Math.sin(s.t * 7.3) * Math.sin(s.t * 2.1 + 1.4);
  const pulse = 0.72 + 0.28 * Math.sin(s.t * 2.2);

  const neon = (color: string, draw: () => void, width: number) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = color;
    ctx.shadowBlur = 26 * pulse;
    ctx.lineWidth = width;
    draw();
    ctx.shadowBlur = 8;
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = Math.max(1, width * 0.35);
    draw();
    ctx.restore();
  };

  neon('#ff4d8d', () => heartPath(ctx, cx, cy, size * 1.5), 9);
  neon('#4de3ff', () => {
    ctx.beginPath();
    ctx.arc(cx, cy + size * 0.05, size * 1.22, Math.PI * 1.12, Math.PI * 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy + size * 0.05, size * 1.22, Math.PI * 1.5, Math.PI * 1.88);
    ctx.stroke();
  }, 6);

  // twinkling stars around the sign
  for (let i = 0; i < 9; i++) {
    const a = s.t * 0.6 + (i * TAU) / 9;
    const r = size * (1.72 + 0.12 * Math.sin(s.t * 1.7 + i));
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r * 0.72;
    const tw = 0.5 + 0.5 * Math.sin(s.t * 4 + i * 1.7);
    glow(ctx, x, y, 12 + tw * 8, 'rgba(255,214,140,0.8)', 0.5 + tw * 0.5);
    ctx.fillStyle = `rgba(255,246,220,${0.5 + tw * 0.5})`;
    ctx.beginPath();
    ctx.arc(x, y, 2 + tw * 1.6, 0, TAU);
    ctx.fill();
  }

  glow(ctx, cx, cy, size * 2.1, `rgba(255,90,150,${0.18 * pulse * flicker})`, 0.9);
  ctx.globalAlpha = 1;
}

export const NeonSignScene = (p: AnimationProps) => (
  <SceneCanvas
    id="neon-sign"
    background="radial-gradient(ellipse at 50% 40%,#1a0a2a 0%,#0b0618 60%,#05030c 100%)"
    playing={p.playing}
    replayKey={p.replayKey}
    init={initNeon}
    update={updateNeon}
    draw={drawNeon}
    settleSeconds={5}
    overlay={<GreetingOverlay recipientName={p.recipientName} senderName={p.senderName} title={p.title} message={p.message} />}
  />
);

/* ---------------------------------- gift box ---------------------------------- */

interface GiftFlake { x: number; y: number; vx: number; vy: number; hue: number; rot: number; vr: number; life: number }
interface GiftState { t: number; open: boolean; openAt: number; flakes: GiftFlake[] }

const initGift = (_env: LoopEnv): GiftState => ({ t: 0, open: false, openAt: 1.4, flakes: [] });

function popGift(s: GiftState, env: LoopEnv) {
  s.open = true;
  s.openAt = s.t;
  const cx = env.width / 2;
  const cy = env.height * 0.52;
  for (let i = 0; i < Math.round(60 * env.quality); i++) {
    const a = rand(-Math.PI * 0.92, -Math.PI * 0.08);
    const v = rand(180, 460);
    s.flakes.push({ x: cx + rand(-20, 20), y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, hue: pick([350, 20, 45, 160, 200, 275]), rot: Math.random() * TAU, vr: rand(-10, 10), life: rand(1.6, 3) });
  }
}

function updateGift(s: GiftState, dt: number, env: LoopEnv) {
  s.t += dt;
  const auto = s.open ? s.openAt + 5.2 : 1.4;
  if (!s.open && s.t > auto) popGift(s, env);
  if (s.open && s.t > s.openAt + 5.2) { s.open = false; s.t = 0.01; }
  for (let i = s.flakes.length - 1; i >= 0; i--) {
    const f = s.flakes[i];
    f.life -= dt;
    f.vy += 420 * dt;
    f.vx *= Math.pow(0.5, dt);
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    f.rot += f.vr * dt;
    if (f.life <= 0 || f.y > env.height + 30) s.flakes.splice(i, 1);
  }
}

function drawGift(ctx: CanvasRenderingContext2D, s: GiftState, env: LoopEnv) {
  const { width: w, height: h } = env;
  ctx.clearRect(0, 0, w, h);
  const cx = w / 2;
  const size = Math.min(w * 0.34, h * 0.34, 210);
  const baseY = h * 0.66;
  const boxTop = baseY - size * 0.85;

  const openK = s.open ? clamp((s.t - s.openAt) / 0.5, 0, 1) : 0;
  const lidY = boxTop - size * 0.16 - openK * size * 0.85;
  const lidRot = openK * 0.55;

  if (openK > 0.05) {
    const beam = ctx.createLinearGradient(cx, boxTop, cx, boxTop - size * 2.2);
    beam.addColorStop(0, `rgba(255,235,180,${0.55 * openK})`);
    beam.addColorStop(1, 'rgba(255,235,180,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(cx - size * 0.38, boxTop);
    ctx.lineTo(cx + size * 0.38, boxTop);
    ctx.lineTo(cx + size * 0.95, boxTop - size * 2.1);
    ctx.lineTo(cx - size * 0.95, boxTop - size * 2.1);
    ctx.closePath();
    ctx.fill();
  }

  // box body
  const body = ctx.createLinearGradient(cx - size / 2, boxTop, cx + size / 2, baseY);
  body.addColorStop(0, '#c8324b');
  body.addColorStop(0.5, '#e2485f');
  body.addColorStop(1, '#a52338');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.roundRect(cx - size / 2, boxTop, size, baseY - boxTop, 8);
  ctx.fill();

  // vertical ribbon
  ctx.fillStyle = '#f7d774';
  ctx.fillRect(cx - size * 0.075, boxTop, size * 0.15, baseY - boxTop);

  // lid
  ctx.save();
  ctx.translate(cx, lidY);
  ctx.rotate(-lidRot);
  ctx.fillStyle = '#d93a52';
  ctx.beginPath();
  ctx.roundRect(-size * 0.56, -size * 0.14, size * 1.12, size * 0.22, 7);
  ctx.fill();
  ctx.fillStyle = '#f7d774';
  ctx.fillRect(-size * 0.075, -size * 0.14, size * 0.15, size * 0.22);
  // bow
  ctx.strokeStyle = '#ffe89a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(-size * 0.1, -size * 0.24, size * 0.1, size * 0.07, -0.5, 0, TAU);
  ctx.ellipse(size * 0.1, -size * 0.24, size * 0.1, size * 0.07, 0.5, 0, TAU);
  ctx.stroke();
  ctx.restore();

  if (!s.open) {
    const bob = Math.sin(s.t * 2.6) * 2;
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '500 12px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Tap to open', cx, baseY + 22 + bob);
  }

  for (const f of s.flakes) {
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.rot);
    ctx.fillStyle = hsl(f.hue, 92, 64, clamp(f.life, 0, 1));
    ctx.fillRect(-3, -6, 6, 12);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

export const GiftBoxScene = (p: AnimationProps) => (
  <SceneCanvas
    id="gift-box"
    background="radial-gradient(ellipse at 50% 65%,#3a1030 0%,#1d0a1c 55%,#0b0410 100%)"
    playing={p.playing}
    replayKey={p.replayKey}
    init={initGift}
    update={updateGift}
    draw={drawGift}
    settleSeconds={2.2}
    onPointer={(s, env) => popGift(s, env)}
    overlay={<GreetingOverlay recipientName={p.recipientName} senderName={p.senderName} title={p.title} message={p.message} placement="bottom" />}
  />
);

/* -------------------------------- midnight clock ------------------------------- */

interface Spark { x: number; y: number; vx: number; vy: number; life: number; hue: number }
interface ClockState { t: number; cycle: number; sparks: Spark[] }

const initClock = (_env: LoopEnv): ClockState => ({ t: 0, cycle: 0, sparks: [] });

function updateClock(s: ClockState, dt: number, env: LoopEnv) {
  s.t += dt;
  if (s.t > 7.5) { s.t = 0; s.cycle++; }
  for (let i = s.sparks.length - 1; i >= 0; i--) {
    const p = s.sparks[i];
    p.life -= dt;
    p.vy += 180 * dt;
    p.vx *= Math.pow(0.45, dt);
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.life <= 0) s.sparks.splice(i, 1);
  }
  if (s.t > 4.6 && s.t < 5.4 && Math.random() < dt * 160) {
    const a = Math.random() * TAU;
    const v = rand(80, 340);
    s.sparks.push({ x: env.width / 2, y: env.height * 0.42, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.8, 2), hue: pick([45, 190, 280, 340]) });
  }
}

function drawClock(ctx: CanvasRenderingContext2D, s: ClockState, env: LoopEnv) {
  const { width: w, height: h } = env;
  ctx.clearRect(0, 0, w, h);
  const cx = w / 2;
  const cy = h * 0.42;
  const R = Math.min(w, h) * 0.24;

  // progress 0 -> 1 over the first 4.6s
  const k = clamp(s.t / 4.6, 0, 1);
  const eased = 1 - Math.pow(1 - k, 3);
  const strike = s.t > 4.6;

  glow(ctx, cx, cy, R * 2.1, strike ? 'rgba(255,205,110,0.34)' : 'rgba(120,150,255,0.22)', 1);

  ctx.fillStyle = 'rgba(12,14,34,0.78)';
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = strike ? 'rgba(255,214,130,0.95)' : 'rgba(200,215,255,0.6)';
  ctx.lineWidth = 3;
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU - Math.PI / 2;
    const r1 = R * 0.86;
    const r2 = R * (i % 3 === 0 ? 0.72 : 0.79);
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(255,235,190,0.9)' : 'rgba(220,230,255,0.45)';
    ctx.lineWidth = i % 3 === 0 ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
    ctx.stroke();
  }

  // minute hand: 2 fast turns, then settles at 12
  const mA = -Math.PI / 2 + eased * TAU * 2;
  ctx.strokeStyle = 'rgba(230,240,255,0.9)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(mA) * R * 0.76, cy + Math.sin(mA) * R * 0.76);
  ctx.stroke();

  const hA = -Math.PI / 2 + eased * TAU * 0.17;
  ctx.strokeStyle = 'rgba(255,220,150,0.95)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(hA) * R * 0.5, cy + Math.sin(hA) * R * 0.5);
  ctx.stroke();

  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, TAU);
  ctx.fill();

  if (strike) {
    const pulse = 0.6 + 0.4 * Math.sin(s.t * 8);
    for (let i = 0; i < 3; i++) {
      const rr = R * (1 + ((s.t * 0.9 + i * 0.33) % 1) * 1.6);
      ctx.strokeStyle = `rgba(255,220,150,${0.35 * (1 - ((s.t * 0.9 + i * 0.33) % 1))})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, rr, 0, TAU);
      ctx.stroke();
    }
    glow(ctx, cx, cy, R * 0.9, `rgba(255,235,170,${0.35 * pulse})`, 1);
  }

  for (const p of s.sparks) {
    ctx.fillStyle = hsl(p.hue, 95, 70, clamp(p.life / 1.6, 0, 1));
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2, 0, TAU);
    ctx.fill();
  }
}

export const MidnightClockScene = (p: AnimationProps) => (
  <SceneCanvas
    id="clock-midnight"
    background="radial-gradient(ellipse at 50% 35%,#191b3d 0%,#0b0c20 55%,#04030b 100%)"
    playing={p.playing}
    replayKey={p.replayKey}
    init={initClock}
    update={updateClock}
    draw={drawClock}
    settleSeconds={5}
    overlay={<GreetingOverlay recipientName={p.recipientName} senderName={p.senderName} title={p.title} message={p.message} />}
  />
);
