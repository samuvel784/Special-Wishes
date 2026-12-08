-- Store the full animation selection (scene + ambient effect + theme + speed + intensity).
-- Kept in a jsonb column so new effects/themes never need another migration, and so legacy rows
-- (animation_id only) keep working untouched.

ALTER TABLE public.greetings ADD COLUMN IF NOT EXISTS animation_config jsonb;

CREATE OR REPLACE FUNCTION public.set_greeting_animation_config(p_greeting_id uuid, p_config jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid   uuid := (select auth.uid());
  v_clean jsonb;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000'; END IF;
  IF p_greeting_id IS NULL THEN RAISE EXCEPTION 'invalid_greeting'; END IF;
  IF p_config IS NULL OR jsonb_typeof(p_config) IS DISTINCT FROM 'object' THEN
    RAISE EXCEPTION 'invalid_config';
  END IF;

  -- Whitelist keys, validate shape. Unknown ids are stored but the frontend only renders
  -- ids it knows, and the allow-lists live in code; this keeps the payload bounded and inert.
  v_clean := jsonb_build_object(
    'scene',     CASE WHEN p_config ->> 'scene' ~ '^[a-z0-9-]{1,40}$' THEN p_config ->> 'scene' ELSE NULL END,
    'effect',    CASE WHEN p_config ->> 'effect' ~ '^[a-z0-9-]{1,40}$' THEN p_config ->> 'effect' ELSE 'none' END,
    'theme',     CASE WHEN p_config ->> 'theme' ~ '^[a-z0-9-]{1,40}$' THEN p_config ->> 'theme' ELSE 'classic' END,
    'speed',     CASE WHEN p_config ->> 'speed' IN ('slow','normal','fast') THEN p_config ->> 'speed' ELSE 'normal' END,
    'intensity', CASE WHEN p_config ->> 'intensity' IN ('subtle','balanced','rich') THEN p_config ->> 'intensity' ELSE 'balanced' END
  );

  UPDATE public.greetings
     SET animation_config = v_clean,
         animation_id = CASE
           WHEN v_clean ->> 'scene' IS NULL THEN animation_id
           ELSE v_clean ->> 'scene'
         END,
         updated_at = now()
   WHERE id = p_greeting_id AND user_id = v_uid;

  IF NOT FOUND THEN RAISE EXCEPTION 'not_owner'; END IF;

  RETURN v_clean;
END;
$$;

REVOKE ALL ON FUNCTION public.set_greeting_animation_config(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_greeting_animation_config(uuid, jsonb) TO authenticated;

NOTIFY pgrst, 'reload schema';
