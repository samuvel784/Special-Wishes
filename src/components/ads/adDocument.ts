import type { AdUnit } from '@/config/ads';

/**
 * Each unit runs in its OWN iframe window (public/ad-frame.html + ad-frame.js), because:
 *  - Adsterra's snippet reads the GLOBAL `atOptions` when its script executes. Several units in one window
 *    race on that single global (last write wins) and renaming it does not help (the provider reads it by name).
 *  - The snippet relies on `document.write`, which would wipe a React page if run after load.
 *  - Under `sandbox` (no allow-same-origin / allow-top-navigation) the ad code cannot read the site's Supabase
 *    session in localStorage and cannot redirect the page.
 * The frame is a same-origin static file with no inline script, so it can be served with a strict, separate
 * Content-Security-Policy (vercel.json) instead of weakening the app's policy with 'unsafe-inline'.
 *
 * Values are validated upstream (hex key, numeric size, https URL) and again inside ad-frame.js.
 */
export function buildAdFrameSrc(unit: AdUnit, nonce: string, base: string = import.meta.env.BASE_URL ?? '/'): string {
  const safeNonce = nonce.replace(/[^a-zA-Z0-9_-]/g, '');
  const q = new URLSearchParams({
    k: unit.key,
    w: String(unit.width),
    h: String(unit.height),
    s: unit.scriptSrc,
    n: safeNonce,
  });
  return `${base}ad-frame.html#${q.toString()}`;
}

/** sandbox: scripts + user-initiated popups only. No same-origin, no top navigation, no forms, no downloads. */
export const AD_IFRAME_SANDBOX = 'allow-scripts allow-popups allow-popups-to-escape-sandbox';
