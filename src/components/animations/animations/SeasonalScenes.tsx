import { GreetingOverlay } from '../GreetingOverlay';
import type { AnimationProps } from '../animationTypes';
import type { LoopEnv } from '../useCanvasLoop';
import { SceneCanvas, TAU, clamp, drawStars, glow, hsl, makeStars, rand } from './kit';

/* --------------------------------- snow globe --------------------------------- */

interface Snowflake { x: number; y: number; vx: number; vy: number; r: number; a: number }
interface GlobeState { t: number; flakes: Snowflake[]; stars: ReturnType<typeof makeStars>; shake: number }

const initGlobe = (env: LoopEnv): GlobeState => ({
  t: 0,
  shake: 0,
  stars: makeStars(env, 40),
  flakes: Array.from({ length: Math.round(90 * env.quality) }, () => ({
    x: rand(-1, 1),
    y: rand(-1, 1),
    vx: rand(-0.08, 0.08),
    vy: rand(0.05, 0.16),
    r: rand(0.6, 2.2),
    a: rand(0.4, 1),
  })),
});

function updateGlobe(s: GlobeState, dt: number) {
  s.t += dt;
  // a gentle "shake" every 8s swirls the snow
  s.shake = Math.max(0, s.shake - dt);
  if (s.t % 8 < dt) s.shake = 1.4;
  const swirl = s.shake > 0 ? 0.9 : 0.12;
  for (const f of s.flakes) {
    f.vy += dt * 0.02 * (1 - f.y);
    f.vx += Math.sin(s.t * 3 + f.y * 4) * dt * swirl;
    f.vy = clamp(f.vy, 0.03, 0.4);
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    if (f.y > 1.05) { f.y = -1.05; f.x = rand(-0.9, 0.9); }
    if (f.x > 1.05) f.x = -1.05;
    if (f.x < -1.05) f.x = 1.05;
  }
}

