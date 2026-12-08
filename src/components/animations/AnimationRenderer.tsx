import { Suspense, type ReactNode } from 'react';
import ErrorBoundary from '@/components/ErrorBoundary';
import { getAnimationComponent } from './animationRegistry';
import type { AnimationProps } from './animationTypes';
import {
  INTENSITY_FACTOR,
  SPEED_FACTOR,
  normalizeAnimationConfig,
  type AnimationConfig,
} from './animationConfig';
import { THEMES } from './themes';
import { AnimationSpeedContext } from './speedContext';
import { EffectCanvas } from './effects/EffectCanvas';
import { ThemeOverlay } from './ThemeOverlay';

interface RendererProps extends Omit<AnimationProps, 'playing' | 'replayKey'> {
  /** Legacy: a bare scene id. Ignored when `config` is supplied. */
  animationId?: unknown;
  /** Full scene + effect + theme + speed + intensity selection. */
  config?: AnimationConfig;
  playing?: boolean;
  replayKey?: number;
  /** Rendered when the id is missing/invalid or the animation crashes (e.g. the previous design). */
  fallback?: ReactNode;
  className?: string;
}

const Loading = () => (
  <div className="flex h-full w-full items-center justify-center bg-neutral-950" role="status" aria-label="Loading animation">
    <div className="h-8 w-8 animate-spin rounded-full border-4 border-white/20 border-t-white/80" />
  </div>
);

const Failed = ({ title, message }: { title: string; message: string }) => (
  <div role="alert" className="flex h-full w-full flex-col items-center justify-center gap-2 bg-neutral-950 p-6 text-center text-white">
    <h2 className="font-display text-2xl font-bold">{title}</h2>
    <p className="max-w-md text-white/80">{message}</p>
    <p className="text-xs text-white/50">(The animation could not be displayed on this device.)</p>
  </div>
);

/**
 * The only way an animation id becomes a component: validated, lazy-loaded, crash-contained.
 * Composes the three layers: scene (canvas), ambient effect (canvas) and theme grade.
 */
export function AnimationRenderer({
  animationId,
  config,
  playing = true,
  replayKey = 0,
  fallback = null,
  className,
  ...text
}: RendererProps) {
  const cfg = config ?? normalizeAnimationConfig(null, animationId);
  const id = cfg.scene;
  if (!id) return <>{fallback}</>;

  const theme = THEMES[cfg.theme];
  const speed = SPEED_FACTOR[cfg.speed];
  const Anim = getAnimationComponent(id);

  return (
    <AnimationSpeedContext.Provider value={speed}>
      <div
        className={className ?? 'h-full w-full relative overflow-hidden'}
        data-animation-id={id}
        data-effect={cfg.effect}
        data-theme={cfg.theme}
      >
        <ErrorBoundary key={`${id}-${replayKey}`} fallback={fallback ?? <Failed title={text.title} message={text.message} />}>
          <Suspense fallback={<Loading />}>
            <Anim {...text} playing={playing} replayKey={replayKey} />
          </Suspense>
        </ErrorBoundary>
        <EffectCanvas
          effect={cfg.effect}
          playing={playing}
          replayKey={replayKey}
          theme={theme}
          density={INTENSITY_FACTOR[cfg.intensity]}
          speed={speed}
        />
        <ThemeOverlay theme={theme} />
      </div>
    </AnimationSpeedContext.Provider>
  );
}
