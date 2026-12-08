import { GreetingOverlay } from '../GreetingOverlay';
import type { AnimationProps } from '../animationTypes';
import type { LoopEnv } from '../useCanvasLoop';
import { SceneCanvas, TAU, clamp, drawStars, glow, hsl, makeStars, pick, rand } from './kit';

/* --------------------------------- ocean waves -------------------------------- */

interface Wave { y: number; amp: number; len: number; speed: number; alpha: number; color: string }
interface OceanState { t: number; waves: Wave[]; glints: { x: number; y: number; p: number; r: number }[] }

const initOcean = (env: LoopEnv): OceanState => ({
  t: 0,
  waves: [
    { y: 0.58, amp: 10, len: 0.9, speed: 0.6, alpha: 0.9, color: 'rgba(255,150,110,0.55)' },
    { y: 0.66, amp: 14, len: 1.3, speed: 0.5, alpha: 0.9, color: 'rgba(214,96,120,0.6)' },
    { y: 0.75, amp: 18, len: 1.7, speed: 0.42, alpha: 0.95, color: 'rgba(120,60,128,0.7)' },
    { y: 0.85, amp: 22, len: 2.2, speed: 0.34, alpha: 1, color: 'rgba(54,30,78,0.85)' },
  ],
  glints: Array.from({ length: Math.round(46 * env.quality) }, () => ({ x: Math.random(), y: rand(0.6, 0.95), p: Math.random() * TAU, r: rand(1, 2.6) })),
});

function updateOcean(s: OceanState, dt: number) {
  s.t += dt;
}

function drawOcean(ctx: CanvasRenderingContext2D, s: OceanState, env: LoopEnv) {
  const { width: w, height: h } = env;
  ctx.clearRect(0, 0, w, h);

  // sun
  const sunX = w * 0.5;
  const sunY = h * 0.5;
  glow(ctx, sunX, sunY, Math.min(w, h) * 0.42, 'rgba(255,180,110,0.45)', 1);
  ctx.fillStyle = 'rgba(255,226,170,0.95)';
  ctx.beginPath();
  ctx.arc(sunX, sunY, Math.min(w, h) * 0.075, 0, TAU);
  ctx.fill();

  // sun reflection on the water
  for (let i = 0; i < 26; i++) {
    const y = sunY + (i / 26) * (h - sunY);
    const k = 1 - i / 26;
    const spread = 8 + i * 3.6;
    ctx.fillStyle = `rgba(255,214,150,${0.16 * k * (0.6 + 0.4 * Math.sin(s.t * 2 + i))})`;
    ctx.beginPath();
    ctx.ellipse(sunX + Math.sin(s.t * 1.4 + i * 0.7) * 8, y, spread, 2.2, 0, 0, TAU);
    ctx.fill();
  }

  for (const wave of s.waves) {
    const baseY = h * wave.y;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 6) {
      const y = baseY + Math.sin((x / w) * TAU * wave.len + s.t * wave.speed * 2) * wave.amp * (0.7 + 0.3 * Math.sin(s.t * 0.5 + wave.len));
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, baseY - wave.amp, 0, h);
    g.addColorStop(0, wave.color.replace(/[\d.]+\)$/, `${wave.alpha})`));
    g.addColorStop(1, `rgba(18,10,32,${wave.alpha})`);
    ctx.fillStyle = g;
    ctx.fill();

    ctx.strokeStyle = `rgba(255,220,190,${0.18 * wave.alpha})`;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  for (const g of s.glints) {
    const a = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(s.t * 2.4 + g.p));
    ctx.fillStyle = `rgba(255,236,200,${a})`;
    ctx.beginPath();
    ctx.arc(g.x * w, g.y * h, g.r, 0, TAU);
    ctx.fill();
  }
}

export const OceanWavesScene = (p: AnimationProps) => (
  <SceneCanvas
    id="ocean-waves"
    background="linear-gradient(180deg,#2a1a4a 0%,#7a3a5c 38%,#c86a62 55%,#e89a72 62%,#1a0d24 100%)"
    playing={p.playing}
    replayKey={p.replayKey}
    init={initOcean}
    update={updateOcean}
    draw={drawOcean}
    settleSeconds={4}
    overlay={<GreetingOverlay recipientName={p.recipientName} senderName={p.senderName} title={p.title} message={p.message} />}
  />
);

/* ---------------------------------- aurora sky -------------------------------- */