function drawGlobe(ctx: CanvasRenderingContext2D, s: GlobeState, env: LoopEnv) {
  const { width: w, height: h } = env;
  ctx.clearRect(0, 0, w, h);
  drawStars(ctx, s.stars, s.t);

  const cx = w / 2;
  const cy = h * 0.44;
  const R = Math.min(w * 0.42, h * 0.36, 230);
  const tilt = Math.sin(s.t * 0.8) * 0.06;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt);

  // globe interior
  const inside = ctx.createRadialGradient(-R * 0.3, -R * 0.35, R * 0.1, 0, 0, R);
  inside.addColorStop(0, 'rgba(190,225,255,0.32)');
  inside.addColorStop(0.65, 'rgba(90,130,200,0.22)');
  inside.addColorStop(1, 'rgba(20,30,70,0.55)');
  ctx.fillStyle = inside;
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, TAU);
  ctx.fill();

  // snowy hill + trees inside the sphere
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.99, 0, TAU);
  ctx.clip();

  ctx.fillStyle = 'rgba(240,248,255,0.85)';
  ctx.beginPath();
  ctx.ellipse(0, R * 0.72, R * 1.1, R * 0.42, 0, 0, TAU);
  ctx.fill();

  const tree = (x: number, base: number, size: number, a: number) => {
    ctx.fillStyle = `rgba(16,42,44,${a})`;
    for (let i = 0; i < 3; i++) {
      const k = 1 - i * 0.26;
      ctx.beginPath();
      ctx.moveTo(x, base - size * (0.9 + i * 0.55));
      ctx.lineTo(x - size * 0.5 * k, base - size * (0.35 + i * 0.5));
      ctx.lineTo(x + size * 0.5 * k, base - size * (0.35 + i * 0.5));
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath();
    ctx.arc(x, base - size * 2.02, 1.6, 0, TAU);
    ctx.fill();
  };
  tree(-R * 0.42, R * 0.55, R * 0.3, 0.9);
  tree(R * 0.36, R * 0.6, R * 0.24, 0.85);
  tree(-R * 0.02, R * 0.5, R * 0.18, 0.7);

  // tiny cabin
  ctx.fillStyle = 'rgba(90,44,30,0.9)';
  ctx.fillRect(R * 0.05, R * 0.08, R * 0.2, R * 0.16);
  ctx.fillStyle = 'rgba(255,226,150,0.95)';
  ctx.fillRect(R * 0.09, R * 0.13, R * 0.05, R * 0.05);
  ctx.fillRect(R * 0.17, R * 0.13, R * 0.05, R * 0.05);
  glow(ctx, R * 0.16, R * 0.16, R * 0.2, 'rgba(255,210,130,0.35)', 1);

  for (const f of s.flakes) {
    ctx.fillStyle = `rgba(255,255,255,${f.a * 0.9})`;
    ctx.beginPath();
    ctx.arc(f.x * R * 0.92, f.y * R * 0.92, f.r, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  // glass rim + highlight
  ctx.strokeStyle = 'rgba(210,235,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.93, Math.PI * 1.08, Math.PI * 1.42);
  ctx.stroke();
  ctx.restore();

  // base
  ctx.fillStyle = 'rgba(70,42,34,0.95)';
  ctx.beginPath();
  ctx.roundRect(cx - R * 0.55, cy + R * 0.92, R * 1.1, R * 0.22, 10);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,220,170,0.18)';
  ctx.beginPath();
  ctx.roundRect(cx - R * 0.55, cy + R * 0.92, R * 1.1, R * 0.06, 6);
  ctx.fill();
}

export const SnowGlobeScene = (p: AnimationProps) => (
  <SceneCanvas
    id="snow-globe"
    background="radial-gradient(ellipse at 50% 30%,#152a4d 0%,#0a1730 55%,#040913 100%)"
    playing={p.playing}
    replayKey={p.replayKey}
    init={initGlobe}
    update={updateGlobe}
    draw={drawGlobe}
    settleSeconds={4}
    overlay={<GreetingOverlay recipientName={p.recipientName} senderName={p.senderName} title={p.title} message={p.message} />}
  />
);

/* ------------------------------- lantern release ------------------------------ */

interface Lantern { x: number; y: number; size: number; vy: number; sway: number; phase: number; hue: number; alpha: number }
interface LanternState { list: Lantern[]; stars: ReturnType<typeof makeStars>; t: number }

function makeLantern(env: LoopEnv, fromBottom: boolean): Lantern {
  const size = rand(14, 30) * clamp(env.width / 900, 0.8, 1.2);
  return {
    x: rand(0, env.width),
    y: fromBottom ? env.height + rand(20, 160) : rand(0, env.height),
    size,
    vy: rand(14, 34) * (1.2 - size / 40),
    sway: rand(6, 20),
    phase: Math.random() * TAU,
    hue: rand(28, 44),
    alpha: rand(0.7, 1),
  };
}

const initLanterns = (env: LoopEnv): LanternState => ({
  stars: makeStars(env, 100),
  t: 0,
  list: Array.from({ length: Math.round(22 * env.quality) }, () => makeLantern(env, false)),
});

function updateLanterns(s: LanternState, dt: number, env: LoopEnv) {
  s.t += dt;
  for (let i = 0; i < s.list.length; i++) {
    const l = s.list[i];
    l.y -= l.vy * dt;
    l.x += Math.sin(s.t * 0.6 + l.phase) * l.sway * dt;
    if (l.y < -80) s.list[i] = makeLantern(env, true);
  }
}

function drawLanterns(ctx: CanvasRenderingContext2D, s: LanternState, env: LoopEnv) {
  const { width: w, height: h } = env;
  ctx.clearRect(0, 0, w, h);
  drawStars(ctx, s.stars, s.t);

  const horizon = ctx.createLinearGradient(0, h * 0.55, 0, h);
  horizon.addColorStop(0, 'rgba(30,16,40,0)');
  horizon.addColorStop(1, 'rgba(18,8,24,0.85)');
  ctx.fillStyle = horizon;
  ctx.fillRect(0, h * 0.55, w, h * 0.45);
  ctx.fillStyle = 'rgba(12,6,18,0.9)';
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 40) {
    const bh = h * (0.06 + 0.04 * Math.abs(Math.sin(x * 0.011)) + 0.02 * Math.abs(Math.cos(x * 0.03)));
    ctx.lineTo(x, h - bh);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  ctx.globalCompositeOperation = 'lighter';
  for (const l of s.list) {
    const flicker = 0.82 + 0.18 * Math.sin(s.t * 5 + l.phase);
    glow(ctx, l.x, l.y, l.size * 3.4, `rgba(255,175,80,${0.2 * l.alpha * flicker})`, 1);
    glow(ctx, l.x, l.y, l.size * 1.5, `rgba(255,205,120,${0.32 * flicker})`, 1);

    ctx.save();
    ctx.translate(l.x, l.y);
    const g = ctx.createLinearGradient(0, -l.size, 0, l.size);
    g.addColorStop(0, hsl(l.hue, 95, 72, 0.95));
    g.addColorStop(1, hsl(l.hue - 10, 90, 52, 0.95));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-l.size * 0.62, -l.size * 0.7);
    ctx.quadraticCurveTo(-l.size, 0, -l.size * 0.55, l.size * 0.8);
    ctx.lineTo(l.size * 0.55, l.size * 0.8);
    ctx.quadraticCurveTo(l.size, 0, l.size * 0.62, -l.size * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(120,40,10,0.55)';
    ctx.beginPath();
    ctx.ellipse(0, -l.size * 0.72, l.size * 0.62, l.size * 0.16, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = `rgba(255,240,190,${0.8 * flicker})`;
    ctx.beginPath();
    ctx.ellipse(0, l.size * 0.55, l.size * 0.22, l.size * 0.12, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
}

export const LanternReleaseScene = (p: AnimationProps) => (
  <SceneCanvas
    id="lantern-release"
    background="linear-gradient(180deg,#0b0b28 0%,#2a1038 45%,#4a1d2c 80%,#1b0b14 100%)"
    playing={p.playing}
    replayKey={p.replayKey}
    init={initLanterns}
    update={updateLanterns}
    draw={drawLanterns}
    settleSeconds={6}
    overlay={<GreetingOverlay recipientName={p.recipientName} senderName={p.senderName} title={p.title} message={p.message} />}
  />
);

/* --------------------------------- diwali lamps -------------------------------- */

interface Lamp { x: number; phase: number; scale: number }
interface DiyaState { t: number; lamps: Lamp[]; sparks: { x: number; y: number; vx: number; vy: number; life: number; hue: number }[]; next: number }

function initDiya(env: LoopEnv): DiyaState {
  const count = env.width < 480 ? 5 : 8;
  return {
    t: 0,
    next: 1,
    sparks: [],
    lamps: Array.from({ length: count }, (_, i) => ({
      x: env.width * (0.08 + (i / (count - 1)) * 0.84),
      phase: Math.random() * TAU,
      scale: rand(0.8, 1.15),
    })),
  };
}

function updateDiya(s: DiyaState, dt: number, env: LoopEnv) {
  s.t += dt;
  s.next -= dt;
  if (s.next <= 0) {
    s.next = rand(1.1, 2.2);
    const l = s.lamps[Math.floor(Math.random() * s.lamps.length)];
    const y = env.height * 0.78;
    for (let i = 0; i < Math.round(30 * env.quality); i++) {
      const a = rand(0, TAU);
      const v = rand(60, 220);
      s.sparks.push({ x: l.x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: rand(0.5, 1.3), hue: rand(35, 55) });
    }
  }
  for (let i = s.sparks.length - 1; i >= 0; i--) {
    const p = s.sparks[i];
    p.life -= dt;
    p.vy += 240 * dt;
    p.vx *= Math.pow(0.4, dt);
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.life <= 0) s.sparks.splice(i, 1);
  }
}

function drawDiya(ctx: CanvasRenderingContext2D, s: DiyaState, env: LoopEnv) {
  const { width: w, height: h } = env;
  ctx.clearRect(0, 0, w, h);

  // rangoli rings on the floor
  const cx = w / 2;
  const fy = h * 0.72;
  ctx.save();
  ctx.translate(cx, fy);
  ctx.scale(1, 0.32);
  for (let ring = 0; ring < 5; ring++) {
    const r = Math.min(w * 0.4, 260) * (0.25 + ring * 0.19) + Math.sin(s.t * 0.8 + ring) * 4;
    ctx.strokeStyle = hsl((ring * 42 + s.t * 18) % 360, 90, 62, 0.5);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.stroke();
    for (let i = 0; i < 14 + ring * 6; i++) {
      const a = (i / (14 + ring * 6)) * TAU + s.t * 0.12 * (ring % 2 ? 1 : -1);
      ctx.fillStyle = hsl((ring * 42 + i * 9) % 360, 95, 70, 0.55);
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 2.4, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();

  for (const l of s.lamps) {
    const y = h * 0.78;
    const sc = l.scale * clamp(w / 900, 0.75, 1.15);
    const flick = 0.75 + 0.25 * Math.sin(s.t * 9 + l.phase);

    // bowl
    const g = ctx.createLinearGradient(l.x - 40 * sc, y, l.x + 40 * sc, y + 20 * sc);
    g.addColorStop(0, '#8d3a1c');
    g.addColorStop(1, '#d4712c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(l.x, y, 30 * sc, 11 * sc, 0, 0, Math.PI);
    ctx.fill();

    glow(ctx, l.x, y - 14 * sc, 44 * sc * flick, 'rgba(255,160,60,0.30)', 1);
    // flame
    ctx.fillStyle = `rgba(255,225,150,${0.9 * flick})`;
    ctx.beginPath();
    ctx.moveTo(l.x, y - 6 * sc);
    ctx.quadraticCurveTo(l.x + 8 * sc, y - 18 * sc, l.x, y - 30 * sc * flick);
    ctx.quadraticCurveTo(l.x - 8 * sc, y - 18 * sc, l.x, y - 6 * sc);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(l.x, y - 12 * sc, 1.8 * sc, 0, TAU);
    ctx.fill();
  }

  ctx.globalCompositeOperation = 'lighter';
  for (const p of s.sparks) {
    ctx.fillStyle = hsl(p.hue, 95, 70, clamp(p.life / 1.2, 0, 1));
    ctx.fillRect(p.x, p.y, 2, 2);
  }
  ctx.globalCompositeOperation = 'source-over';
}

export const DiwaliLampsScene = (p: AnimationProps) => (
  <SceneCanvas
    id="diwali-lamps"
    background="radial-gradient(ellipse at 50% 80%,#3a1408 0%,#1d0a14 55%,#0a0410 100%)"
    playing={p.playing}
    replayKey={p.replayKey}
    init={initDiya}
    update={updateDiya}
    draw={drawDiya}
    settleSeconds={4}
    overlay={<GreetingOverlay recipientName={p.recipientName} senderName={p.senderName} title={p.title} message={p.message} />}
  />
);

/* -------------------------------- pumpkin glow -------------------------------- */

interface Bat { x: number; y: number; vx: number; vy: number; phase: number; size: number }
interface PumpkinState { t: number; bats: Bat[]; stars: ReturnType<typeof makeStars>; flashes: { x: number; y: number; life: number }[] }

const initPumpkin = (env: LoopEnv): PumpkinState => ({
  t: 0,
  stars: makeStars(env, 60),
  flashes: [],
  bats: Array.from({ length: Math.round(7 * env.quality) }, () => ({
    x: rand(0, env.width),
    y: rand(env.height * 0.1, env.height * 0.6),
    vx: rand(24, 60) * (Math.random() < 0.5 ? -1 : 1),
    vy: rand(-12, 12),
    phase: Math.random() * TAU,
    size: rand(10, 20),
  })),
});

function updatePumpkin(s: PumpkinState, dt: number, env: LoopEnv) {
  s.t += dt;
  for (const b of s.bats) {
    b.x += b.vx * dt;
    b.y += Math.sin(s.t * 2 + b.phase) * 26 * dt + b.vy * dt * 0.4;
    if (b.x < -60) b.x = env.width + 60;
    if (b.x > env.width + 60) b.x = -60;
  }
  if (Math.random() < dt * 0.8) {
    s.flashes.push({ x: rand(0, env.width), y: rand(env.height * 0.1, env.height * 0.5), life: 0.5 });
  }
  for (let i = s.flashes.length - 1; i >= 0; i--) {
    s.flashes[i].life -= dt;
    if (s.flashes[i].life <= 0) s.flashes.splice(i, 1);
  }
}

function drawPumpkin(ctx: CanvasRenderingContext2D, s: PumpkinState, env: LoopEnv) {
  const { width: w, height: h } = env;
  ctx.clearRect(0, 0, w, h);
  drawStars(ctx, s.stars, s.t);

  // moon
  const mx = w * 0.78;
  const my = h * 0.18;
  glow(ctx, mx, my, 120, 'rgba(240,230,200,0.22)', 1);
  ctx.fillStyle = 'rgba(245,238,214,0.92)';
  ctx.beginPath();
  ctx.arc(mx, my, 34, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(200,190,170,0.45)';
  ctx.beginPath();
  ctx.arc(mx - 10, my - 6, 6, 0, TAU);
  ctx.arc(mx + 11, my + 9, 4, 0, TAU);
  ctx.fill();

  // fog
  for (let i = 0; i < 3; i++) {
    const y = h * (0.72 + i * 0.07);
    ctx.fillStyle = `rgba(120,100,160,${0.06 + i * 0.02})`;
    ctx.beginPath();
    ctx.ellipse(w * (0.3 + i * 0.2) + Math.sin(s.t * 0.3 + i) * 60, y, w * 0.5, h * 0.06, 0, 0, TAU);
    ctx.fill();
  }

  const cx = w / 2;
  const cy = h * 0.66;
  const R = Math.min(w * 0.22, h * 0.2, 150);
  const flick = 0.7 + 0.3 * Math.sin(s.t * 3.1);

  glow(ctx, cx, cy - R * 0.2, R * 2.1, `rgba(255,140,40,${0.16 * flick})`, 1);

  // pumpkin body
  const body = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.4, R * 0.2, cx, cy, R);
  body.addColorStop(0, '#ffa03c');
  body.addColorStop(0.55, '#e8701c');
  body.addColorStop(1, '#a8450f');
  ctx.fillStyle = body;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.ellipse(cx + i * R * 0.36, cy, R * (0.5 - Math.abs(i) * 0.04), R * 0.86, 0, 0, TAU);
    ctx.fill();
  }
  // stalk
  ctx.fillStyle = '#3d6b28';
  ctx.beginPath();
  ctx.roundRect(cx - R * 0.09, cy - R * 1.12, R * 0.18, R * 0.3, 4);
  ctx.fill();

  // carved glowing face
  ctx.save();
  ctx.shadowColor = 'rgba(255,210,90,1)';
  ctx.shadowBlur = 28 * flick;
  ctx.fillStyle = `rgba(255,228,120,${0.9 * flick})`;
  const tri = (x: number, y: number, sz: number, rot: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(0, -sz * 0.5);
    ctx.lineTo(sz * 0.5, sz * 0.45);
    ctx.lineTo(-sz * 0.5, sz * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  tri(cx - R * 0.34, cy - R * 0.16, R * 0.26, 0);
  tri(cx + R * 0.34, cy - R * 0.16, R * 0.26, 0);
  // grin
  ctx.beginPath();
  ctx.moveTo(cx - R * 0.42, cy + R * 0.18);
  for (let i = 0; i < 5; i++) {
    const x = cx - R * 0.42 + (i * (R * 0.84)) / 5;
    ctx.lineTo(x + R * 0.08, cy + R * 0.02);
    ctx.lineTo(x + R * 0.16, cy + R * 0.18);
  }
  ctx.lineTo(cx + R * 0.42, cy + R * 0.3);
  ctx.quadraticCurveTo(cx, cy + R * 0.5, cx - R * 0.42, cy + R * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // bats
  ctx.fillStyle = 'rgba(20,12,30,0.9)';
  for (const b of s.bats) {
    const flap = Math.sin(s.t * 9 + b.phase);
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-b.size * 0.6, -b.size * 0.5 * flap, -b.size, -b.size * 0.1);
    ctx.quadraticCurveTo(-b.size * 0.55, b.size * 0.15, 0, b.size * 0.35);
    ctx.quadraticCurveTo(b.size * 0.55, b.size * 0.15, b.size, -b.size * 0.1);
    ctx.quadraticCurveTo(b.size * 0.6, -b.size * 0.5 * flap, 0, 0);
    ctx.fill();
    ctx.restore();
  }

  for (const f of s.flashes) {
    glow(ctx, f.x, f.y, 90 * (1 - f.life), 'rgba(180,160,255,0.5)', f.life);
  }
}

export const PumpkinGlowScene = (p: AnimationProps) => (
  <SceneCanvas
    id="pumpkin-glow"
    background="radial-gradient(ellipse at 50% 25%,#2b1440 0%,#150a24 55%,#07030d 100%)"
    playing={p.playing}
    replayKey={p.replayKey}
    init={initPumpkin}
    update={updatePumpkin}
    draw={drawPumpkin}
    settleSeconds={5}
    overlay={<GreetingOverlay recipientName={p.recipientName} senderName={p.senderName} title={p.title} message={p.message} />}
  />
);
