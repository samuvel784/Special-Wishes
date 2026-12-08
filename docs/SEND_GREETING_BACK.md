# Send a Greeting Back

A recipient of a public greeting can answer it with a brand-new greeting of their own. English only.

## Flow
1. **Where the button appears** (`SendGreetingBackButton`): the final card of every public greeting (`/g/:shortCode`, under "Next ✨") and the thank-you page (`/thankyou/:shortCode`). The thank-you page already had a "Reply" link that only opened the homepage; it now starts this flow (the old link remains only when no code is available). The component is reusable for any future public page, including a static greeting library.
2. Click -> `/reply/<code>` (`ReplyLanding`).
   * **Signed in:** redirected straight into the normal creation flow (`/?occasion=<same occasion>&reply=<code>`), recipient pre-filled with the original *sender's name*, which the recipient has already seen on the greeting.
   * **Signed out:** one screen, one action ("Continue with Google"). The return path (`/reply/<code>`, strictly validated, nothing else is ever accepted) is remembered across the OAuth round trip and resumed automatically. Viewing greetings never requires an account. The page has no ads.
3. The recipient creates the greeting through the **unchanged** `create_greeting` path, then shares its new link themselves (the success screen says explicitly that Special Wishes does not send it for them).

## What it never does
* It never reads, edits, deletes or transfers the original greeting; the original link and behaviour are untouched (tested: the original row is byte-for-byte identical after a reply).
* It never trusts the browser for ownership or the relation: the browser may only name the original by its **public share code**; the database resolves it. A client-sent `user_id`, `id`, `reply_to_greeting_id`, `is_active`, ... is ignored (tested).
* The relation (`greetings.reply_to_greeting_id`) is not selectable or updatable through the API and is stripped from the public greeting payload.
* An unknown, inactive, expired or malformed code is ignored: the greeting is still created and paid for exactly as any other.

## Allowance and tokens (unchanged)
The database function decides, in the same transaction, who pays: free daily creation (3:00 AM IST reset) -> active plan (daily + monthly) -> 100 tokens -> refuse. The diff between the previous and the new `create_greeting` is only the lines that resolve/store the relation and record the `completed` event. Failed creations (validation, short-code collision, insufficient allowance) roll back everything, including the event.

## Analytics (privacy-minimal)
`reply_events` stores only: event, the original greeting id, an optional **random per-tab token** (to de-duplicate refreshes; not linked to any account/IP/user agent/email) and a whitelisted placement. No user id.

| Event | Written by | Meaning |
|---|---|---|
| `impression` | browser (`record_reply_event`) | the button was displayed |
| `click` | browser | the button was clicked |
| `started` | browser | the reply creation form was opened |
| `completed` | **database only**, inside `create_greeting` | a reply greeting was successfully created |

Browsers can never write `completed`. Throttles: the same visitor repeating a step within 10 minutes is ignored; 60 events per visitor per hour. Events for non-live greetings are ignored. Limitation: a script that rotates tokens can still inflate impressions/clicks, so treat the top of the funnel as indicative; `completed` is trustworthy.

```sql
-- daily funnel with conversion (IST dates). Service role / SQL editor only; no API role can read it.
SELECT * FROM public.reply_funnel_daily;
--  day | impressions | clicks | started | completed | click_through_pct | click_to_completed_pct
```
`click_to_completed_pct = completed / clicks` (the conversion rate you asked for).

## Future referral system: how this is ready for it (nothing referral-related is implemented)
* **Unique links / attribution:** the same pattern (`/reply/<code>` -> remembered -> resumed after sign-in) can carry a `ref` code. A new `referrals` table (referrer_user_id, invited_user_id UNIQUE, status) would be written server-side only.
* **One referral per account:** `UNIQUE (invited_user_id)`.
* **Self-referral:** compare `referrer_user_id` with `auth.uid()` inside the same SECURITY DEFINER function.
* **Fraud / duplicates:** reward only inside the creation transaction, keyed by idempotency (`UNIQUE (referral_id)` on a rewards table); the ledger pattern (`token_transactions`, `creation_usage`) already exists.
* **Reward only after the first successful greeting:** `create_greeting` is the single trusted place a creation is committed and already writes `creation_usage`; "first creation by an invited user" is `NOT EXISTS (earlier creation_usage row)` evaluated in that same transaction, so a failed creation can never trigger a reward.
* **History:** `referral_rewards` rows + the existing ledger. `reply_to_greeting_id` is kept separate from referrals on purpose: a reply is a relation between greetings; a referral is a relation between accounts.

## Not done / limitations
* No notification is sent to the original sender (there is no delivery channel; the recipient shares the new link). The original owner is not told about replies.
* Funnel is SQL-only (no admin screen exists in this project).
* The browser-reported steps are best-effort analytics (see above).
* Signed-out recipients must sign in with Google to create; the Google redirect URL must be allowed in Supabase Auth (the app returns to the site origin; the resume path is kept in `sessionStorage`).
