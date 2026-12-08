import { useContext, useEffect, useRef, useState, type RefObject } from 'react';
import { useAnimationSpeed } from './speedContext';

export interface LoopEnv {
  width: number;
  height: number;
  dpr: number;
  /** 0.4 - 1: scales particle counts for small screens / weaker devices. */
  quality: number;
  reduced: boolean;
}

interface LoopOptions<S> {
  playing: boolean;
  replayKey: number;
  init: (env: LoopEnv) => S;
  update: (state: S, dt: number, env: LoopEnv) => void;
  draw: (ctx: CanvasRenderingContext2D, state: S, env: LoopEnv) => void;
  /** Reduced motion: simulate this many seconds up front, draw one still frame, run no loop. */
  settleSeconds?: number;
  /** Playback speed multiplier (0.7 slow, 1 normal, 1.4 fast). */
  speed?: number;
}

export function usePrefersReducedMotion(): boolean {
  const q = '(prefers-reduced-motion: reduce)';
  const get = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(q).matches;
  const [reduced, setReduced] = useState(get);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const m = window.matchMedia(q);
    const on = () => setReduced(m.matches);
    on();
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return reduced;
}

function deviceFactor(): number {
  const nav = navigator as Navigator & { deviceMemory?: number };
  return (nav.hardwareConcurrency && nav.hardwareConcurrency <= 4) || (nav.deviceMemory && nav.deviceMemory <= 4) ? 0.7 : 1;
}

/**
 * Shared canvas engine for every animation: sizing (ResizeObserver, DPR capped), requestAnimationFrame
 * loop with pause/resume, replay, reduced-motion still frame, quality scaling and full cleanup
 * (frame, observers, timers) on unmount.
 */
export function useCanvasLoop<S>(
  canvasRef: RefObject<HTMLCanvasElement>,
  boxRef: RefObject<HTMLElement>,
  opts: LoopOptions<S>,
) {
  const reduced = usePrefersReducedMotion();
  const ctxSpeed = useAnimationSpeed();
  const optsRef = useRef(opts);
  optsRef.current = opts;
  const api = useRef<{ stateRef: { current: S | null }; envRef: { current: LoopEnv | null }; redraw: () => void }>({
    stateRef: { current: null },
    envRef: { current: null },
    redraw: () => {},
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const box = boxRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !box || !ctx) return;

    let raf = 0;
    let last = 0;
    let wasPlaying = false;
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    let disposed = false;
    const state = api.current.stateRef;
    const envRef = api.current.envRef;

    const measure = (): LoopEnv => {
      const w = Math.max(1, Math.floor(box.clientWidth));
      const h = Math.max(1, Math.floor(box.clientHeight));
      const dpr = Math.min(window.devicePixelRatio || 1, deviceFactor() < 1 ? 1.5 : 2);
      const area = Math.sqrt((w * h) / 540000);
      const quality = Math.min(1, Math.max(0.4, area * deviceFactor()));
      return { width: w, height: h, dpr, quality, reduced };
    };

    const paint = () => {
      if (state.current && envRef.current) {
        const e = envRef.current;
        ctx.setTransform(e.dpr, 0, 0, e.dpr, 0, 0);
        optsRef.current.draw(ctx, state.current, e);
      }
    };
    api.current.redraw = paint;

    const start = () => {
      cancelAnimationFrame(raf);
      const env = measure();
      envRef.current = env;
      canvas.width = Math.floor(env.width * env.dpr);
      canvas.height = Math.floor(env.height * env.dpr);
      canvas.style.width = `${env.width}px`;
      canvas.style.height = `${env.height}px`;
      state.current = optsRef.current.init(env);

      if (reduced) {
        const settle = optsRef.current.settleSeconds ?? 6;
        const speed = optsRef.current.speed ?? ctxSpeed;
        for (let t = 0; t < settle; t += 1 / 30) optsRef.current.update(state.current, (1 / 30) * speed, env);
        paint();
        return;
      }
      last = 0;
      // Battery/heat guard: heavy canvas scenes don't need 120 fps. Phones and weak devices are
      // capped lower; the dt below stays wall-clock accurate so animations never run slow.
      const fpsCap = deviceFactor() < 1 ? 30 : 60;
      const minFrame = 1000 / fpsCap;
      let lastPaint = 0;

      const tick = (now: number) => {
        if (disposed) return;
        const o = optsRef.current;
        if (o.playing) {
          if (!wasPlaying) {
            last = now; // avoid a time jump after resuming
            lastPaint = 0;
          }
          if (now - lastPaint >= minFrame) {
            const dt = Math.min((now - (last || now)) / 1000, 0.05) * (o.speed ?? ctxSpeed);
            last = now;
            lastPaint = now;
            o.update(state.current as S, dt, env);
            paint();
          }
        }
        wasPlaying = o.playing;
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };

    start();
    const ro = new ResizeObserver(() => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const env = envRef.current;
        const w = Math.floor(box.clientWidth);
        const h = Math.floor(box.clientHeight);
        if (!env || Math.abs(w - env.width) > 6 || Math.abs(h - env.height) > 6) start();
      }, 150);
    });
    ro.observe(box);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      clearTimeout(resizeTimer);
      ro.disconnect();
      state.current = null;
    };
  }, [canvasRef, boxRef, opts.replayKey, reduced, ctxSpeed]);

  return { reduced, redraw: () => api.current.redraw(), stateRef: api.current.stateRef, envRef: api.current.envRef };
}
