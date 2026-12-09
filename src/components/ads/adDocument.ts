import type { AdUnit } from '@/config/ads';

/**
 * Each unit runs in its OWN iframe window (public/ad-frame.html + ad-frame.js), because:
 *  - Adsterra's snippet reads the GLOBAL `atOptions` when its script executes. Several units in one window
 *    race on that single global (last write wins) and renaming it does not help (the provider reads it by name).
 *  - The snippet relies on `document.write`, which would wipe a React page if run after load.
 *  - Under `sandbox` the ad code cannot navigate the top page and cannot submit forms. `allow-same-origin`
 *    is required because Adsterra's creative script needs a normal origin (cookies/storage); without it the
 *    provider serves a blank about:blank frame. The ad frame still cannot read or write top-level navigation.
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

/** sandbox: scripts + a normal origin (Adsterra needs storage) + user-initiated popups. No top navigation, forms or downloads. */
export const AD_IFRAME_SANDBOX = 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox';