interface AuroraState { t: number; stars: ReturnType<typeof makeStars> }
const initAurora = (env: LoopEnv): AuroraState => ({ t: 0, stars: makeStars(env, 130) });

function updateAurora(s: AuroraState, dt: number) {
  s.t += dt;
}

function drawAurora(ctx: CanvasRenderingContext2D, s: AuroraState, env: LoopEnv) {
  const { width: w, height: h } = env;
  ctx.clearRect(0, 0, w, h);
  drawStars(ctx, s.stars, s.t);

  // moon
  glow(ctx, w * 0.16, h * 0.16, 95, 'rgba(190,210,255,0.22)', 1);
  ctx.fillStyle = 'rgba(240,246,255,0.9)';
  ctx.beginPath();
  ctx.arc(w * 0.16, h * 0.16, 22, 0, TAU);
  ctx.fill();

  // mountain ridge
  ctx.fillStyle = 'rgba(10,16,30,0.95)';
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 12) {
    const y = h * 0.82 - Math.abs(Math.sin(x * 0.0042 + 1.2)) * h * 0.16 - Math.abs(Math.sin(x * 0.011)) * h * 0.05;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  ctx.globalCompositeOperation = 'lighter';
  const curtains = [
    { x: 0.32, hue: 155, amp: 40, width: 0.22, speed: 0.32 },
    { x: 0.52, hue: 178, amp: 54, width: 0.26, speed: 0.24 },
    { x: 0.72, hue: 268, amp: 34, width: 0.2, speed: 0.4 },
  ];
  for (const c of curtains) {
    const cx = w * c.x;
    const top = h * 0.04;
    const span = h * 0.62;
    for (let i = 0; i < 11; i++) {
      const u = i / 10;
      const x = cx + (u - 0.5) * w * c.width * 1.7 + Math.sin(s.t * c.speed + u * 3.1 + c.x * 8) * c.amp * 0.6;
      const bottom = span * (0.82 + 0.18 * Math.sin(s.t * 0.4 + u * 2.4 + c.x * 5));
      for (let j = 0; j < 9; j++) {
        const v = j / 8;
        const y = top + bottom * v;
        const shape = Math.sin(Math.PI * v);
        const rx = Math.min(w, h) * (0.045 + 0.02 * shape);
        const hue = c.hue + v * 26;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1, 2.1);
        glow(ctx, 0, 0, rx, hsl(hue, 90, 60, 0.11 * shape), 1);
        ctx.restore();
      }
    }
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;

  // snowfield glow
  const field = ctx.createLinearGradient(0, h * 0.8, 0, h);
  field.addColorStop(0, 'rgba(120,170,255,0.10)');
  field.addColorStop(1, 'rgba(20,40,70,0)');
  ctx.fillStyle = field;
  ctx.fillRect(0, h * 0.8, w, h * 0.2);
}

export const AuroraSkyScene = (p: AnimationProps) => (
  <SceneCanvas
    id="aurora-sky"
    background="linear-gradient(180deg,#03040f 0%,#071227 45%,#0a1c2e 75%,#03060d 100%)"
    playing={p.playing}
    replayKey={p.replayKey}
    init={initAurora}
    update={updateAurora}
    draw={drawAurora}
    settleSeconds={6}
    overlay={<GreetingOverlay recipientName={p.recipientName} senderName={p.senderName} title={p.title} message={p.message} placement="bottom" />}
  />
);

/* -------------------------------- dandelion wish ------------------------------- */

interface Seed { x: number; y: number; vx: number; vy: number; rot: number; vr: number; size: number; phase: number; loose: boolean }
interface DandelionState { t: number; seeds: Seed[] }

const headCenter = (env: LoopEnv) => ({ cx: env.width * 0.76, cy: env.height * 0.64, r: Math.min(env.width, env.height) * 0.13 });

const initDandelion = (env: LoopEnv): DandelionState => {
  const { cx, cy, r: headR } = headCenter(env);
  const seeds: Seed[] = [];
  const count = Math.round(46 * env.quality);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU + rand(-0.06, 0.06);
    const r = headR * rand(0.72, 1);
    seeds.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * 0.92, vx: 0, vy: 0, rot: a, vr: rand(-1, 1), size: rand(5, 8), phase: Math.random() * TAU, loose: false });
  }
  return { t: 0, seeds };
};

