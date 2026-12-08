-- Owner-approved creation plan catalogue.
-- Four plans share one structure: same duration, daily allowance, monthly allowance and ad-free days.
-- Ad-free days always match the paid duration, and the plan's ad-free entitlement is granted by
-- grant_plan_for_order() after a verified payment (see 20260503000000_creation_quota_and_plans.sql).
--
-- Idempotent: keyed on slug, so re-running updates the offer instead of creating duplicates.
-- Prices are in INR and are charged once; these plans do not auto-renew.

insert into public.plans
  (slug, name, description, price_inr, duration_days, daily_creations, monthly_creations, ad_free_days, is_active)
values
  ('day-pass',  '1-Day Pass','Try it with a single greeting',      10.00,   1,   1,  1,   1,   true),
  ('weekly',    'Weekly',    'Perfect for one celebration this week', 59.00,   7,   3,  21,  7,   true),
  ('monthly',   'Monthly',   'Best for regular senders',              199.00,  30,  5,  100, 30,  true),
  ('quarterly', 'Quarterly', 'Save more across the whole season',     499.00,  90,  8,  250, 90,  true),
  ('yearly',    'Yearly',    'Our best value for a full year',        1499.00, 365, 12, 500, 365, true)
on conflict (slug) do update set
  name              = excluded.name,
  description       = excluded.description,
  price_inr         = excluded.price_inr,
  duration_days     = excluded.duration_days,
  daily_creations   = excluded.daily_creations,
  monthly_creations = excluded.monthly_creations,
  ad_free_days      = excluded.ad_free_days,
  is_active         = excluded.is_active;
