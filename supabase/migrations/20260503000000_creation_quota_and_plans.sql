-- =====================================================================
-- PHASE 3: free daily creation, paid plans, and the order in which a creation is paid for
--
-- What pays for a NEW greeting (decided by the owner, enforced here, never in the browser):
--     1. the free daily allowance           (resets at 3:00 AM India Standard Time)
--     2. an active paid plan's allowance    (daily AND monthly limit must both have room)
--     3. 100 tokens from the purchased-token wallet   (unchanged price/wallet)
--     4. otherwise the request is refused and nothing is consumed
-- Editing a greeting never consumes anything (it is a plain UPDATE; it never touches this ledger).
-- A failed creation consumes nothing: everything happens in ONE transaction.
-- Purchased tokens are a separate wallet and are never converted, expired or invalidated by this migration.
--
-- Additive and idempotent. Plans ship EMPTY and INACTIVE: no price, limit or duration is invented. A plan
-- cannot be activated until price, duration and both limits are set (CHECK constraint).
-- =====================================================================

-- ---------- the usage "day": 03:00 IST -> 03:00 IST ----------
-- India has no daylight saving time, but the conversion goes through the tz database anyway, so the
-- result is correct for any server timezone.
CREATE OR REPLACE FUNCTION public.ist_usage_day(p_ts timestamptz)
RETURNS date LANGUAGE sql STABLE
AS $$ SELECT ((p_ts AT TIME ZONE 'Asia/Kolkata') - interval '3 hours')::date $$;

CREATE OR REPLACE FUNCTION public.next_ist_reset(p_ts timestamptz)
RETURNS timestamptz LANGUAGE sql STABLE
AS $$ SELECT ((public.ist_usage_day(p_ts) + 1)::timestamp + interval '3 hours') AT TIME ZONE 'Asia/Kolkata' $$;

