-- =====================================================================
-- PHASE 1: secure greeting creation (charge-on-success) + hashed passwords
--
-- Fixes (each covered by tests/db):
--   1. Tokens were deducted BEFORE uploads and the insert, so any later failure lost 100 tokens with no
--      refund. Creation is now ONE atomic function: validate -> insert -> charge, all in one transaction.
--      Anything that fails rolls the whole thing back, so nobody is ever charged for a failed save.
--   2. Greeting passwords were stored in plaintext, returned to every visitor by the API and checked in
--      the browser. They are now bcrypt hashes verified on the server; protected content is not
--      returned until the password is verified.
--   3. Clients could INSERT greetings directly (skipping the charge). Direct INSERT is revoked.
--
-- Additive and idempotent. No data is deleted. The legacy plaintext `password` column is KEPT (just made
-- unreadable through the API) so this can be rolled back; see supabase/manual/ and supabase/rollback/.
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- ---------- server-only settings ----------
CREATE TABLE IF NOT EXISTS public.app_settings (
  key        text PRIMARY KEY,
  int_value  integer NOT NULL CHECK (int_value >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);
-- 100 is the price the app already charged (it was hard-coded in the browser). Now server-authoritative.
INSERT INTO public.app_settings (key, int_value) VALUES ('greeting_create_cost', 100) ON CONFLICT (key) DO NOTHING;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.app_settings FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.app_settings TO service_role;

-- ---------- columns ----------
ALTER TABLE public.greetings ADD COLUMN IF NOT EXISTS password_hash text;
ALTER TABLE public.greetings ADD COLUMN IF NOT EXISTS has_password boolean GENERATED ALWAYS AS (password_hash IS NOT NULL) STORED;
ALTER TABLE public.token_transactions ADD COLUMN IF NOT EXISTS greeting_ref text;  -- greetings.id is text, greeting_id is uuid

-- Backfill: hash every existing plaintext password (trimmed, matching how the old gate compared). Idempotent.
UPDATE public.greetings
SET password_hash = extensions.crypt(btrim(password), extensions.gen_salt('bf', 10))
WHERE password IS NOT NULL AND btrim(password) <> '' AND password_hash IS NULL;

-- ---------- idempotency + brute-force bookkeeping (server-only) ----------
CREATE TABLE IF NOT EXISTS public.greeting_creations (
  user_id         uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  idempotency_key text NOT NULL,
  greeting_id     text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, idempotency_key)
);
CREATE TABLE IF NOT EXISTS public.greeting_password_attempts (
  short_code   text PRIMARY KEY,
  window_start timestamptz NOT NULL DEFAULT now(),
  failures     integer NOT NULL DEFAULT 0
);
ALTER TABLE public.greeting_creations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.greeting_password_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.greeting_creations, public.greeting_password_attempts FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.greeting_creations, public.greeting_password_attempts TO service_role;

-- ---------- privileges: nobody reads password / password_hash through the API ----------
-- The viewer goes through get_public_greeting(); owners read their own rows with an explicit column list.
-- (NOTE: columns added to greetings later need an explicit GRANT SELECT (col) for `authenticated`.)
DO $$
DECLARE cols text;
BEGIN
  SELECT string_agg(quote_ident(column_name), ', ' ORDER BY ordinal_position) INTO cols
  FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'greetings'
    AND column_name NOT IN ('password', 'password_hash');
  REVOKE ALL ON public.greetings FROM anon, authenticated;
  EXECUTE format('GRANT SELECT (%s) ON public.greetings TO authenticated', cols);
END $$;
GRANT DELETE ON public.greetings TO authenticated;  -- owners delete their own (policy below)
-- Owners may edit content columns only: not user_id, id, short_code, counters, or any password column.
GRANT UPDATE (title, recipient_name, sender_name, messages, images, music_url, expires_at, animation_id, updated_at)
  ON public.greetings TO authenticated;

-- ---------- RLS: one clear owner-only policy per command ----------
DROP POLICY IF EXISTS "Anyone can view greetings"      ON public.greetings;
DROP POLICY IF EXISTS "Users can view own greetings"   ON public.greetings;
DROP POLICY IF EXISTS "Anyone can create greetings"    ON public.greetings;
DROP POLICY IF EXISTS "Users can create greetings"     ON public.greetings;
DROP POLICY IF EXISTS "Users can insert own greetings" ON public.greetings;
DROP POLICY IF EXISTS "Users can update own greetings" ON public.greetings;
DROP POLICY IF EXISTS "Users can delete own greetings" ON public.greetings;
DROP POLICY IF EXISTS "Owners can view own greetings"   ON public.greetings;
DROP POLICY IF EXISTS "Owners can update own greetings" ON public.greetings;
DROP POLICY IF EXISTS "Owners can delete own greetings" ON public.greetings;

