-- =====================================================================
-- Animation selection for greetings (additive, idempotent, no data loss)
-- Existing greetings keep animation_id = NULL and continue to render
-- with their previous design (the viewer falls back safely).
-- =====================================================================

ALTER TABLE public.greetings
  ADD COLUMN IF NOT EXISTS animation_id text;

-- Defense in depth: the frontend also validates against its registry, but the
-- database refuses unknown IDs so nothing arbitrary can ever be stored.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'greetings_animation_id_check'
      AND conrelid = 'public.greetings'::regclass
  ) THEN
    ALTER TABLE public.greetings
      ADD CONSTRAINT greetings_animation_id_check
      CHECK (
        animation_id IS NULL OR animation_id IN (
          'fireworks', 'particle-text', 'blossom',
          'dreamwave-galaxy', 'ascii-christmas', 'particle-heart'
        )
      );
  END IF;
END $$;

COMMENT ON COLUMN public.greetings.animation_id IS
  'Selected celebration animation (stable id). NULL = legacy greeting, use previous design.';