-- ---------- settings (server-only; 1 is the owner's stated free allowance) ----------
INSERT INTO public.app_settings (key, int_value) VALUES ('free_daily_creations', 1) ON CONFLICT (key) DO NOTHING;

-- ---------- plans (owner-managed; inactive until fully configured) ----------
CREATE TABLE IF NOT EXISTS public.plans (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug              text NOT NULL UNIQUE,
  name              text NOT NULL,
  description       text,
  price_inr         numeric(10, 2) CHECK (price_inr IS NULL OR price_inr > 0),
  duration_days     integer CHECK (duration_days IS NULL OR duration_days BETWEEN 1 AND 3650),
  daily_creations   integer CHECK (daily_creations IS NULL OR daily_creations > 0),
  monthly_creations integer CHECK (monthly_creations IS NULL OR monthly_creations > 0),
  ad_free_days      integer NOT NULL DEFAULT 0 CHECK (ad_free_days >= 0),
  is_active         boolean NOT NULL DEFAULT false,
  created_at        timestamptz NOT NULL DEFAULT now(),
  -- a plan can only be switched on when everything a buyer is promised is actually configured
  CONSTRAINT plans_active_requires_config CHECK (
    NOT is_active OR (price_inr IS NOT NULL AND duration_days IS NOT NULL
                      AND daily_creations IS NOT NULL AND monthly_creations IS NOT NULL
                      AND monthly_creations >= daily_creations)
  )
);
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Active plans are public" ON public.plans;
CREATE POLICY "Active plans are public" ON public.plans FOR SELECT TO anon, authenticated USING (is_active);
REVOKE ALL ON public.plans FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.plans TO anon, authenticated;
GRANT ALL ON public.plans TO service_role;

-- ---------- purchased plan periods (limits are COPIED at grant time, so later edits never change a purchase) ----------
CREATE TABLE IF NOT EXISTS public.user_plans (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_id       uuid NOT NULL REFERENCES public.plans(id),
  order_id      text NOT NULL UNIQUE,                       -- one grant per verified payment
  daily_limit   integer NOT NULL CHECK (daily_limit > 0),
  monthly_limit integer NOT NULL CHECK (monthly_limit > 0),
  starts_at     timestamptz NOT NULL,
  expires_at    timestamptz NOT NULL,
  status        text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cancelled')),
  created_at    timestamptz NOT NULL DEFAULT now(),
  CHECK (expires_at > starts_at)
);
CREATE INDEX IF NOT EXISTS idx_user_plans_user_expiry ON public.user_plans (user_id, expires_at);
CREATE INDEX IF NOT EXISTS idx_user_plans_plan ON public.user_plans (plan_id);
ALTER TABLE public.user_plans ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own plans" ON public.user_plans;
CREATE POLICY "Users can view own plans" ON public.user_plans FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
REVOKE ALL ON public.user_plans FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.user_plans TO authenticated;
GRANT ALL ON public.user_plans TO service_role;

ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS plan_id uuid REFERENCES public.plans(id);
CREATE INDEX IF NOT EXISTS idx_payments_plan ON public.payments (plan_id) WHERE plan_id IS NOT NULL;

-- ad-free periods can now also come from a plan (cost 0, no token transaction)
ALTER TABLE public.ad_free_entitlements DROP CONSTRAINT IF EXISTS ad_free_entitlements_token_cost_check;
ALTER TABLE public.ad_free_entitlements ADD CONSTRAINT ad_free_entitlements_token_cost_check CHECK (token_cost >= 0);
ALTER TABLE public.ad_free_entitlements ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'tokens';

-- ---------- the creation ledger: one row per successfully created greeting ----------
-- Deliberately NOT a foreign key to greetings: deleting a greeting must never hand the allowance back.
CREATE TABLE IF NOT EXISTS public.creation_usage (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  greeting_id    text,
  source         text NOT NULL CHECK (source IN ('free', 'plan', 'tokens')),
  user_plan_id   uuid REFERENCES public.user_plans(id),
  tokens_charged integer NOT NULL DEFAULT 0 CHECK (tokens_charged >= 0),
  usage_day      date NOT NULL,
  created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_creation_usage_user_day ON public.creation_usage (user_id, usage_day, source);
CREATE INDEX IF NOT EXISTS idx_creation_usage_plan ON public.creation_usage (user_plan_id, created_at) WHERE user_plan_id IS NOT NULL;
ALTER TABLE public.creation_usage ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own creation usage" ON public.creation_usage;
CREATE POLICY "Users can view own creation usage" ON public.creation_usage FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
REVOKE ALL ON public.creation_usage FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.creation_usage TO authenticated;
GRANT ALL ON public.creation_usage TO service_role;

-- ---------- internal: how much of a plan period has been used ----------
-- Monthly allowance = 30-day blocks counted from the plan's own start (its billing period), so it renews with the plan.
CREATE OR REPLACE FUNCTION public._plan_usage(p_user_plan_id uuid, p_now timestamptz)
RETURNS TABLE (daily_limit int, monthly_limit int, daily_used int, monthly_used int, window_end timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
  up  public.user_plans%ROWTYPE;
  w0  timestamptz;
BEGIN
  SELECT * INTO up FROM public.user_plans WHERE id = p_user_plan_id;
  w0 := up.starts_at + (floor(extract(epoch FROM (p_now - up.starts_at)) / (30 * 86400))::int) * interval '30 days';
  RETURN QUERY SELECT
    up.daily_limit, up.monthly_limit,
    (SELECT count(*)::int FROM public.creation_usage u
       WHERE u.user_plan_id = up.id AND u.source = 'plan' AND u.usage_day = public.ist_usage_day(p_now)),
    (SELECT count(*)::int FROM public.creation_usage u
       WHERE u.user_plan_id = up.id AND u.source = 'plan' AND u.created_at >= w0),
    w0 + interval '30 days';
END;
$$;
REVOKE ALL ON FUNCTION public._plan_usage(uuid, timestamptz) FROM PUBLIC, anon, authenticated;

-- ---------- get_creation_quota: what the UI shows (read-only; create_greeting re-decides atomically) ----------
CREATE OR REPLACE FUNCTION public.get_creation_quota()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid        uuid := (select auth.uid());
  v_now        timestamptz := now();
  v_day        date := public.ist_usage_day(now());
  v_free_limit int  := coalesce((SELECT int_value FROM public.app_settings WHERE key = 'free_daily_creations'), 0);
  v_free_used  int;
  v_cost       int  := (SELECT int_value FROM public.app_settings WHERE key = 'greeting_create_cost');
  v_tokens     int;
  v_plan       jsonb := NULL;
  v_next       text;
  up           public.user_plans%ROWTYPE;
  pu           record;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000'; END IF;
  SELECT tokens INTO v_tokens FROM public.profiles WHERE id = v_uid;
  SELECT count(*)::int INTO v_free_used FROM public.creation_usage WHERE user_id = v_uid AND source = 'free' AND usage_day = v_day;

  -- the plan that would be used next: soonest-expiring plan that still has room today AND this month
  FOR up IN SELECT * FROM public.user_plans WHERE user_id = v_uid AND status = 'active' AND starts_at <= v_now AND expires_at > v_now ORDER BY expires_at, created_at LOOP
    SELECT * INTO pu FROM public._plan_usage(up.id, v_now);
    IF pu.daily_used < pu.daily_limit AND pu.monthly_used < pu.monthly_limit THEN
      v_plan := jsonb_build_object('plan_id', (SELECT plan_id FROM public.user_plans WHERE id = up.id),
        'name', (SELECT p.name FROM public.plans p WHERE p.id = up.plan_id),
        'daily_limit', pu.daily_limit, 'daily_used', pu.daily_used,
        'monthly_limit', pu.monthly_limit, 'monthly_used', pu.monthly_used,
        'expires_at', up.expires_at, 'monthly_resets_at', pu.window_end);
      EXIT;
    END IF;
  END LOOP;

  v_next := CASE
    WHEN v_free_used < v_free_limit THEN 'free'
    WHEN v_plan IS NOT NULL THEN 'plan'
    WHEN v_tokens >= v_cost THEN 'tokens'
    ELSE 'none' END;

  RETURN jsonb_build_object(
    'server_now', v_now,
    'free', jsonb_build_object('limit', v_free_limit, 'used', v_free_used, 'remaining', greatest(v_free_limit - v_free_used, 0)),
    'plan', v_plan,
    'tokens', jsonb_build_object('balance', v_tokens, 'cost', v_cost),
    'next_source', v_next,
    'can_create', v_next <> 'none',
    'next_reset_at', public.next_ist_reset(v_now)
  );
END;
$$;

-- ---------- create_greeting v2: same validation and atomicity as before + the consumption order ----------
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

  RETURN jsonb_build_object('replayed', false, 'id', v_id, 'short_code', v_code, 'balance', v_balance,
                            'source', v_source, 'tokens_charged', v_charged);
END;
$$;

-- ---------- grant_plan_for_order: backend only, after a VERIFIED payment ----------
CREATE OR REPLACE FUNCTION public.grant_plan_for_order(p_order_id text, p_user_id uuid, p_amount numeric)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  pay      public.payments%ROWTYPE;
  pl       public.plans%ROWTYPE;
  v_exp    timestamptz;
  v_latest timestamptz;
  v_start  timestamptz;
BEGIN
  PERFORM 1 FROM public.profiles WHERE id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'User not found'; END IF;

  SELECT * INTO pay FROM public.payments WHERE order_id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'order_not_found'; END IF;
  IF pay.user_id IS DISTINCT FROM p_user_id THEN RAISE EXCEPTION 'order_owner_mismatch'; END IF;
  IF pay.plan_id IS NULL THEN RAISE EXCEPTION 'order_not_a_plan'; END IF;
  IF pay.payment_status = 'success' THEN
    RETURN jsonb_build_object('granted', false);
  END IF;
  IF p_amount IS DISTINCT FROM pay.amount THEN RAISE EXCEPTION 'amount_mismatch'; END IF;

  -- A paid order is honoured even if the plan was switched off after checkout began.
  SELECT * INTO pl FROM public.plans WHERE id = pay.plan_id;
  IF pl.duration_days IS NULL OR pl.daily_creations IS NULL OR pl.monthly_creations IS NULL THEN
    RAISE EXCEPTION 'plan_not_configured';
  END IF;

  v_exp := now() + make_interval(secs => pl.duration_days::double precision * 86400);
  INSERT INTO public.user_plans (user_id, plan_id, order_id, daily_limit, monthly_limit, starts_at, expires_at)
  VALUES (p_user_id, pl.id, p_order_id, pl.daily_creations, pl.monthly_creations, now(), v_exp);

  IF pl.ad_free_days > 0 THEN
    SELECT max(expires_at) INTO v_latest FROM public.ad_free_entitlements WHERE user_id = p_user_id AND status = 'active';
    v_start := greatest(now(), coalesce(v_latest, now()));
    INSERT INTO public.ad_free_entitlements (user_id, idempotency_key, token_cost, duration_days, starts_at, expires_at, status, source)
    VALUES (p_user_id, 'plan:' || p_order_id, 0, pl.ad_free_days, v_start,
            v_start + make_interval(secs => pl.ad_free_days::double precision * 86400), 'active', 'plan');
  END IF;

  UPDATE public.payments SET payment_status = 'success', verified_at = now() WHERE order_id = p_order_id;
  RETURN jsonb_build_object('granted', true, 'plan', pl.name, 'expires_at', v_exp);
END;
$$;

REVOKE ALL ON FUNCTION public.create_greeting(jsonb, text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_creation_quota()               FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.grant_plan_for_order(text, uuid, numeric) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_greeting(jsonb, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_creation_quota()               TO authenticated;
GRANT EXECUTE ON FUNCTION public.grant_plan_for_order(text, uuid, numeric) TO service_role;
GRANT EXECUTE ON FUNCTION public.ist_usage_day(timestamptz), public.next_ist_reset(timestamptz) TO authenticated;
