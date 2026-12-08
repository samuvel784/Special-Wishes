import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { OccasionType } from '@/types/greeting';
import { ANIMATION_IDS, type AnimationId, type AnimationProps } from './animationTypes';

export interface AnimationMeta {
  id: AnimationId;
  title: string;
  description: string;
  /** Human-readable occasions shown on the card. */
  occasionLabels: string[];
  /** Occasions this animation is suggested for in the creation form. */
  suggestedFor: OccasionType[];
  /** If set, the animation can only be chosen for these occasions (Christmas tree is Christmas-only). */
  onlyFor?: OccasionType[];
  interactiveHint?: string;
}

export const ANIMATIONS: Record<AnimationId, AnimationMeta> = {
  fireworks: {
    id: 'fireworks',
    title: 'Fireworks',
    description: 'Glowing rockets climb the night sky and burst into colourful, fading sparks.',
    occasionLabels: ['Birthday', 'New Year', 'Graduation', 'Congratulations', 'Celebrations'],
    suggestedFor: ['birthday', 'new-year', 'graduation-day', 'general', 'good-luck', 'wedding', 'retirement'],
  },
  'particle-text': {
    id: 'particle-text',
    title: 'Morphing Particles',
    description: 'A glowing particle sphere melts into the recipient’s name, then the greeting and message.',
    occasionLabels: ['Birthday', 'Anniversary', 'Any occasion'],
    suggestedFor: ['birthday', 'anniversary', 'general', 'graduation-day', 'new-year'],
  },
  blossom: {
    id: 'blossom',
    title: 'Interactive Blossom',
    description: 'Light gathers, a stem grows, leaves unfurl and a flower blooms. Tap to grow another.',
    occasionLabels: ['Mother’s Day', 'Friendship', 'Anniversary', 'Thank you', 'Valentine’s'],
    suggestedFor: ['mothers-day', 'friendship-day', 'anniversary', 'valentines-day', 'teachers-day', 'sisters-day', 'get-well'],
    interactiveHint: 'Tap or click to grow another flower',
  },
  'dreamwave-galaxy': {
    id: 'dreamwave-galaxy',
    title: 'Dreamwave Galaxy',
    description: 'A glowing core expands into a drifting purple, blue and pink galaxy. Tap to send a wave.',
    occasionLabels: ['Birthday', 'New Year', 'Congratulations', 'Milestones'],
    suggestedFor: ['birthday', 'new-year', 'graduation-day', 'retirement', 'general', 'good-luck'],
    interactiveHint: 'Move to tilt the galaxy, tap to send a wave',
  },
  'ascii-christmas': {
    id: 'ascii-christmas',
    title: 'ASCII Christmas Tree',
    description: 'Characters gather into a glowing tree with blinking lights on a starry night.',
    occasionLabels: ['Christmas'],
    suggestedFor: ['christmas'],
    onlyFor: ['christmas'],
  },
  'particle-heart': {
    id: 'particle-heart',
    title: 'Particle Light Heart',
    description: 'Bright light trails race into a gently pulsing, sparkling heart.',
    occasionLabels: ['Valentine’s', 'Anniversary', 'Love', 'Friendship', 'Mother’s Day'],
    suggestedFor: ['valentines-day', 'anniversary', 'mothers-day', 'friendship-day', 'wedding', 'fathers-day'],
  },
  'balloons-rise': {
    id: 'balloons-rise',
    title: 'Balloons Rising',
    description: 'A swaying bunch of celebration balloons drifts up into a violet sky.',
    occasionLabels: ['Birthday', 'Baby shower', 'Graduation', 'Any occasion'],
    suggestedFor: ['birthday', 'baby-shower', 'welcome-baby', 'graduation-day', 'friendship-day', 'general'],
  },
  'candle-cake': {
    id: 'candle-cake',
    title: 'Candle Cake',
    description: 'A two-tier cake with flickering candles. Tap to blow them out and make a wish.',
    occasionLabels: ['Birthday', 'Baby shower', 'Any occasion'],
    suggestedFor: ['birthday', 'baby-shower', 'welcome-baby', 'general'],
    interactiveHint: 'Tap the cake to blow out the candles',
  },
  'confetti-pop': {
    id: 'confetti-pop',
    title: 'Confetti Cannons',
    description: 'Party cannons fire ribbons and confetti across the screen again and again.',
    occasionLabels: ['Birthday', 'New Year', 'Graduation', 'Congratulations'],
    suggestedFor: ['birthday', 'new-year', 'graduation-day', 'retirement', 'good-luck', 'wedding', 'general'],
  },
  'neon-sign': {
    id: 'neon-sign',
    title: 'Neon Heart',
    description: 'A buzzing neon heart sign with pulsing glow and twinkling star lights.',
    occasionLabels: ['Birthday', 'Party', 'New Year', 'Friendship'],
    suggestedFor: ['birthday', 'new-year', 'graduation-day', 'good-luck', 'friendship-day', 'general'],
  },
  'gift-box': {
    id: 'gift-box',
    title: 'Mystery Gift',
    description: 'A wrapped present lifts its lid with a burst of light and confetti. Tap to open again.',
    occasionLabels: ['Birthday', 'Christmas', 'Anniversary', 'Baby shower'],
    suggestedFor: ['birthday', 'christmas', 'anniversary', 'baby-shower', 'welcome-baby', 'general'],
    interactiveHint: 'Tap the gift to open it',
  },
  'clock-midnight': {
    id: 'clock-midnight',
    title: 'Midnight Countdown',
    description: 'The clock hands spin and strike twelve, then the sky lights up with sparks.',
    occasionLabels: ['New Year', 'Milestones', 'Any occasion'],
    suggestedFor: ['new-year', 'birthday', 'anniversary', 'retirement', 'general'],
  },
  'rose-petals': {
    id: 'rose-petals',
    title: 'Rose Petal Rain',
    description: 'Soft rose petals drift down in gentle layers of pink and blush light.',
    occasionLabels: ['Valentine’s', 'Anniversary', 'Wedding', 'Mother’s Day'],
    suggestedFor: ['valentines-day', 'anniversary', 'wedding', 'mothers-day', 'general'],
  },
  'bokeh-hearts': {
    id: 'bokeh-hearts',
    title: 'Floating Hearts',
    description: 'Glowing hearts and soft bokeh lights float upward like candlelight.',
    occasionLabels: ['Valentine’s', 'Anniversary', 'Friendship', 'Family'],
    suggestedFor: ['valentines-day', 'anniversary', 'mothers-day', 'fathers-day', 'friendship-day', 'sisters-day', 'general'],
  },
  kaleidoscope: {
    id: 'kaleidoscope',
    title: 'Kaleidoscope',
    description: 'A slowly turning mandala of colour that keeps folding into new patterns.',
    occasionLabels: ['Any occasion', 'Diwali', 'Easter', 'Birthday'],
    suggestedFor: ['general', 'birthday', 'diwali', 'easter', 'thanksgiving'],
  },
  'snow-globe': {
    id: 'snow-globe',
    title: 'Snow Globe',
    description: 'A little snowy cabin and pine trees inside a glass globe, with swirling snow.',
    occasionLabels: ['Christmas', 'New Year', 'Winter'],
    suggestedFor: ['christmas', 'new-year', 'general'],
  },
  'lantern-release': {
    id: 'lantern-release',
    title: 'Sky Lanterns',
    description: 'Warm paper lanterns float up over a dark skyline, carrying your wishes.',
    occasionLabels: ['New Year', 'Diwali', 'Wedding', 'Good luck'],
    suggestedFor: ['new-year', 'diwali', 'wedding', 'anniversary', 'good-luck', 'general'],
  },
  'diwali-lamps': {
    id: 'diwali-lamps',
    title: 'Diwali Diyas',
    description: 'Rows of glowing clay lamps, a turning rangoli and sparkling phuljhari.',
    occasionLabels: ['Diwali'],
    suggestedFor: ['diwali'],
    onlyFor: ['diwali'],
  },
  'pumpkin-glow': {
    id: 'pumpkin-glow',
    title: 'Glowing Pumpkin',
    description: 'A carved pumpkin glows under a full moon while bats drift across the fog.',
    occasionLabels: ['Halloween'],
    suggestedFor: ['halloween'],
    onlyFor: ['halloween'],
  },
  'ocean-waves': {
    id: 'ocean-waves',
    title: 'Ocean Sunset',
    description: 'Layered waves roll toward a low sun with glinting light on the water.',
    occasionLabels: ['Get well', 'Retirement', 'Thank you', 'Any occasion'],
    suggestedFor: ['get-well', 'retirement', 'thanksgiving', 'teachers-day', 'general'],
  },
  'aurora-sky': {
    id: 'aurora-sky',
    title: 'Aurora Sky',
    description: 'Green and violet aurora curtains ripple above a snowy mountain ridge.',
    occasionLabels: ['Any occasion', 'New Year', 'Christmas'],
    suggestedFor: ['general', 'new-year', 'christmas', 'retirement', 'good-luck'],
  },
  'dandelion-wish': {
    id: 'dandelion-wish',
    title: 'Dandelion Wish',
    description: 'A breeze lifts dandelion seeds into a warm, hazy meadow.',
    occasionLabels: ['Get well', 'Good luck', 'Thank you', 'Easter'],
    suggestedFor: ['general', 'get-well', 'good-luck', 'teachers-day', 'friendship-day', 'easter', 'mothers-day'],
  },
  'firefly-forest': {
    id: 'firefly-forest',
    title: 'Firefly Forest',
    description: 'Hundreds of fireflies blink between dark pine trees in the mist.',
    occasionLabels: ['Any occasion', 'Friendship', 'Get well'],
    suggestedFor: ['general', 'friendship-day', 'get-well', 'thanksgiving', 'anniversary'],
  },
  'music-notes': {
    id: 'music-notes',
    title: 'Music Notes',
    description: 'Glowing notes drift up over wavy staff lines with rippling sound rings.',
    occasionLabels: ['Friendship', 'Teacher’s Day', 'Anniversary', 'Graduation'],
    suggestedFor: ['friendship-day', 'teachers-day', 'anniversary', 'graduation-day', 'general'],
  },
};

