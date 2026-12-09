# Special Wishes upgrade: deployment & configuration

## 1. Apply database migrations (in this order, once)
Apply from the Supabase SQL editor or `supabase db push`. All are idempotent and non-destructive.

1. `20260501000000_greeting_animation_id.sql` : adds `greetings.animation_id` (+ allow-list CHECK). Existing rows stay NULL = previous design.
2. `20260501000100_ad_free_entitlements.sql` : `ad_free_config`, `ad_free_entitlements`, RPCs `get_ad_free_status`, `redeem_ad_free`.
4. `20260502000000_secure_greeting_save_and_passwords.sql` : **review first, this changes how greetings are read and saved.** Atomic charge-on-success `create_greeting`, bcrypt passwords, `get_public_greeting`, owner-only greetings access. Existing plaintext passwords are hashed (backfill) and made unreadable; the plaintext column is KEPT for rollback.
5. `20260502000100_least_privilege.sql` : removes anon table privileges (except recording a view), makes `greeting_dashboard_summary` `security_invoker`, revokes trigger-function execution, pins `search_path`.

6. `20260503000000_creation_quota_and_plans.sql` : free daily creation (3:00 AM IST), `plans` / `user_plans` / `creation_usage`, `get_creation_quota`, `grant_plan_for_order`, and `create_greeting` v2 (the consumption order). Plans ship EMPTY and INACTIVE.

7. `20260504000000_greeting_replies.sql` : Send a Greeting Back (reply relation, `reply_events`, `record_reply_event`, `reply_funnel_daily`, `create_greeting` v3). See `docs/SEND_GREETING_BACK.md`.

Manual / rollback: `supabase/manual/20260502_remove_plaintext_passwords.sql` (run only after verifying, irreversible) and `supabase/rollback/20260502_rollback.sql`.

Apply order matters: 1 -> 2 -> 3 -> 4 -> 5 -> 6 -> 7. **Deploy the new frontend together with migration 4**: the old frontend reads `greetings` directly and will stop working once direct reads/inserts are revoked. Take a database backup first.

3. `20260501000200_token_security_hardening.sql` : **review first.** Closes token-minting holes (see Security). It recreates `deduct_tokens_secure(p_user_id, p_amount)` and makes `add_tokens_after_payment` service-role only.

> Heads-up: `20260329_dashboard_system.sql` re-creates RLS policies that `20260214_subscription_system.sql` already created, so the two cannot be applied back-to-back from scratch (second errors on "policy already exists"). Your live database was evidently set up differently from the repo; inspect it before assuming the repo reflects production.

The frontend works before migration 1 is applied (it only sends `animation_id` when an animation is chosen/changed).

## 2. Configure ad-free access (owner decision; nothing is invented)
Redemption stays **disabled** until you set a cost and a duration. In the SQL editor:
```sql
UPDATE public.ad_free_config SET token_cost = <TOKENS>, duration_days = <DAYS>, updated_at = now() WHERE id = 1;
```
Users cannot read or change this table; the app only displays the values returned by the server.

## 3. Environment variables
See `.env.example` and `backend/.env.example`. New: `CASHFREE_ENV`, `FRONTEND_URL`, `FRONTEND_ORIGIN`, `VITE_CASHFREE_ENV`.
Payment endpoints now **require the signed-in user's Supabase access token** (sent automatically by the app).

## 4. Cashfree webhook
Point Cashfree's payment webhook at `/api/payment/cashfreeWebhook`. It now verifies `x-webhook-signature` (HMAC-SHA256 over `timestamp + rawBody`), re-confirms the order with Cashfree, and credits via the same atomic RPC as `/verify`, so tokens are credited exactly once even if both fire. Test in **sandbox** first.

## 5. Mid-form 320x50 ad
Adsterra does not offer a 300x50 unit for this account, so the mid-form placement reuses the supplied 320x50 unit. No environment variables are needed. It replaces the mobile banner on the create form, so the same unit is never loaded twice on one page; greeting pages keep the mobile banner.

