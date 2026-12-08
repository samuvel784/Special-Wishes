-- =====================================================================
-- TOKEN SECURITY HARDENING  (review before applying; idempotent; no data is deleted)
--
-- Audit findings this fixes (each reproduced against a real Postgres in tests/db):
--   1. Any signed-in user could `UPDATE profiles SET tokens = <anything>` on their own row.
--   2. deduct_tokens_secure() accepted NEGATIVE amounts (mints tokens) and ANY user id
--      (spend another user's tokens), and was callable by anon.
--   3. add_tokens_after_payment() was executable by anon/authenticated (Supabase grants EXECUTE
--      on new public functions broadly), i.e. anyone could credit themselves tokens.
--   4. get_user_tokens() let anyone read any user's balance.
--   5. Payment crediting was check-then-act (race: double credit) and not bound to an owner.
--
-- NOTE: the frontend calls deduct_tokens_secure with named args (p_user_id, p_amount), but the
-- repository's original migration defined (user_id, amount_to_deduct). The function is recreated
-- here with the parameter names the app actually uses, so both a fresh install and the live
-- database end up consistent. Same argument types, same boolean result.
-- =====================================================================

-- ---------- 1. Users may only edit harmless profile fields ----------
REVOKE UPDATE ON public.profiles FROM anon, authenticated;
GRANT  UPDATE (full_name, avatar_url) ON public.profiles TO authenticated;

-- Ledger-type tables are written by SECURITY DEFINER functions / service role only.
REVOKE INSERT, UPDATE, DELETE ON public.token_transactions FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.payments           FROM anon, authenticated;

-- ---------- 2. deduct_tokens_secure: self only, positive amounts only ----------
DROP FUNCTION IF EXISTS public.deduct_tokens_secure(uuid, integer);
CREATE FUNCTION public.deduct_tokens_secure(p_user_id uuid, p_amount integer)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_tokens      integer;
  v_new_balance integer;
BEGIN
  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'invalid_amount';
  END IF;
  -- auth.role() is deprecated; ownership is enforced by uid. Nothing in the app calls this as service_role.
  IF (select auth.uid()) IS DISTINCT FROM p_user_id THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;

  SELECT tokens INTO v_tokens FROM public.profiles WHERE id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'User not found';
  END IF;
  IF v_tokens < p_amount THEN
    RETURN FALSE;
  END IF;

  v_new_balance := v_tokens - p_amount;
  UPDATE public.profiles SET tokens = v_new_balance, updated_at = now() WHERE id = p_user_id;
  INSERT INTO public.token_transactions (user_id, transaction_type, amount, balance_after)
  VALUES (p_user_id, 'deduct', -p_amount, v_new_balance);
  RETURN TRUE;
END;
$$;
REVOKE ALL ON FUNCTION public.deduct_tokens_secure(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.deduct_tokens_secure(uuid, integer) TO authenticated, service_role;

-- ---------- 3. add_tokens_after_payment: backend (service_role) only ----------
CREATE OR REPLACE FUNCTION public.add_tokens_after_payment(
  p_user_id uuid, p_tokens integer, p_order_id text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_tokens      integer;
  v_new_balance integer;
BEGIN
  IF p_tokens IS NULL OR p_tokens <= 0 THEN
    RAISE EXCEPTION 'invalid_tokens';
  END IF;

  SELECT tokens INTO v_tokens FROM public.profiles WHERE id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'User not found';
  END IF;

  v_new_balance := v_tokens + p_tokens;
  UPDATE public.profiles
  SET tokens = v_new_balance,
      last_payment_id = p_order_id,
      subscription_active = TRUE,
      subscription_started_at = COALESCE(subscription_started_at, now()),
      updated_at = now()
  WHERE id = p_user_id;

  INSERT INTO public.token_transactions (user_id, transaction_type, amount, balance_after, order_id)
  VALUES (p_user_id, 'purchase', p_tokens, v_new_balance, p_order_id);
  RETURN TRUE;
END;
$$;
REVOKE ALL ON FUNCTION public.add_tokens_after_payment(uuid, integer, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.add_tokens_after_payment(uuid, integer, text) TO service_role;

-- ---------- 4. get_user_tokens: self only ----------
CREATE OR REPLACE FUNCTION public.get_user_tokens(p_user_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_tokens integer;
BEGIN
  -- auth.role() is deprecated; ownership is enforced by uid. Nothing in the app calls this as service_role.
  IF (select auth.uid()) IS DISTINCT FROM p_user_id THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  SELECT tokens INTO v_tokens FROM public.profiles WHERE id = p_user_id;
  RETURN COALESCE(v_tokens, 0);
END;
$$;
REVOKE ALL ON FUNCTION public.get_user_tokens(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_user_tokens(uuid) TO authenticated, service_role;

-- ---------- 5. Atomic, idempotent, owner-bound payment credit (webhook + verify share this) ----------
-- Crediting is decided by ONE row transition (pending/absent -> success) taken under the user's
-- profile lock, so a webhook and a browser verify racing for the same order credit exactly once.
CREATE OR REPLACE FUNCTION public.credit_tokens_for_order(
  p_order_id text, p_user_id uuid, p_tokens integer, p_amount numeric
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_owner   uuid;
  v_status  text;
  v_found   boolean;
  v_balance integer;
BEGIN
  IF p_order_id IS NULL OR length(p_order_id) = 0 THEN
    RAISE EXCEPTION 'invalid_order';
  END IF;
  IF p_tokens IS NULL OR p_tokens <= 0 THEN
    RAISE EXCEPTION 'invalid_tokens';
  END IF;

  PERFORM 1 FROM public.profiles WHERE id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'User not found';
  END IF;

  SELECT user_id, payment_status INTO v_owner, v_status
  FROM public.payments WHERE order_id = p_order_id FOR UPDATE;
  v_found := FOUND;

  IF v_found AND v_owner IS DISTINCT FROM p_user_id THEN
    RAISE EXCEPTION 'order_owner_mismatch';
  END IF;

  IF v_found AND v_status = 'success' THEN
    SELECT tokens INTO v_balance FROM public.profiles WHERE id = p_user_id;
    RETURN jsonb_build_object('credited', false, 'balance', v_balance);
  END IF;

  IF v_found THEN
    UPDATE public.payments
    SET payment_status = 'success', amount = p_amount, tokens_purchased = p_tokens, verified_at = now()
    WHERE order_id = p_order_id;
  ELSE
    INSERT INTO public.payments (user_id, order_id, amount, tokens_purchased, payment_status, payment_gateway, verified_at)
    VALUES (p_user_id, p_order_id, p_amount, p_tokens, 'success', 'cashfree', now());
  END IF;

  PERFORM public.add_tokens_after_payment(p_user_id, p_tokens, p_order_id);
  SELECT tokens INTO v_balance FROM public.profiles WHERE id = p_user_id;
  RETURN jsonb_build_object('credited', true, 'balance', v_balance);
END;
$$;
REVOKE ALL ON FUNCTION public.credit_tokens_for_order(text, uuid, integer, numeric) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.credit_tokens_for_order(text, uuid, integer, numeric) TO service_role;