CREATE POLICY "Owners can view own greetings" ON public.greetings
  FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Owners can update own greetings" ON public.greetings
  FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Owners can delete own greetings" ON public.greetings
  FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
-- (the existing service_role policies are left untouched)

-- ---------- create_greeting: validate -> insert -> charge, atomically ----------
CREATE OR REPLACE FUNCTION public.create_greeting(
  p_greeting jsonb, p_password text DEFAULT NULL, p_idempotency_key text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_uid       uuid := (select auth.uid());
  v_cost      integer;
  v_tokens    integer;
  v_balance   integer;
  v_id        text := gen_random_uuid()::text;
  v_code      text := p_greeting ->> 'short_code';
  v_expires   timestamptz;
  v_messages  text[];
  v_images    text[];
  v_existing  public.greeting_creations%ROWTYPE;
  v_pw        text := nullif(btrim(coalesce(p_password, '')), '');
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000'; END IF;
  IF p_idempotency_key IS NULL OR length(p_idempotency_key) < 8 OR length(p_idempotency_key) > 100 THEN
    RAISE EXCEPTION 'invalid_idempotency_key';
  END IF;

  -- Validate everything BEFORE touching tokens.
  IF v_code IS NULL OR v_code !~ '^[A-Za-z0-9]{4,16}$' THEN RAISE EXCEPTION 'invalid_short_code'; END IF;
  IF length(coalesce(p_greeting ->> 'title', '')) > 200
     OR length(coalesce(p_greeting ->> 'recipient_name', '')) NOT BETWEEN 1 AND 100
     OR length(coalesce(p_greeting ->> 'sender_name', '')) NOT BETWEEN 1 AND 100 THEN
    RAISE EXCEPTION 'invalid_text_fields';
  END IF;
  IF v_pw IS NOT NULL AND length(v_pw) > 100 THEN RAISE EXCEPTION 'invalid_password'; END IF;

  IF jsonb_typeof(p_greeting -> 'messages') IS DISTINCT FROM 'array'
     OR jsonb_array_length(p_greeting -> 'messages') NOT BETWEEN 1 AND 5 THEN
    RAISE EXCEPTION 'invalid_messages';
  END IF;
  SELECT array_agg(m) INTO v_messages FROM jsonb_array_elements_text(p_greeting -> 'messages') AS m;
  IF EXISTS (SELECT 1 FROM unnest(v_messages) AS m WHERE length(btrim(m)) = 0 OR length(m) > 500) THEN
    RAISE EXCEPTION 'invalid_messages';
  END IF;

  IF jsonb_typeof(coalesce(p_greeting -> 'images', '[]'::jsonb)) IS DISTINCT FROM 'array'
     OR jsonb_array_length(coalesce(p_greeting -> 'images', '[]'::jsonb)) > 5 THEN
    RAISE EXCEPTION 'invalid_images';
  END IF;
  SELECT coalesce(array_agg(i), '{}') INTO v_images FROM jsonb_array_elements_text(coalesce(p_greeting -> 'images', '[]'::jsonb)) AS i;
  IF EXISTS (SELECT 1 FROM unnest(v_images) AS i WHERE i !~ '^https://' OR length(i) > 1000) THEN
    RAISE EXCEPTION 'invalid_images';
  END IF;

  BEGIN
    v_expires := (p_greeting ->> 'expires_at')::timestamptz;
  EXCEPTION WHEN others THEN
    RAISE EXCEPTION 'invalid_expiry';
  END;
  IF v_expires IS NULL OR v_expires <= now() THEN RAISE EXCEPTION 'invalid_expiry'; END IF;

  -- Serialize this user's token operations.
  SELECT tokens INTO v_tokens FROM public.profiles WHERE id = v_uid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'profile_not_found'; END IF;

  -- Idempotent replay (checked after the lock so a racing duplicate sees the first commit).
  SELECT * INTO v_existing FROM public.greeting_creations WHERE user_id = v_uid AND idempotency_key = p_idempotency_key;
  IF FOUND THEN
    RETURN jsonb_build_object('replayed', true, 'id', v_existing.greeting_id,
      'short_code', (SELECT short_code FROM public.greetings WHERE id = v_existing.greeting_id), 'balance', v_tokens);
  END IF;

  SELECT int_value INTO v_cost FROM public.app_settings WHERE key = 'greeting_create_cost';
  IF v_cost IS NULL THEN RAISE EXCEPTION 'pricing_not_configured'; END IF;
  IF v_tokens < v_cost THEN RAISE EXCEPTION 'insufficient_tokens'; END IF;

  BEGIN
    INSERT INTO public.greetings
      (id, user_id, short_code, occasion, title, recipient_name, sender_name, messages, images, music_url,
       expires_at, share_link, is_active, views_count, animation_id, password_hash)
    VALUES
      (v_id, v_uid, v_code, p_greeting ->> 'occasion', coalesce(p_greeting ->> 'title', ''),
       p_greeting ->> 'recipient_name', p_greeting ->> 'sender_name', v_messages, v_images,
       nullif(p_greeting ->> 'music_url', ''), v_expires, p_greeting ->> 'share_link', true, 0,
       nullif(p_greeting ->> 'animation_id', ''),
       CASE WHEN v_pw IS NULL THEN NULL ELSE extensions.crypt(v_pw, extensions.gen_salt('bf', 10)) END);
  EXCEPTION WHEN unique_violation THEN
    RAISE EXCEPTION 'short_code_taken';
  END;

  v_balance := v_tokens - v_cost;
  UPDATE public.profiles SET tokens = v_balance, updated_at = now() WHERE id = v_uid;
  INSERT INTO public.token_transactions (user_id, transaction_type, amount, balance_after, greeting_ref)
  VALUES (v_uid, 'deduct', -v_cost, v_balance, v_id);
  INSERT INTO public.greeting_creations (user_id, idempotency_key, greeting_id) VALUES (v_uid, p_idempotency_key, v_id);

  RETURN jsonb_build_object('replayed', false, 'id', v_id, 'short_code', v_code, 'balance', v_balance);
END;
$$;

-- ---------- set_greeting_password: owner only; NULL/blank removes ----------
CREATE OR REPLACE FUNCTION public.set_greeting_password(p_greeting_id text, p_password text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_pw text := nullif(btrim(coalesce(p_password, '')), '');
BEGIN
  IF (select auth.uid()) IS NULL THEN RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000'; END IF;
  IF v_pw IS NOT NULL AND length(v_pw) > 100 THEN RAISE EXCEPTION 'invalid_password'; END IF;
  UPDATE public.greetings
  SET password_hash = CASE WHEN v_pw IS NULL THEN NULL ELSE extensions.crypt(v_pw, extensions.gen_salt('bf', 10)) END,
      updated_at = now()
  WHERE id = p_greeting_id AND user_id = (select auth.uid());
  IF NOT FOUND THEN RAISE EXCEPTION 'greeting_not_found'; END IF;
  RETURN TRUE;
END;
$$;

-- ---------- get_public_greeting: the ONLY way a visitor reads a greeting ----------
-- Returns content only when the greeting is live and (if protected) the password verifies.
-- Never returns password, password_hash or user_id. Wrong guesses are rate-limited per greeting
-- (8 failures / 10 minutes). Trade-off: someone can deliberately lock a protected greeting for 10 minutes.
CREATE OR REPLACE FUNCTION public.get_public_greeting(p_short_code text, p_password text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  g        public.greetings%ROWTYPE;
  att      public.greeting_password_attempts%ROWTYPE;
  v_pw     text := nullif(btrim(coalesce(p_password, '')), '');
BEGIN
  IF p_short_code IS NULL OR p_short_code !~ '^[A-Za-z0-9]{4,16}$' THEN
    RETURN jsonb_build_object('status', 'not_found');
  END IF;
  SELECT * INTO g FROM public.greetings WHERE short_code = p_short_code;
  IF NOT FOUND OR g.is_active IS NOT TRUE THEN RETURN jsonb_build_object('status', 'not_found'); END IF;
  IF g.expires_at IS NOT NULL AND g.expires_at <= now() THEN RETURN jsonb_build_object('status', 'expired'); END IF;

  IF g.password_hash IS NOT NULL THEN
    IF v_pw IS NULL THEN RETURN jsonb_build_object('status', 'password_required'); END IF;

    INSERT INTO public.greeting_password_attempts (short_code) VALUES (p_short_code) ON CONFLICT (short_code) DO NOTHING;
    SELECT * INTO att FROM public.greeting_password_attempts WHERE short_code = p_short_code FOR UPDATE;
    IF att.window_start < now() - interval '10 minutes' THEN
      UPDATE public.greeting_password_attempts SET window_start = now(), failures = 0 WHERE short_code = p_short_code;
      att.failures := 0; att.window_start := now();
    END IF;
    IF att.failures >= 8 THEN
      RETURN jsonb_build_object('status', 'locked',
        'retry_after_seconds', greatest(1, ceil(extract(epoch FROM (att.window_start + interval '10 minutes' - now())))::int));
    END IF;
    IF extensions.crypt(v_pw, g.password_hash) IS DISTINCT FROM g.password_hash THEN
      UPDATE public.greeting_password_attempts SET failures = failures + 1 WHERE short_code = p_short_code;
      RETURN jsonb_build_object('status', 'wrong_password');
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'status', 'ok',
    'greeting', to_jsonb(g) - 'password' - 'password_hash' - 'user_id'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.create_greeting(jsonb, text, text)   FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.set_greeting_password(text, text)    FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_public_greeting(text, text)      FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_greeting(jsonb, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_greeting_password(text, text)  TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_greeting(text, text)    TO anon, authenticated;