## 6. Rotate credentials
`backend/firebase-admin.json` (a service-account private key) was in the uploaded source. Treat it as exposed: rotate the key in Google Cloud, delete it from the repo **and its git history**, and keep it out of git (now in `.gitignore`). Nothing in the code references the file.

## 7. Tests
```
npm run test:unit      # ad config rules
npm run test:backend   # payment handlers (fakes, no network)
npm run test:db        # real PostgreSQL 16 + Supabase emulation (pip install pgserver psycopg2-binary)
python3 /mnt/skills/plugins/webapp-testing/scripts/with_server.py --server "npx vite --port 5173 --host 127.0.0.1" --port 5173 -- python3 tests/e2e/test_app.py   # browser (mocked Supabase/ad provider)
```


## 8. Content-Security-Policy (enforced)
`vercel.json` now sends an enforced `Content-Security-Policy` for the app and a separate, sandboxed policy for `/ad-frame.html`. The app policy stays strict: no `unsafe-inline`/`unsafe-eval` in `script-src`; the analytics script is allowed by hash. The ad frame allows `https:`, `'unsafe-inline'` and `'unsafe-eval'` because Adsterra's snippet and creatives require them. It also keeps `allow-same-origin`: Adsterra serves a blank creative without a normal origin. The frame blocks top navigation, forms and downloads, but because it shares the site's origin, ad JavaScript could read `localStorage`. Move it to a separate origin if you ever need stricter isolation.
Live pages (home, create, premium, ready-to-share, greeting, animations, about) were checked with the enforced policy: 0 violations, and the live ad frame loads bicea.org creatives. The signed-in Cashfree checkout was not exercised; if it ever violates, revert the app header to `Content-Security-Policy-Report-Only`. If you change the inline analytics script, update its hash (a unit test fails when it drifts).

## 9. Backend changes
`GET /api/greeting/:id` no longer returns `password`, `password_hash` or `user_id`, refuses protected greetings, and no longer deletes expired greetings on read. `POST /api/greeting/create` returns 410 (it wrote to the database with no authentication). Delete both files once your logs show no external callers.

## 10. Known limits
- Password lockout is per greeting (8 wrong guesses / 10 min), so someone can deliberately lock a protected greeting for 10 minutes.
- `increment_greeting_views` must stay callable by anonymous viewers, so view counts can be inflated by scripts.
- Existing remaining `npm audit` items (react-router, esbuild, postcss-selector-parser, typography) need major upgrades; none is reachable in current code paths.
- Old migrations 20260214 / 20260329 still conflict; your live schema may differ from the repo. Reconcile before relying on a from-scratch deploy.


## 11. Creation allowance model (decided by the owner)
A NEW greeting is paid for, in this order, by the database inside one transaction:
1. **Free daily allowance** (setting `free_daily_creations`, currently 1). The day runs 03:00 IST to 03:00 IST (tz database conversion, independent of the server timezone); nothing needs a login/refresh or a scheduled job.
2. **An active paid plan**: its daily AND monthly limit must both have room. The monthly allowance is a 30-day block counted from the plan's own start. If several plans are active the soonest-expiring is used first.
3. **100 tokens** from the purchased-token wallet (setting `greeting_create_cost`).
4. Otherwise the request is refused and nothing is consumed.

Editing is a plain UPDATE and never touches any allowance or token. Failed creations roll back completely. Deleting a greeting does not give its allowance back. Purchased tokens, their balance and history are never converted, expired or modified by plans.

## 12. Plans: nothing is invented
`plans` is empty. A plan cannot be activated until price, duration, daily and monthly limits are all set (database CHECK). To publish one (values are YOURS to decide):
```sql
INSERT INTO public.plans (slug, name, description, price_inr, duration_days, daily_creations, monthly_creations, ad_free_days, is_active)
VALUES ('<slug>', '<name>', '<text>', <INR>, <days>, <per day>, <per 30 days>, <ad-free days or 0>, true);
```
The Premium page then shows it automatically and Cashfree checkout uses the price from this table (the browser only sends the plan id). On verified payment the plan is granted exactly once; ad-free days from a plan feed the same ad-free entitlement the token pass uses. Plans do NOT auto-renew. Test with `CASHFREE_ENV=sandbox` before going live.