export const ANIMATION_LIST: AnimationMeta[] = ANIMATION_IDS.map((id) => ANIMATIONS[id]);

/** Coarse groups used by the gallery filters. Every scene belongs to exactly one. */
export type SceneGroupId = 'party' | 'love' | 'seasonal' | 'nature';

export const SCENE_GROUPS: { id: SceneGroupId; label: string }[] = [
  { id: 'party', label: 'Party & celebration' },
  { id: 'love', label: 'Love & warmth' },
  { id: 'seasonal', label: 'Holidays & seasons' },
  { id: 'nature', label: 'Nature & calm' },
];

export const SCENE_GROUP_OF: Record<AnimationId, SceneGroupId> = {
  fireworks: 'party',
  'particle-text': 'nature',
  blossom: 'love',
  'dreamwave-galaxy': 'nature',
  'ascii-christmas': 'seasonal',
  'particle-heart': 'love',
  'balloons-rise': 'party',
  'candle-cake': 'party',
  'confetti-pop': 'party',
  'neon-sign': 'party',
  'gift-box': 'party',
  'clock-midnight': 'party',
  'rose-petals': 'love',
  'bokeh-hearts': 'love',
  kaleidoscope: 'party',
  'snow-globe': 'seasonal',
  'lantern-release': 'seasonal',
  'diwali-lamps': 'seasonal',
  'pumpkin-glow': 'seasonal',
  'ocean-waves': 'nature',
  'aurora-sky': 'nature',
  'dandelion-wish': 'nature',
  'firefly-forest': 'nature',
  'music-notes': 'nature',
};

