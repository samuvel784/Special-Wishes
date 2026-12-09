/**
 * Central Adsterra configuration. This is the ONLY place ad keys/URLs live.
 *
 * Every placement is copied verbatim from the owner's supplied snippets. Adsterra does not offer a
 * 300x50 unit for this account, so the mid-form placement reuses the supplied 320x50 unit. The two
 * placements never appear on the same page: the create form shows the mid-form unit, while greeting
 * pages show the mobile banner.
 *
 * Ad keys are public by nature (they appear in page source); they are not secrets.
 */

export type AdUnitId =
  | 'desktopLeft300x250'
  | 'desktopLeft300x250Second'
  | 'desktopRight160x600'
  | 'mobile320x50'
  | 'formMiddle320x50';

export interface AdUnit {
  id: AdUnitId;
  width: number;
  height: number;
  key: string;
  scriptSrc: string;
}

interface AdUnitDefinition {
  width: number;
  height: number;
  key: string | null;
  scriptSrc: string | null;
}

const KEY_PATTERN = /^[a-f0-9]{32}$/;

/** Owner-supplied 320x50 banner (the only small banner Adsterra offers this account). */
const MOBILE_320X50: AdUnitDefinition = {
  width: 320,
  height: 50,
  key: '0011ddef99ec68fb4b92d5984f858a27',
  scriptSrc: 'https://bicea.org/22/0011ddef99ec68fb4b92d5984f858a27',
};

/** Supplied, verbatim. Do not edit keys, URLs or dimensions. */
const SUPPLIED: Record<AdUnitId, AdUnitDefinition> = {
  // A. Desktop right sidebar — 160x600
  desktopRight160x600: {
    width: 160,
    height: 600,
    key: 'e315104314aabf150fe24eafbf5224b7',
    scriptSrc: 'https://bicea.org/22/e315104314aabf150fe24eafbf5224b7',
  },
  // B. Mobile — 320x50
  mobile320x50: MOBILE_320X50,
  // C. Desktop left sidebar — 300x250
  desktopLeft300x250: {
    width: 300,
    height: 250,
    key: 'cb221a430de6080e50bed6e37bd648b8',
    scriptSrc: 'https://bicea.org/22/cb221a430de6080e50bed6e37bd648b8',
  },
  // C2. Second left-side slot, requested by the owner: same supplied 300x250 snippet below the first.
  // A separate slot id keeps the one-instance-per-placement guard working; the provider key is unchanged.
  // Adsterra may serve the same creative or only one of the two for a repeated key; this is the owner's choice.
  desktopLeft300x250Second: {
    width: 300,
    height: 250,
    key: 'cb221a430de6080e50bed6e37bd648b8',
    scriptSrc: 'https://bicea.org/22/cb221a430de6080e50bed6e37bd648b8',
  },
  // D. Mid-form — 320x50. Adsterra has no 300x50 unit for this account, so this reuses the
  // supplied 320x50 snippet. It replaces the mobile banner on the create form, so the same unit
  // is never loaded twice on one page.
  formMiddle320x50: MOBILE_320X50,
};

function isSafeScriptUrl(src: string, key: string): boolean {
  try {
    const u = new URL(src);
    return u.protocol === 'https:' && u.username === '' && u.password === '' && u.hostname.includes('.') && src.includes(key);
  } catch {
    return false;
  }
}

/**
 * Returns a ready-to-render unit, or null when the unit is misconfigured.
 * Never invents a key: every placement comes from a supplied snippet.
 */
export function resolveAdUnit(id: AdUnitId): AdUnit | null {
  const def = SUPPLIED[id];
  if (!def.key || !def.scriptSrc) return null;
  if (!KEY_PATTERN.test(def.key)) return null;
  if (!isSafeScriptUrl(def.scriptSrc, def.key)) return null;
  return { id, width: def.width, height: def.height, key: def.key, scriptSrc: def.scriptSrc };
}

/** True when the placement would render an ad (used by tests and diagnostics). */
export const isAdUnitEnabled = (id: AdUnitId) => resolveAdUnit(id) !== null;

/** Desktop rails need ~1180px; below this the sidebars are not rendered at all. */
export const DESKTOP_RAILS_QUERY = '(min-width: 1200px)';