The plan cards always show a **Free Plan** card first (1 free greeting/day, UI only, no database row). Paid cards display `daily_creations + 1` because the free daily greeting is still used first and remains a separate benefit, and every paid card says so explicitly. Plan and token cards share the same `repeat(auto-fit,minmax(280px,1fr))` grid and card structure.
Free allowance or token price can be changed with: `UPDATE public.app_settings SET int_value = <n> WHERE key IN ('free_daily_creations','greeting_create_cost');`

## 13. Ads (decided by the owner)
The viewer's OWN ad-free entitlement (bought with tokens, or included in a plan) controls ads everywhere, including public greeting pages. A greeting creator's entitlement never changes what recipients see.

Desktop side rails are sticky (one 300x250 on the left, one 160x600 on the right), so the sides stay covered while the page scrolls to the bottom. The left rail stacks a second 300x250 below the first (owner-approved repeat of the same supplied key; Adsterra may serve the same creative or only one of the two). They render only at >=1200px. Public pages get the rails plus one 320x50 mobile banner; the Premium page, payment/thank-you screens and auth pages show no ads. The create form keeps its single mid-form 320x50 unit instead of a second mobile banner. `PageLayout` exposes a `withAds` opt-in, so a new page is ad-free unless it asks for ads.

## 14. Not done in this phase
Premium templates / premium animations as plan perks (nothing is gated yet, so no plan promises them), pricing research and cost modelling, gifting, referral rewards, and an admin UI for the library/plans (managed with SQL / the JSON content file below).

## 15. English-only
A complete but unused multilingual scaffold (`src/i18n`, Tamil/Hindi/French/Spanish files, `changeLanguage`) and its two packages (`i18next`, `react-i18next`) were removed: nothing imported them. A unit test (`tests/unit/reply.test.ts`) now fails if Tamil script or language-switching code is added to `src/`. To restore the old scaffold, use your original upload.

## 16. Ready-to-Share library (/ready-to-share)
A public, **read-only** library of ready-made greetings. No sign-in, no uploads, no editing: a visitor can only open a card, personalise the two names in the link (`?to=` / `?from=`) and share it.

- Content: `src/data/staticGreetings.json` (29 categories, 59 original greetings). Adding a card is a JSON edit; no component change needed. `tests/unit/library.test.ts` validates slugs, categories, copy length and that every scene/effect/theme is on the app allow-list.
- Routes: `/ready-to-share`, `/ready-to-share/category/:categoryId`, `/ready-to-share/:slug`.
- Sharing: copy link, WhatsApp, Telegram, email, native share. Nothing is stored server-side; names live only in the URL.
- "Create one like this" opens `/create?occasion=<id>` with the occasion pre-selected (unknown ids are ignored).
- Artwork/licensing record: `docs/STATIC_LIBRARY.md`. All copy is original; artwork is CSS gradients plus emoji rendered by the visitor's own system font. No stock photos, no third-party characters, no audio.

## 17. Sitemap and indexing
`npm run build` runs `scripts/generate-sitemap.mjs` first (also `npm run sitemap`) and writes `public/sitemap.xml` from the library content: home, library, every category, every greeting and the static pages (97 URLs). It fails the build on a duplicate slug or unknown category.

`public/robots.txt` lists the sitemap and disallows the private app areas (`/dashboard`, `/profile`, `/google-auth`, `/premium-success`, `/reply/`, `/view/`). Library pages set a canonical URL and JSON-LD `CreativeWork`; protected/expired/missing greetings keep `noindex, nofollow`.

**Before deploying under a different domain**, set `VITE_PUBLIC_URL` (used by the sitemap, canonical URL and OG tags) and update the `Sitemap:` line in `public/robots.txt` if the host changes.