const FAVORITES_KEY = 'sw-favourite-animations';

/** Browser-local favourites (no account needed, nothing leaves the device). */
export function getFavoriteAnimations(): AnimationId[] {
  try {
    const raw = JSON.parse(localStorage.getItem(FAVORITES_KEY) ?? '[]');
    return Array.isArray(raw) ? raw.filter(isAnimationId) : [];
  } catch {
    return [];
  }
}

export function toggleFavoriteAnimation(id: AnimationId): AnimationId[] {
  const current = getFavoriteAnimations();
  const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
  try { localStorage.setItem(FAVORITES_KEY, JSON.stringify(next)); } catch { /* storage unavailable */ }
  return next;
}

/** Strict allow-list check. Anything else (null, legacy rows, tampered data) is rejected. */
export function isAnimationId(value: unknown): value is AnimationId {
  return typeof value === 'string' && (ANIMATION_IDS as readonly string[]).includes(value);
}

/** Returns a valid id or null (null = legacy/unknown: caller falls back to the previous design). */
export function normalizeAnimationId(value: unknown): AnimationId | null {
  return isAnimationId(value) ? value : null;
}

/** Can this animation be chosen for this occasion? */
export function isAnimationAllowedForOccasion(id: AnimationId, occasion?: OccasionType | string | null): boolean {
  const only = ANIMATIONS[id].onlyFor;
  return !only || (!!occasion && (only as readonly string[]).includes(occasion));
}

