-- =====================================================================
-- Temporary ad-free access, paid for with EXISTING tokens.
--   * Token cost and duration live in a server-only config row and are
--     intentionally UNSET (NULL) until the owner configures them.
--   * Redemption is one atomic RPC (auth.uid() only; nothing trusted from the client).
--   * Every redemption is an auditable row linked to its token_transactions row.
-- Additive and idempotent. Does not touch Cashfree or existing balances.
-- =====================================================================

-- ---------- server-only configuration (single row) ----------
CREATE TABLE IF NOT EXISTS public.ad_free_config (
  id            smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  token_cost    integer  CHECK (token_cost IS NULL OR token_cost > 0),
  duration_days integer  CHECK (duration_days IS NULL OR duration_days BETWEEN 1 AND 3650),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.ad_free_config (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.ad_free_config ENABLE ROW LEVEL SECURITY;  -- no policies: invisible to clients
REVOKE ALL ON public.ad_free_config FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.ad_free_config TO service_role;

COMMENT ON TABLE public.ad_free_config IS
  'Owner-managed. Leave token_cost/duration_days NULL to keep ad-free redemption disabled. Set via SQL editor or service role only.';

-- ---------- entitlements (one row per redemption; UTC timestamptz) ----------
CREATE TABLE IF NOT EXISTS public.ad_free_entitlements (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id              uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  token_transaction_id uuid REFERENCES public.token_transactions(id),
  idempotency_key      text NOT NULL,
  token_cost           integer NOT NULL CHECK (token_cost > 0),
  duration_days        integer NOT NULL CHECK (duration_days > 0),
  starts_at            timestamptz NOT NULL,
  expires_at           timestamptz NOT NULL,
  status               text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked')),
  created_at           timestamptz NOT NULL DEFAULT now(),
  CHECK (expires_at > starts_at),
  UNIQUE (user_id, idempotency_key)
);
CREATE INDEX IF NOT EXISTS idx_ad_free_entitlements_user_expiry
  ON public.ad_free_entitlements (user_id, expires_at DESC);

-- Postgres does not index foreign keys automatically.
CREATE INDEX IF NOT EXISTS idx_ad_free_entitlements_token_tx
  ON public.ad_free_entitlements (token_transaction_id) WHERE token_transaction_id IS NOT NULL;

ALTER TABLE public.ad_free_entitlements ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own ad-free entitlements" ON public.ad_free_entitlements;
CREATE POLICY "Users can view own ad-free entitlements"
  ON public.ad_free_entitlements FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

REVOKE ALL ON public.ad_free_entitlements FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.ad_free_entitlements TO authenticated;   -- read-only for users
GRANT ALL ON public.ad_free_entitlements TO service_role;

-- ---------- status (what the UI and the ad gate read) ----------
CREATE OR REPLACE FUNCTION public.get_ad_free_status()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid    uuid := auth.uid();
  v_now    timestamptz := now();
  v_cost   integer;
  v_days   integer;
  v_active boolean;
  v_exp    timestamptz;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('authenticated', false, 'active', false, 'server_now', v_now);
  END IF;

  SELECT token_cost, duration_days INTO v_cost, v_days
  FROM public.ad_free_config WHERE id = 1;

  SELECT coalesce(bool_or(starts_at <= v_now AND expires_at > v_now), false),
         max(expires_at) FILTER (WHERE expires_at > v_now)
  INTO v_active, v_exp
  FROM public.ad_free_entitlements
  WHERE user_id = v_uid AND status = 'active';

  RETURN jsonb_build_object(
    'authenticated',     true,
    'active',            v_active,
    'expires_at',        CASE WHEN v_active THEN v_exp ELSE NULL END,
    'seconds_remaining', CASE WHEN v_active THEN floor(extract(epoch FROM (v_exp - v_now))) ELSE 0 END,
    'server_now',        v_now,
    'configured',        (v_cost IS NOT NULL AND v_days IS NOT NULL),
    'token_cost',        v_cost,
    'duration_days',     v_days
  );
END;
$$;

-- ---------- redemption ----------
CREATE OR REPLACE FUNCTION public.redeem_ad_free(p_idempotency_key text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid         uuid := auth.uid();
  v_tokens      integer;
  v_cost        integer;
  v_days        integer;
  v_new_balance integer;
  v_existing    public.ad_free_entitlements%ROWTYPE;
  v_tx          uuid;
  v_latest      timestamptz;
  v_starts      timestamptz;
  v_expires     timestamptz;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '28000';
  END IF;
  IF p_idempotency_key IS NULL OR length(p_idempotency_key) < 8 OR length(p_idempotency_key) > 100 THEN
    RAISE EXCEPTION 'invalid_idempotency_key';
  END IF;

  -- 1) Serialize every token operation for this user (blocks concurrent redemptions).
  SELECT tokens INTO v_tokens FROM public.profiles WHERE id = v_uid FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'profile_not_found';
  END IF;

  -- 2) Idempotent replay. Checked AFTER the lock so a duplicate that was waiting sees the first commit.
  SELECT * INTO v_existing
  FROM public.ad_free_entitlements
  WHERE user_id = v_uid AND idempotency_key = p_idempotency_key;
  IF FOUND THEN
    SELECT max(expires_at) INTO v_latest
    FROM public.ad_free_entitlements WHERE user_id = v_uid AND status = 'active';
    RETURN jsonb_build_object(
      'replayed', true, 'balance', v_tokens,
      'starts_at', v_existing.starts_at, 'expires_at', v_latest,
      'token_cost', v_existing.token_cost, 'duration_days', v_existing.duration_days);
  END IF;

  -- 3) Cost and duration come ONLY from the server-side config.
  SELECT token_cost, duration_days INTO v_cost, v_days FROM public.ad_free_config WHERE id = 1;
  IF v_cost IS NULL OR v_days IS NULL OR v_cost <= 0 OR v_days <= 0 THEN
    RAISE EXCEPTION 'ad_free_not_configured';
  END IF;
  IF v_tokens < v_cost THEN
    RAISE EXCEPTION 'insufficient_tokens';
  END IF;

  -- 4) Deduct + ledger.
  v_new_balance := v_tokens - v_cost;
  UPDATE public.profiles SET tokens = v_new_balance, updated_at = now() WHERE id = v_uid;
  INSERT INTO public.token_transactions (user_id, transaction_type, amount, balance_after)
  VALUES (v_uid, 'deduct', -v_cost, v_new_balance)
  RETURNING id INTO v_tx;

  -- 5) Extend from the later of now() and the current expiry; never shortens.
  SELECT max(expires_at) INTO v_latest
  FROM public.ad_free_entitlements WHERE user_id = v_uid AND status = 'active';
  v_starts  := greatest(now(), coalesce(v_latest, now()));
  v_expires := v_starts + make_interval(secs => v_days::double precision * 86400);

  INSERT INTO public.ad_free_entitlements
    (user_id, token_transaction_id, idempotency_key, token_cost, duration_days, starts_at, expires_at, status)
  VALUES
    (v_uid, v_tx, p_idempotency_key, v_cost, v_days, v_starts, v_expires, 'active');

  RETURN jsonb_build_object(
    'replayed', false, 'balance', v_new_balance,
    'starts_at', v_starts, 'expires_at', v_expires,
    'token_cost', v_cost, 'duration_days', v_days);
END;
$$;

REVOKE ALL ON FUNCTION public.get_ad_free_status()      FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.redeem_ad_free(text)      FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_ad_free_status()   TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.redeem_ad_free(text)   TO authenticated, service_role;