function updateDandelion(s: DandelionState, dt: number, env: LoopEnv) {
  s.t += dt;
  // a breeze lifts a few seeds at a time
  if (Math.random() < dt * 2.4) {
    const attached = s.seeds.filter((x) => !x.loose);
    if (attached.length) {
      const seed = pick(attached);
      seed.loose = true;
      seed.vx = rand(-70, -24);
      seed.vy = rand(-52, -18);
      seed.vr = rand(-1.6, 1.6);
    }
  }
  const { cx, cy } = headCenter(env);
  for (const seed of s.seeds) {
    if (!seed.loose) continue;
    seed.vx += Math.sin(s.t * 1.6 + seed.phase) * 12 * dt;
    seed.vy -= 4 * dt;
    seed.x += seed.vx * dt;
    seed.y += seed.vy * dt;
    seed.rot += seed.vr * dt;
    if (seed.y < -40 || seed.x < -60) {
      // recycle to the head so the breeze keeps going
      seed.x = cx + rand(-8, 8);
      seed.y = cy + rand(-8, 8);
      seed.vx = 0;
      seed.vy = 0;
      seed.loose = false;
    }
  }
}

function drawDandelion(ctx: CanvasRenderingContext2D, s: DandelionState, env: LoopEnv) {
  const { width: w, height: h } = env;
  ctx.clearRect(0, 0, w, h);
  const { cx, cy } = headCenter(env);

  // sun haze
  glow(ctx, w * 0.28, h * 0.22, Math.min(w, h) * 0.42, 'rgba(255,238,170,0.26)', 1);

  // stem
  ctx.strokeStyle = 'rgba(108,140,86,0.85)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 10);
  ctx.quadraticCurveTo(cx - 16, h * 0.82, cx - 10, h * 1.02);
  ctx.stroke();

  // leaves
  ctx.fillStyle = 'rgba(108,148,96,0.7)';
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx - 8, h * 0.9);
    ctx.quadraticCurveTo(cx + dir * 72, h * 0.82, cx + dir * 40, h);
    ctx.quadraticCurveTo(cx + dir * 14, h * 0.94, cx - 8, h * 0.9);
    ctx.fill();
  }

  glow(ctx, cx, cy, Math.min(w, h) * 0.19, 'rgba(255,252,225,0.3)', 1);

  // the wispy head core
  ctx.fillStyle = 'rgba(255,253,235,0.75)';
  ctx.beginPath();
  ctx.arc(cx, cy, Math.min(w, h) * 0.028, 0, TAU);
  ctx.fill();

  for (const seed of s.seeds) {
    ctx.save();
    ctx.translate(seed.x, seed.y);
    ctx.rotate(seed.rot);
    ctx.globalAlpha = seed.loose ? 0.95 : 0.7;
    // seed body
    ctx.fillStyle = 'rgba(74,72,44,0.85)';
    ctx.beginPath();
    ctx.ellipse(0, 0, seed.size * 0.17, seed.size * 0.46, 0, 0, TAU);
    ctx.fill();
    // pappus
    ctx.strokeStyle = 'rgba(255,255,250,0.95)';
    ctx.lineWidth = 0.9;
    for (let i = -3; i <= 3; i++) {
      const a = -Math.PI / 2 + i * 0.3;
      ctx.beginPath();
      ctx.moveTo(0, -seed.size * 0.38);
      ctx.lineTo(Math.cos(a) * seed.size * 1.7, -seed.size * 0.38 + Math.sin(a) * seed.size * 1.7);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  // grass silhouette
  ctx.fillStyle = 'rgba(46,74,44,0.6)';
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 24) {
    ctx.quadraticCurveTo(x + 12, h - 10 - Math.abs(Math.sin(x * 0.03)) * 22, x + 24, h - 4 - Math.abs(Math.cos(x * 0.02)) * 10);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
}

export const DandelionWishScene = (p: AnimationProps) => (
  <SceneCanvas
    id="dandelion-wish"
    background="linear-gradient(180deg,#8fc7d8 0%,#d9e7c2 45%,#f2e9c2 65%,#cbb98a 100%)"
    playing={p.playing}
    replayKey={p.replayKey}
    init={initDandelion}
    update={updateDandelion}
    draw={drawDandelion}
    settleSeconds={5}
    overlay={<GreetingOverlay recipientName={p.recipientName} senderName={p.senderName} title={p.title} message={p.message} className="[&_h2]:!text-emerald-950 [&_p]:!text-emerald-900 [&_p:first-child]:!text-emerald-800 [&_p:last-child]:!text-emerald-800" />}
  />
);

/* -------------------------------- firefly forest ------------------------------- */

interface Fly { x: number; y: number; vx: number; vy: number; phase: number; r: number }
interface ForestState { t: number; flies: Fly[] }

const initForest = (env: LoopEnv): ForestState => ({
  t: 0,
  flies: Array.from({ length: Math.round(42 * env.quality) }, () => ({
    x: rand(0, env.width),
    y: rand(env.height * 0.25, env.height * 0.95),
    vx: rand(-16, 16),
    vy: rand(-12, 12),
    phase: Math.random() * TAU,
    r: rand(1.6, 3.2),
  })),
});

function updateForest(s: ForestState, dt: number, env: LoopEnv) {
  s.t += dt;
  for (const f of s.flies) {
    f.vx += rand(-26, 26) * dt;
    f.vy += rand(-22, 22) * dt;
    f.vx = clamp(f.vx, -34, 34);
    f.vy = clamp(f.vy, -28, 28);
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    if (f.x < 0 || f.x > env.width) f.vx *= -1;
    if (f.y < env.height * 0.18 || f.y > env.height) f.vy *= -1;
    f.x = clamp(f.x, 0, env.width);
    f.y = clamp(f.y, env.height * 0.18, env.height);
  }
}

function drawForest(ctx: CanvasRenderingContext2D, s: ForestState, env: LoopEnv) {
  const { width: w, height: h } = env;
  ctx.clearRect(0, 0, w, h);

  // distant glow (moonlight through trees)
  glow(ctx, w * 0.5, h * 0.22, Math.min(w, h) * 0.55, 'rgba(90,150,180,0.22)', 1);

  const tree = (x: number, baseY: number, height: number, width: number, alpha: number) => {
    ctx.fillStyle = `rgba(6,18,18,${alpha})`;
    ctx.fillRect(x - width * 0.08, baseY - height, width * 0.16, height);
    for (let i = 0; i < 3; i++) {
      const k = 1 - i * 0.22;
      ctx.beginPath();
      ctx.moveTo(x, baseY - height * (1 + i * 0.1));
      ctx.lineTo(x - width * 0.6 * k, baseY - height * (0.35 + i * 0.22));
      ctx.lineTo(x + width * 0.6 * k, baseY - height * (0.35 + i * 0.22));
      ctx.closePath();
      ctx.fill();
    }
  };

  // back layer
  for (let i = 0; i < 7; i++) {
    const x = w * (0.05 + i * 0.15);
    tree(x, h * 0.9, h * rand(0.3, 0.42), w * 0.12, 0.32);
  }
  // front layer
  for (let i = 0; i < 5; i++) {
    const x = w * (0.02 + i * 0.26);
    tree(x, h * 1.02, h * rand(0.45, 0.62), w * 0.2, 0.8);
  }

  // ground mist
  for (let i = 0; i < 3; i++) {
    const y = h * (0.82 + i * 0.06);
    ctx.fillStyle = `rgba(120,180,190,${0.05 + i * 0.02})`;
    ctx.beginPath();
    ctx.ellipse(w * (0.2 + i * 0.3) + Math.sin(s.t * 0.25 + i) * 50, y, w * 0.55, h * 0.05, 0, 0, TAU);
    ctx.fill();
  }

  ctx.globalCompositeOperation = 'lighter';
  for (const f of s.flies) {
    const pulse = 0.4 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(s.t * 2.2 + f.phase), 2);
    glow(ctx, f.x, f.y, f.r * 12, `rgba(190,255,150,${0.16 * pulse})`, 1);
    ctx.fillStyle = `rgba(225,255,180,${0.55 + 0.45 * pulse})`;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, TAU);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
}

