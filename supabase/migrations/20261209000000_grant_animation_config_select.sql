-- The 20260502000000 migration granted SELECT only on the columns that existed at that time.
-- `animation_config` was added later (20260505000000), so owners could not read it: PostgREST
-- returned 403 for the dashboard/edit queries. Grant the missing column explicitly.
--
-- Additive and idempotent: GRANT can be re-run safely.

GRANT SELECT (animation_config) ON public.greetings TO authenticated;
