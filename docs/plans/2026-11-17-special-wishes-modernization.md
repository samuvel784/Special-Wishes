# Special Wishes Modernization Implementation Plan

**Goal:** Modernize the UI, add six animations with a gallery, add isolated Adsterra slots, add token-redeemed temporary ad-free access, and close the token/payment security holes found in the audit.

**Architecture:** React/Vite frontend talks to Supabase directly (existing pattern). New server-authoritative logic lives in Postgres RPCs (`redeem_ad_free`, `get_ad_free_status`, `credit_tokens_for_order`) behind RLS. Ads render only inside per-unit sandboxed iframes, and only after an entitlement check. Animations are lazy-loaded canvas components behind a validated registry.

**Tech Stack:** React 18, TS, Vite 7, Tailwind, Framer Motion (existing), Supabase, Cashfree (existing). No new runtime dependencies.

## Global Constraints
- Ad keys/URLs/sizes copied verbatim from the owner's snippets; the 300x50 form unit has NO key until the owner supplies one and must never reuse another key.
- Token cost and duration are NOT invented: unset in DB, redemption disabled until configured.
- Never print/copy secrets; `backend/firebase-admin.json` is reported, not read into output.
- Migrations additive/idempotent; never destroy data. Hardening migration is separate and reviewable.
- Animation IDs: fireworks, particle-text, blossom, dreamwave-galaxy, ascii-christmas, particle-heart.
- Previews never spend tokens or write data. Ads never inside greeting content; never sticky/floating.

## Review Focus (not covered by a single task's happy path)
1. Two ad units on one page must not cross-read `atOptions` (isolation test with a mock provider).
2. Concurrent redemption / duplicate request must charge exactly once; balance never negative.
3. Webhook + verify racing for the same order must credit tokens exactly once.
4. Ad-free viewer: zero provider script/iframe nodes in DOM (not CSS-hidden).
5. Legacy greetings with no `animation_id` and unknown IDs must not crash the viewer.

## Tasks
1. DB: animation column, ad-free tables + RPCs, hardening migration (tests: Postgres 16 harness).
2. Payments backend: authenticated create-order/verify, raw-body webhook, idempotent credit RPC.
3. Ad system: config, AdSlot (sandboxed iframe), AdFreeProvider, layouts, placements.
4. Animations: registry + 6 components + gallery + preview modal + renderer.
5. Integration: create/edit form (picker, ad slots), both view routes, dashboard/nav entry.
6. Profile Ad-Free section.
7. UI modernization pass (tokens, nav, states) + a11y.
8. E2E/unit tests, lint/tsc/build, final self-review, docs & delivery.