export const FireflyForestScene = (p: AnimationProps) => (
  <SceneCanvas
    id="firefly-forest"
    background="linear-gradient(180deg,#04121a 0%,#07222a 50%,#03100f 100%)"
    playing={p.playing}
    replayKey={p.replayKey}
    init={initForest}
    update={updateForest}
    draw={drawForest}
    settleSeconds={6}
    overlay={<GreetingOverlay recipientName={p.recipientName} senderName={p.senderName} title={p.title} message={p.message} />}
  />
);

/* ---------------------------------- music notes -------------------------------- */

interface Note { x: number; y: number; vy: number; size: number; rot: number; vr: number; hue: number; phase: number; double: boolean }
interface Rings { x: number; y: number; r: number; life: number; hue: number }
interface MusicState { t: number; notes: Note[]; rings: Rings[] }

const initMusic = (env: LoopEnv): MusicState => ({
  t: 0,
  rings: [],
  notes: Array.from({ length: Math.round(18 * env.quality) }, () => ({
    x: rand(0, env.width),
    y: rand(0, env.height),
    vy: rand(20, 46),
    size: rand(14, 26),
    rot: rand(-0.3, 0.3),
    vr: rand(-0.5, 0.5),
    hue: pick([280, 300, 320, 190, 210, 45]),
    phase: Math.random() * TAU,
    double: Math.random() < 0.35,
  })),
});

