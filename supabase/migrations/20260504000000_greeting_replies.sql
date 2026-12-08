-- =====================================================================
-- SEND A GREETING BACK: reply relation + privacy-minimal funnel analytics
--
--  * greetings.reply_to_greeting_id : an OPAQUE relation "this greeting answers that one". It never exposes the
--    original's owner, and creating a reply never reads or writes the original row. The client can only name the
--    original by its PUBLIC share code; the server resolves it. Not selectable/updatable through the API.
--  * reply_events : impression / click / started / completed. No user id, IP, user agent or email is stored; only a
--    random per-session token (to de-duplicate) and the original greeting id. 'completed' is written ONLY by
--    create_greeting, inside the creation transaction, so failed creations can never be counted.
--  * reply_funnel_daily : the funnel and conversion rates (service role / SQL editor only).
--
-- The quota/consumption logic in create_greeting is byte-for-byte the previous version except for the lines that
-- resolve and store the relation (see the diff in docs/SEND_GREETING_BACK.md). Additive and idempotent.
-- =====================================================================

ALTER TABLE public.greetings ADD COLUMN IF NOT EXISTS reply_to_greeting_id text;
CREATE INDEX IF NOT EXISTS idx_greetings_reply_to ON public.greetings (reply_to_greeting_id) WHERE reply_to_greeting_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.reply_events (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event                text NOT NULL CHECK (event IN ('impression', 'click', 'started', 'completed')),
  original_greeting_id text NOT NULL,
  visitor              text CHECK (visitor IS NULL OR visitor ~ '^[A-Za-z0-9_-]{8,64}$'),
  placement            text CHECK (placement IS NULL OR placement IN ('celebration', 'thankyou')),
  created_at           timestamptz NOT NULL DEFAULT now()
);
-- Deliberately no foreign key: analytics history must survive a deleted greeting.
CREATE INDEX IF NOT EXISTS idx_reply_events_event_time ON public.reply_events (event, created_at);
CREATE INDEX IF NOT EXISTS idx_reply_events_visitor ON public.reply_events (visitor, created_at) WHERE visitor IS NOT NULL;
ALTER TABLE public.reply_events ENABLE ROW LEVEL SECURITY;       -- no policies: invisible to every API role
REVOKE ALL ON public.reply_events FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.reply_events TO service_role;

