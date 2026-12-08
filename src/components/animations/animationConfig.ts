import { ANIMATION_IDS, type AnimationId } from './animationTypes';
import { EFFECT_IDS, type EffectId } from './effects/effectRegistry';
import { THEME_IDS, type ThemeId } from './themes';

export const SPEED_IDS = ['slow', 'normal', 'fast'] as const;
export type SpeedId = (typeof SPEED_IDS)[number];

export const INTENSITY_IDS = ['subtle', 'balanced', 'rich'] as const;
export type IntensityId = (typeof INTENSITY_IDS)[number];

/**
 * Everything a recipient sees during the animation moment:
 *   scene     – the full-screen story (fireworks, galaxy, ...)
 *   effect    – an ambient overlay drawn on top of the scene (petals, snow, sparkles, ...)
 *   theme     – colour grading / backdrop style applied over the whole frame
 *   speed     – 0.7x / 1x / 1.4x playback
 *   intensity – particle density multiplier
 *
 * Old greetings only have animation_id; normalizeAnimationConfig() maps those to
 * `{ scene: animation_id, effect: 'none', theme: 'classic' }` so nothing breaks.
 */
export interface AnimationConfig {
  scene: AnimationId | null;
  effect: EffectId;
  theme: ThemeId;
  speed: SpeedId;
  intensity: IntensityId;
}

export const DEFAULT_ANIMATION_CONFIG: AnimationConfig = {
  scene: null,
  effect: 'none',
  theme: 'classic',
  speed: 'normal',
  intensity: 'balanced',
};

export const SPEED_FACTOR: Record<SpeedId, number> = { slow: 0.7, normal: 1, fast: 1.4 };
export const INTENSITY_FACTOR: Record<IntensityId, number> = { subtle: 0.55, balanced: 1, rich: 1.6 };

const isOneOf = <T extends readonly string[]>(list: T, v: unknown): v is T[number] =>
  typeof v === 'string' && (list as readonly string[]).includes(v);

export function isSceneId(v: unknown): v is AnimationId {
  return isOneOf(ANIMATION_IDS, v);
}

/**
 * Accepts anything that comes back from the database (jsonb, legacy row, tampered payload) and
 * always returns a safe, fully-formed config. Unknown values fall back to defaults.
 */
export function normalizeAnimationConfig(raw: unknown, legacyAnimationId?: unknown): AnimationConfig {
  const base: AnimationConfig = {
    ...DEFAULT_ANIMATION_CONFIG,
    scene: isSceneId(legacyAnimationId) ? legacyAnimationId : null,
  };
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Record<string, unknown>;
  return {
    scene: isSceneId(r.scene) ? r.scene : base.scene,
    effect: isOneOf(EFFECT_IDS, r.effect) ? r.effect : 'none',
    theme: isOneOf(THEME_IDS, r.theme) ? r.theme : 'classic',
    speed: isOneOf(SPEED_IDS, r.speed) ? r.speed : 'normal',
    intensity: isOneOf(INTENSITY_IDS, r.intensity) ? r.intensity : 'balanced',
  };
}

/** JSON-safe payload for the database (only known keys, no nulls for enum fields). */
export function serializeAnimationConfig(config: AnimationConfig): Record<string, unknown> {
  return {
    scene: config.scene,
    effect: config.effect,
    theme: config.theme,
    speed: config.speed,
    intensity: config.intensity,
  };
}
