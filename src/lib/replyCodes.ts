/** Pure validation rules for Send a Greeting Back (kept free of any client/browser dependency so they are unit-testable). */

/** Public share codes only (what appears in /g/<code>). Never an internal id. */
export const REPLY_CODE_RE = /^[A-Za-z0-9]{4,16}$/;

/** The ONLY place a post-sign-in redirect may point: /reply/<code>. Anything else is ignored (no open redirects). */
export const AFTER_AUTH_RE = /^\/reply\/[A-Za-z0-9]{4,16}$/;

export const isReplyCode = (v: unknown): v is string => typeof v === 'string' && REPLY_CODE_RE.test(v);
export const isAfterAuthPath = (v: unknown): v is string => typeof v === 'string' && AFTER_AUTH_RE.test(v);