// Components are only ever resolved from this fixed map: arbitrary user-provided strings can never
// select what gets imported or rendered.
const loaders: Record<AnimationId, () => Promise<{ default: ComponentType<AnimationProps> }>> = {
  fireworks: () => import('./animations/FireworksAnimation'),
  'particle-text': () => import('./animations/ParticleTextAnimation'),
  blossom: () => import('./animations/BlossomAnimation'),
  'dreamwave-galaxy': () => import('./animations/GalaxyAnimation'),
  'ascii-christmas': () => import('./animations/ChristmasTreeAnimation'),
  'particle-heart': () => import('./animations/ParticleHeartAnimation'),
  'balloons-rise': () => import('./animations/PartyScenes').then((m) => ({ default: m.BalloonsScene })),
  'candle-cake': () => import('./animations/PartyScenes').then((m) => ({ default: m.CandleCakeScene })),
  'confetti-pop': () => import('./animations/PartyScenes').then((m) => ({ default: m.ConfettiPopScene })),
  'neon-sign': () => import('./animations/PartyScenes').then((m) => ({ default: m.NeonSignScene })),
  'gift-box': () => import('./animations/PartyScenes').then((m) => ({ default: m.GiftBoxScene })),
  'clock-midnight': () => import('./animations/PartyScenes').then((m) => ({ default: m.MidnightClockScene })),
  'rose-petals': () => import('./animations/LoveScenes').then((m) => ({ default: m.RosePetalsScene })),
  'bokeh-hearts': () => import('./animations/LoveScenes').then((m) => ({ default: m.BokehHeartsScene })),
  kaleidoscope: () => import('./animations/LoveScenes').then((m) => ({ default: m.KaleidoscopeScene })),
  'snow-globe': () => import('./animations/SeasonalScenes').then((m) => ({ default: m.SnowGlobeScene })),
  'lantern-release': () => import('./animations/SeasonalScenes').then((m) => ({ default: m.LanternReleaseScene })),
  'diwali-lamps': () => import('./animations/SeasonalScenes').then((m) => ({ default: m.DiwaliLampsScene })),
  'pumpkin-glow': () => import('./animations/SeasonalScenes').then((m) => ({ default: m.PumpkinGlowScene })),
  'ocean-waves': () => import('./animations/NatureScenes').then((m) => ({ default: m.OceanWavesScene })),
  'aurora-sky': () => import('./animations/NatureScenes').then((m) => ({ default: m.AuroraSkyScene })),
  'dandelion-wish': () => import('./animations/NatureScenes').then((m) => ({ default: m.DandelionWishScene })),
  'firefly-forest': () => import('./animations/NatureScenes').then((m) => ({ default: m.FireflyForestScene })),
  'music-notes': () => import('./animations/NatureScenes').then((m) => ({ default: m.MusicNotesScene })),
};

const lazyCache = new Map<AnimationId, LazyExoticComponent<ComponentType<AnimationProps>>>();
export function getAnimationComponent(id: AnimationId): LazyExoticComponent<ComponentType<AnimationProps>> {
  let c = lazyCache.get(id);
  if (!c) {
    c = lazy(loaders[id]);
    lazyCache.set(id, c);
  }
  return c;
}

const PREFERRED_KEY = 'sw-preferred-animation';
/** Gallery "Select" outside the creation form remembers a choice for the next greeting (browser-local only). */
export function getPreferredAnimation(): AnimationId | null {
  try { return normalizeAnimationId(localStorage.getItem(PREFERRED_KEY)); } catch { return null; }
}
export function setPreferredAnimation(id: AnimationId | null) {
  try {
    if (id) localStorage.setItem(PREFERRED_KEY, id);
    else localStorage.removeItem(PREFERRED_KEY);
  } catch { /* storage unavailable */ }
}
