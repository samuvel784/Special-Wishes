-- =====================================================================
-- Least privilege (findings from the Supabase security review, each verified by tests/db)
--   * greeting_dashboard_summary is a VIEW. Views run with their owner's rights and bypass RLS on the tables
--     underneath unless security_invoker is set. anon had full privileges on it.
--   * anon held write privileges on several tables (RLS was the only barrier). anon now gets exactly one
--     table privilege: INSERT into greeting_views (recording a view).
--   * Trigger functions were executable through the API.
--   * Three SECURITY DEFINER functions had no pinned search_path.
-- Idempotent. Nothing is deleted.
-- =====================================================================

-- 1) the view enforces the CALLER's RLS (Postgres 15+; skipped silently on older versions)
DO $$
BEGIN
  IF to_regclass('public.greeting_dashboard_summary') IS NOT NULL
     AND current_setting('server_version_num')::int >= 150000 THEN
    ALTER VIEW public.greeting_dashboard_summary SET (security_invoker = true);
  END IF;
END $$;

-- 2) anon: nothing, except recording a view
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
GRANT INSERT ON public.greeting_views TO anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon;     -- future tables too

-- 3) authenticated: no structural privileges through the API; no direct writes where the app never writes
REVOKE TRUNCATE, REFERENCES, TRIGGER ON ALL TABLES IN SCHEMA public FROM authenticated;
REVOKE INSERT, DELETE ON public.profiles FROM authenticated;   -- profiles are created by the auth trigger
DO $$
BEGIN
  IF to_regclass('public.greeting_dashboard_summary') IS NOT NULL THEN
    REVOKE ALL ON public.greeting_dashboard_summary FROM authenticated;
    GRANT SELECT ON public.greeting_dashboard_summary TO authenticated;
  END IF;
END $$;

-- 4) trigger functions are not API endpoints
DO $$
DECLARE f text;
BEGIN
  FOREACH f IN ARRAY ARRAY['handle_new_user()', 'increment_greetings_count()', 'update_updated_at_column()'] LOOP
    IF to_regprocedure('public.' || f) IS NOT NULL THEN
      EXECUTE format('REVOKE EXECUTE ON FUNCTION public.%s FROM PUBLIC, anon, authenticated', f);
    END IF;
  END LOOP;
END $$;

-- 5) pin search_path on SECURITY DEFINER functions that lacked it
DO $$
DECLARE f text;
BEGIN
  FOREACH f IN ARRAY ARRAY['handle_new_user()', 'increment_greetings_count()', 'increment_greeting_views(text)'] LOOP
    IF to_regprocedure('public.' || f) IS NOT NULL THEN
      EXECUTE format('ALTER FUNCTION public.%s SET search_path = public, pg_temp', f);
    END IF;
  END LOOP;
END $$;