-- ---------- record_reply_event: the only way the browser reports a funnel step ----------
-- Accepts impression / click / started ONLY. Ignores anything that does not name a live greeting, and throttles
-- repeats (same visitor+event+greeting within 10 minutes, and 60 events per visitor per hour).
CREATE OR REPLACE FUNCTION public.record_reply_event(
  p_event text, p_short_code text, p_visitor text, p_placement text DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_id text;
BEGIN
  IF p_event IS NULL OR p_event NOT IN ('impression', 'click', 'started') THEN RETURN FALSE; END IF;
  IF p_short_code IS NULL OR p_short_code !~ '^[A-Za-z0-9]{4,16}$' THEN RETURN FALSE; END IF;
  IF p_visitor IS NULL OR p_visitor !~ '^[A-Za-z0-9_-]{8,64}$' THEN RETURN FALSE; END IF;

  SELECT id INTO v_id FROM public.greetings
  WHERE short_code = p_short_code AND is_active IS TRUE AND (expires_at IS NULL OR expires_at > now());
  IF v_id IS NULL THEN RETURN FALSE; END IF;

  IF EXISTS (SELECT 1 FROM public.reply_events
             WHERE visitor = p_visitor AND event = p_event AND original_greeting_id = v_id
               AND created_at > now() - interval '10 minutes') THEN RETURN FALSE; END IF;
  IF (SELECT count(*) FROM public.reply_events WHERE visitor = p_visitor AND created_at > now() - interval '1 hour') >= 60 THEN
    RETURN FALSE;
  END IF;

  INSERT INTO public.reply_events (event, original_greeting_id, visitor, placement)
  VALUES (p_event, v_id, p_visitor, CASE WHEN p_placement IN ('celebration', 'thankyou') THEN p_placement END);
  RETURN TRUE;
END;
$$;
REVOKE ALL ON FUNCTION public.record_reply_event(text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_reply_event(text, text, text, text) TO anon, authenticated;

-- ---------- funnel + conversion (IST days, matching the quota day boundary at 3:00 AM would be confusing; plain IST dates) ----------
CREATE OR REPLACE VIEW public.reply_funnel_daily WITH (security_invoker = true) AS
SELECT
  (created_at AT TIME ZONE 'Asia/Kolkata')::date                                   AS day,
  count(*) FILTER (WHERE event = 'impression')                                      AS impressions,
  count(*) FILTER (WHERE event = 'click')                                           AS clicks,
  count(*) FILTER (WHERE event = 'started')                                         AS started,
  count(*) FILTER (WHERE event = 'completed')                                       AS completed,
  round(100.0 * count(*) FILTER (WHERE event = 'click')
        / nullif(count(*) FILTER (WHERE event = 'impression'), 0), 1)               AS click_through_pct,
  round(100.0 * count(*) FILTER (WHERE event = 'completed')
        / nullif(count(*) FILTER (WHERE event = 'click'), 0), 1)                    AS click_to_completed_pct
FROM public.reply_events
GROUP BY 1
ORDER BY 1 DESC;
REVOKE ALL ON public.reply_funnel_daily FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.reply_funnel_daily TO service_role;

-- ---------- get_public_greeting: also hide the internal reply relation ----------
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
    'greeting', to_jsonb(g) - 'password' - 'password_hash' - 'user_id' - 'reply_to_greeting_id'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_public_greeting(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_greeting(text, text) TO anon, authenticated;

-- ---------- create_greeting v3 (quota logic unchanged; adds the reply relation + trusted 'completed' event) ----------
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
  v_now       timestamptz := now();
  v_day       date := public.ist_usage_day(now());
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
  v_free_lim  integer;
  v_free_used integer;
  v_source    text;
  v_plan_id   uuid := NULL;
  v_charged   integer := 0;
  up          public.user_plans%ROWTYPE;
  pu          record;
  v_reply_code text := nullif(btrim(coalesce(p_greeting ->> 'reply_to', '')), '');
  v_orig      text := NULL;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000'; END IF;
  IF p_idempotency_key IS NULL OR length(p_idempotency_key) < 8 OR length(p_idempotency_key) > 100 THEN
    RAISE EXCEPTION 'invalid_idempotency_key';
  END IF;

  -- Validate everything BEFORE consuming anything.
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

  -- Serialize ALL of this user's allowance and token decisions (concurrent requests queue here).
  SELECT tokens INTO v_tokens FROM public.profiles WHERE id = v_uid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'profile_not_found'; END IF;

  -- Idempotent replay (checked after the lock so a racing duplicate sees the first commit).
  SELECT * INTO v_existing FROM public.greeting_creations WHERE user_id = v_uid AND idempotency_key = p_idempotency_key;
  IF FOUND THEN
    RETURN jsonb_build_object('replayed', true, 'id', v_existing.greeting_id,
      'short_code', (SELECT short_code FROM public.greetings WHERE id = v_existing.greeting_id), 'balance', v_tokens,
      'source', (SELECT source FROM public.creation_usage WHERE greeting_id = v_existing.greeting_id LIMIT 1));
  END IF;

  -- ---- who pays? free -> plan -> tokens -> refuse ----
  v_free_lim := coalesce((SELECT int_value FROM public.app_settings WHERE key = 'free_daily_creations'), 0);
  SELECT count(*)::int INTO v_free_used FROM public.creation_usage WHERE user_id = v_uid AND source = 'free' AND usage_day = v_day;

  IF v_free_used < v_free_lim THEN
    v_source := 'free';
  ELSE
    FOR up IN SELECT * FROM public.user_plans WHERE user_id = v_uid AND status = 'active' AND starts_at <= v_now AND expires_at > v_now ORDER BY expires_at, created_at LOOP
      SELECT * INTO pu FROM public._plan_usage(up.id, v_now);
      IF pu.daily_used < pu.daily_limit AND pu.monthly_used < pu.monthly_limit THEN
        v_source := 'plan'; v_plan_id := up.id; EXIT;
      END IF;
    END LOOP;
    IF v_source IS NULL THEN
      SELECT int_value INTO v_cost FROM public.app_settings WHERE key = 'greeting_create_cost';
      IF v_cost IS NULL THEN RAISE EXCEPTION 'pricing_not_configured'; END IF;
      IF v_tokens < v_cost THEN RAISE EXCEPTION 'insufficient_tokens'; END IF;
      v_source := 'tokens'; v_charged := v_cost;
    END IF;
  END IF;

  -- Reply relation: the client may only name the original by its PUBLIC share code. It is resolved here; an unknown,
  -- inactive or expired code is simply ignored (the creation proceeds as a normal greeting).
  IF v_reply_code IS NOT NULL AND v_reply_code ~ '^[A-Za-z0-9]{4,16}$' THEN
    SELECT id INTO v_orig FROM public.greetings
    WHERE short_code = v_reply_code AND is_active IS TRUE AND (expires_at IS NULL OR expires_at > now());
  END IF;

  BEGIN
    INSERT INTO public.greetings
      (id, user_id, short_code, occasion, title, recipient_name, sender_name, messages, images, music_url,
       expires_at, share_link, is_active, views_count, animation_id, password_hash, reply_to_greeting_id)
    VALUES
      (v_id, v_uid, v_code, p_greeting ->> 'occasion', coalesce(p_greeting ->> 'title', ''),
       p_greeting ->> 'recipient_name', p_greeting ->> 'sender_name', v_messages, v_images,
       nullif(p_greeting ->> 'music_url', ''), v_expires, p_greeting ->> 'share_link', true, 0,
       nullif(p_greeting ->> 'animation_id', ''),
       CASE WHEN v_pw IS NULL THEN NULL ELSE extensions.crypt(v_pw, extensions.gen_salt('bf', 10)) END,
       v_orig);
  EXCEPTION WHEN unique_violation THEN
    RAISE EXCEPTION 'short_code_taken';
  END;

  v_balance := v_tokens;
  IF v_charged > 0 THEN
    v_balance := v_tokens - v_charged;
    UPDATE public.profiles SET tokens = v_balance, updated_at = now() WHERE id = v_uid;
    INSERT INTO public.token_transactions (user_id, transaction_type, amount, balance_after, greeting_ref)
    VALUES (v_uid, 'deduct', -v_charged, v_balance, v_id);
  END IF;

  INSERT INTO public.creation_usage (user_id, greeting_id, source, user_plan_id, tokens_charged, usage_day)
  VALUES (v_uid, v_id, v_source, v_plan_id, v_charged, v_day);
  INSERT INTO public.greeting_creations (user_id, idempotency_key, greeting_id) VALUES (v_uid, p_idempotency_key, v_id);
  IF v_orig IS NOT NULL THEN
    INSERT INTO public.reply_events (event, original_greeting_id) VALUES ('completed', v_orig);
  END IF;

  RETURN jsonb_build_object('replayed', false, 'id', v_id, 'short_code', v_code, 'balance', v_balance,
                            'source', v_source, 'tokens_charged', v_charged);
END;
$$;
REVOKE ALL ON FUNCTION public.create_greeting(jsonb, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_greeting(jsonb, text, text) TO authenticated;
