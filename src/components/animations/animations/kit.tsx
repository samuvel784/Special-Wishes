import { useRef, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { useCanvasLoop, type LoopEnv } from '../useCanvasLoop';

export const TAU = Math.PI * 2;
export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
export const hsl = (h: number, s: number, l: number, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Soft additive glow blob — the workhorse for lights, flames and bokeh. */
export function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(0.55, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
}

export function heartPath(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  const s = size / 2;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.75);
  ctx.bezierCurveTo(x - s * 1.6, y - s * 0.35, x - s * 0.5, y - s * 1.15, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.5, y - s * 1.15, x + s * 1.6, y - s * 0.35, x, y + s * 0.75);
  ctx.closePath();
}

export function petalPath(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.beginPath();
  ctx.moveTo(0, -h / 2);
  ctx.bezierCurveTo(w, -h * 0.15, w * 0.55, h * 0.45, 0, h / 2);
  ctx.bezierCurveTo(-w * 0.55, h * 0.45, -w, -h * 0.15, 0, -h / 2);
  ctx.closePath();
}

/** Faint star field that can be reused by night scenes. */
export function makeStars(env: LoopEnv, count = 90) {
  return Array.from({ length: Math.round(count * env.quality) }, () => ({
    x: Math.random() * env.width,
    y: Math.random() * env.height,
    r: rand(0.4, 1.5),
    p: Math.random() * TAU,
    s: rand(0.6, 2),
  }));
}

export type Star = ReturnType<typeof makeStars>[number];

export function drawStars(ctx: CanvasRenderingContext2D, stars: Star[], time: number) {
  for (const s of stars) {
    const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(time * s.s + s.p));
    ctx.fillStyle = `rgba(255,248,230,${a})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, TAU);
    ctx.fill();
  }
}

interface SceneCanvasProps<S> {
  id: string;
  /** CSS background for the stage (gradients keep the canvas transparent). */
  background: string;
  playing: boolean;
  replayKey: number;
  init: (env: LoopEnv) => S;
  update: (state: S, dt: number, env: LoopEnv) => void;
  draw: (ctx: CanvasRenderingContext2D, state: S, env: LoopEnv) => void;
  settleSeconds?: number;
  /** Optional interaction (tap to blow candles, open gift...). Coordinates are stage-local. */
  onPointer?: (state: S, env: LoopEnv, point: { x: number; y: number }) => void;
  overlay: ReactNode;
  className?: string;
  style?: CSSProperties;
}

/**
 * Shared shell for every scene: sized canvas, throttled loop, reduced-motion still frame,
 * greeting text on top. Scenes only supply their own state machine + painter.
 */
export function SceneCanvas<S>({
  id,
  background,
  playing,
  replayKey,
  init,
  update,
  draw,
  settleSeconds = 6,
  onPointer,
  overlay,
  className,
  style,
}: SceneCanvasProps<S>) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { stateRef, envRef } = useCanvasLoop(canvas, box, { playing, replayKey, init, update, draw, settleSeconds });

  return (
    <div
      ref={box}
      data-animation={id}
      className={cn('relative h-full w-full overflow-hidden', onPointer && 'cursor-pointer', className)}
      style={{ background, ...style }}
      onPointerDown={
        onPointer
          ? (e) => {
              const s = stateRef.current;
              const env = envRef.current;
              const rect = e.currentTarget.getBoundingClientRect();
              if (s && env) onPointer(s, env, { x: e.clientX - rect.left, y: e.clientY - rect.top });
            }
          : undefined
      }
    >
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0" />
      {overlay}
    </div>
  );
}
