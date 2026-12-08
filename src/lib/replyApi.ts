import { supabase } from '@/lib/supabaseClient';

import { REPLY_CODE_RE, AFTER_AUTH_RE } from '@/lib/replyCodes';

export { REPLY_CODE_RE };

const VISITOR_KEY = 'sw-visitor';
const CONTEXT_KEY = 'sw-reply-context';
const AFTER_AUTH_KEY = 'sw-after-auth';

export type ReplyEvent = 'impression' | 'click' | 'started';
export type ReplyPlacement = 'celebration' | 'thankyou';

/**
 * A random token that lives only in this browser tab's sessionStorage. It exists solely so repeated page views are not
 * counted twice. It is not linked to an account, an IP address or any personal data.
 */
export function getVisitorToken(): string {
  const fresh = () => crypto.randomUUID().replace(/-/g, '');
  try {
    let v = sessionStorage.getItem(VISITOR_KEY);
    if (!v) { v = fresh(); sessionStorage.setItem(VISITOR_KEY, v); }
    return v;
  } catch {
    return fresh();
  }
}

const sentThisPage = new Set<string>();

/** Fire-and-forget funnel step. Analytics must never slow down or break a greeting, so every failure is swallowed. */
export function recordReplyEvent(event: ReplyEvent, code: string, placement?: ReplyPlacement): void {
  if (!REPLY_CODE_RE.test(code)) return;
  const key = `${event}:${code}:${placement ?? ''}`;
  if (sentThisPage.has(key)) return; // StrictMode / re-render safe
  sentThisPage.add(key);
  void Promise.resolve(
    supabase.rpc('record_reply_event', { p_event: event, p_short_code: code, p_visitor: getVisitorToken(), p_placement: placement ?? null }),
  ).catch(() => undefined);
}

/** What the recipient already saw on the greeting page (public to them): used only to pre-fill the new greeting. */
export interface ReplyContext { code: string; occasion?: string; senderName?: string }

export function saveReplyContext(ctx: ReplyContext): void {
  try { sessionStorage.setItem(CONTEXT_KEY, JSON.stringify(ctx)); } catch { /* storage unavailable */ }
}

export function loadReplyContext(code: string): ReplyContext | null {
  try {
    const raw = sessionStorage.getItem(CONTEXT_KEY);
    if (!raw) return null;
    const c = JSON.parse(raw) as ReplyContext;
    return c && c.code === code ? c : null;
  } catch { return null; }
}

/** Where to go after the Google sign-in round trip. Strict allow-list (see replyCodes.ts): only /reply/<code>. */
export function setAfterAuth(path: string): void {
  if (!AFTER_AUTH_RE.test(path)) return;
  try { sessionStorage.setItem(AFTER_AUTH_KEY, path); } catch { /* storage unavailable */ }
}

export function takeAfterAuth(): string | null {
  try {
    const p = sessionStorage.getItem(AFTER_AUTH_KEY);
    sessionStorage.removeItem(AFTER_AUTH_KEY);
    return p && AFTER_AUTH_RE.test(p) ? p : null;
  } catch { return null; }
}
