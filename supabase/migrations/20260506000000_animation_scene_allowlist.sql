-- Extend the scene allow-list to every animation the frontend can render.
-- Keeping a DB-level allow-list means a tampered row can never point at something unknown.

ALTER TABLE public.greetings DROP CONSTRAINT IF EXISTS greetings_animation_id_check;

ALTER TABLE public.greetings ADD CONSTRAINT greetings_animation_id_check
  CHECK (
    animation_id IS NULL OR animation_id = ANY (ARRAY[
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
      'music-notes'
    ]::text[])
  );

NOTIFY pgrst, 'reload schema';
