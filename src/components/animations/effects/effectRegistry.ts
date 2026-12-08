export const EFFECT_IDS = [
  'none',
  'sparkles',
  'petals',
  'snow',
  'hearts',
  'confetti',
  'bubbles',
  'fireflies',
  'stars',
  'embers',
  'rain',
  'butterflies',
  'light-rays',
] as const;

export type EffectId = (typeof EFFECT_IDS)[number];

export interface EffectMeta {
  id: EffectId;
  name: string;
  icon: string;
  /** Light effects look best blended additively over the scene. */
  additive?: boolean;
}

export const EFFECTS: Record<EffectId, EffectMeta> = {
  none: { id: 'none', name: 'None', icon: '—' },
  sparkles: { id: 'sparkles', name: 'Sparkles', icon: '✨', additive: true },
  petals: { id: 'petals', name: 'Petals', icon: '🌸' },
  snow: { id: 'snow', name: 'Snow', icon: '❄️' },
  hearts: { id: 'hearts', name: 'Hearts', icon: '💕' },
  confetti: { id: 'confetti', name: 'Confetti', icon: '🎊' },
  bubbles: { id: 'bubbles', name: 'Bubbles', icon: '🫧' },
  fireflies: { id: 'fireflies', name: 'Fireflies', icon: '🪄', additive: true },
  stars: { id: 'stars', name: 'Stars', icon: '⭐', additive: true },
  embers: { id: 'embers', name: 'Embers', icon: '🔥', additive: true },
  rain: { id: 'rain', name: 'Rain', icon: '🌧️' },
  butterflies: { id: 'butterflies', name: 'Butterflies', icon: '🦋' },
  'light-rays': { id: 'light-rays', name: 'Light Rays', icon: '🌤️', additive: true },
};

export const EFFECT_LIST: EffectMeta[] = EFFECT_IDS.map((id) => EFFECTS[id]);