function notePath(ctx: CanvasRenderingContext2D, size: number, double: boolean) {
  const s = size / 16;
  ctx.beginPath();
  ctx.ellipse(0, 0, 6 * s, 4.4 * s, -0.35, 0, TAU);
  ctx.fill();
  ctx.fillRect(4.4 * s, -25 * s, 2.2 * s, 25 * s);
  ctx.beginPath();
  ctx.moveTo(4.4 * s, -25 * s);
  ctx.quadraticCurveTo(13 * s, -22 * s, 12 * s, -12 * s);
  ctx.quadraticCurveTo(9 * s, -18 * s, 4.4 * s, -17 * s);
  ctx.fill();
  if (double) {
    ctx.beginPath();
    ctx.ellipse(0, -13 * s, 6 * s, 4.4 * s, -0.35, 0, TAU);
    ctx.fill();
    ctx.fillRect(4.4 * s, -38 * s, 2.2 * s, 25 * s);
  }
}

function updateMusic(s: MusicState, dt: number, env: LoopEnv) {
  s.t += dt;
  for (let i = 0; i < s.notes.length; i++) {
    const n = s.notes[i];
    n.y -= n.vy * dt;
    n.x += Math.sin(s.t * 1.2 + n.phase) * 18 * dt;
    n.rot += n.vr * dt;
    if (n.y < -70) {
      s.notes[i] = { ...n, x: rand(0, env.width), y: env.height + rand(10, 90), phase: Math.random() * TAU, hue: pick([280, 300, 320, 190, 210, 45]) };
    }
  }
  if (Math.random() < dt * 1.4) s.rings.push({ x: rand(env.width * 0.15, env.width * 0.85), y: rand(env.height * 0.3, env.height * 0.7), r: 4, life: 1.6, hue: pick([285, 320, 200, 45]) });
  for (let i = s.rings.length - 1; i >= 0; i--) {
    const r = s.rings[i];
    r.r += 130 * dt;
    r.life -= dt;
    if (r.life <= 0) s.rings.splice(i, 1);
  }
}

function drawMusic(ctx: CanvasRenderingContext2D, s: MusicState, env: LoopEnv) {
  const { width: w, height: h } = env;
  ctx.clearRect(0, 0, w, h);

  // wavy staff lines
  ctx.lineWidth = 1;
  for (let i = 0; i < 5; i++) {
    ctx.strokeStyle = `rgba(190,200,255,${0.12 + i * 0.012})`;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 8) {
      const y = h * (0.36 + i * 0.055) + Math.sin(x * 0.008 + s.t * 0.9 + i * 0.6) * 12;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  ctx.globalCompositeOperation = 'lighter';
  for (const r of s.rings) {
    ctx.strokeStyle = hsl(r.hue, 90, 70, clamp(r.life / 1.6, 0, 1) * 0.35);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, TAU);
    ctx.stroke();
  }

  for (const n of s.notes) {
    const tw = 0.6 + 0.4 * Math.sin(s.t * 2 + n.phase);
    glow(ctx, n.x, n.y, n.size * 2, hsl(n.hue, 90, 60, 0.14 * tw), 1);
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.rotate(n.rot + Math.sin(s.t + n.phase) * 0.08);
    ctx.fillStyle = hsl(n.hue, 92, 74, 0.9);
    notePath(ctx, n.size, n.double);
    ctx.restore();
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
}

export const MusicNotesScene = (p: AnimationProps) => (
  <SceneCanvas
    id="music-notes"
    background="linear-gradient(160deg,#140b2e 0%,#24124a 45%,#301a5c 100%)"
    playing={p.playing}
    replayKey={p.replayKey}
    init={initMusic}
    update={updateMusic}
    draw={drawMusic}
    settleSeconds={5}
    overlay={<GreetingOverlay recipientName={p.recipientName} senderName={p.senderName} title={p.title} message={p.message} />}
  />
);
