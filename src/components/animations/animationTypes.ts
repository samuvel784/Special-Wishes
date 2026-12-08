export const ANIMATION_IDS = [
  'fireworks',
  'particle-text',
  'blossom',
  'dreamwave-galaxy',
  'ascii-christmas',
  'particle-heart',
  'balloons-rise',
  'candle-cake',
  'confetti-pop',
  'neon-sign',
  'gift-box',
  'clock-midnight',
  'rose-petals',
  'bokeh-hearts',
  'kaleidoscope',
  'snow-globe',
  'lantern-release',
  'diwali-lamps',
  'pumpkin-glow',
  'ocean-waves',
  'aurora-sky',
  'dandelion-wish',
  'firefly-forest',
  'music-notes',
] as const;

export type AnimationId = (typeof ANIMATION_IDS)[number];

export interface AnimationProps {
  recipientName: string;
  senderName: string;
  /** Headline, e.g. "Happy Birthday, Alex!" */
  title: string;
  /** Main greeting message. May be long; every animation must cope without clipping. */
  message: string;
  /** false = paused (the last frame stays on screen). */
  playing: boolean;
  /** Increment to restart the animation from the beginning. */
  replayKey: number;
}

/** Clearly labelled sample content used by the gallery preview. Never saved anywhere. */
export const SAMPLE_PREVIEW = {
  recipientName: 'Alex',
  senderName: 'Sam',
  title: 'Happy Birthday, Alex!',
  message: 'Wishing you a day filled with joy, laughter and everything you love. Here is to another wonderful year!',
} as const;
