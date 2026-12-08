/**
 * Central Adsterra configuration. This is the ONLY place ad keys/URLs live.
 *
 * The three supplied units are copied verbatim from the owner's snippets.
 * The 300x50 middle-of-form unit was NOT supplied, so it has no key here. It stays disabled until the
 * owner sets BOTH environment variables (see README "Advertising"):
 *     VITE_ADSTERRA_FORM_300X50_KEY   the 32-char Adsterra key for a 300x50 banner
 *     VITE_ADSTERRA_FORM_300X50_SRC   the full https script URL from the same Adsterra snippet
 * Ad keys are public by nature (they appear in page source); they are not secrets.
 */

export type AdUnitId =
  | 'desktopLeft300x250'
  | 'desktopRight160x600'
  | 'mobile320x50'
  | 'formMiddle300x50';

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

type AdEnv = Record<string, string | undefined>;

const KEY_PATTERN = /^[a-f0-9]{32}$/;

/** Supplied, verbatim. Do not edit keys, URLs or dimensions. */
const SUPPLIED: Record<Exclude<AdUnitId, 'formMiddle300x50'>, AdUnitDefinition> = {
  // A. Desktop right sidebar — 160x600
  desktopRight160x600: {
    width: 160,
    height: 600,
    key: 'e315104314aabf150fe24eafbf5224b7',
    scriptSrc: 'https://bicea.org/22/e315104314aabf150fe24eafbf5224b7',
  },
  // B. Mobile — 320x50
  mobile320x50: {
    width: 320,
    height: 50,
    key: '0011ddef99ec68fb4b92d5984f858a27',
    scriptSrc: 'https://bicea.org/22/0011ddef99ec68fb4b92d5984f858a27',
  },
  // C. Desktop left sidebar — 300x250
  desktopLeft300x250: {
    width: 300,
    height: 250,
    key: 'cb221a430de6080e50bed6e37bd648b8',
    scriptSrc: 'https://bicea.org/22/cb221a430de6080e50bed6e37bd648b8',
  },
};

function definitionFor(id: AdUnitId, env: AdEnv): AdUnitDefinition {
  if (id === 'formMiddle300x50') {
    // D. NEW — owner has not supplied this code yet. Disabled until both values are provided.
    return {
      width: 300,
      height: 50,
      key: env.VITE_ADSTERRA_FORM_300X50_KEY?.trim() || null,
      scriptSrc: env.VITE_ADSTERRA_FORM_300X50_SRC?.trim() || null,
    };
  }
  return SUPPLIED[id];
}

function isSafeScriptUrl(src: string, key: string): boolean {
  try {
    const u = new URL(src);
    return u.protocol === 'https:' && u.username === '' && u.password === '' && u.hostname.includes('.') && src.includes(key);
  } catch {
    return false;
  }
}

/**
 * Returns a ready-to-render unit, or null when the unit is disabled / misconfigured.
 * Never invents a key and never reuses another unit's key for the 300x50 form placement.
 */
export function resolveAdUnit(
  id: AdUnitId,
  env: AdEnv = import.meta.env as unknown as AdEnv,
): AdUnit | null {
  const def = definitionFor(id, env);
  if (!def.key || !def.scriptSrc) return null;
  if (!KEY_PATTERN.test(def.key)) return null;
  if (!isSafeScriptUrl(def.scriptSrc, def.key)) return null;

  if (id === 'formMiddle300x50') {
    const otherKeys = Object.values(SUPPLIED).map((u) => u.key);
    if (otherKeys.includes(def.key)) return null; // must be its own independent placement
  }
  return { id, width: def.width, height: def.height, key: def.key, scriptSrc: def.scriptSrc };
}

/** True when the placement would render an ad (used by tests and diagnostics). */
export const isAdUnitEnabled = (id: AdUnitId, env?: AdEnv) => resolveAdUnit(id, env) !== null;

/** Desktop rails need ~1180px; below this the sidebars are not rendered at all. */
export const DESKTOP_RAILS_QUERY = '(min-width: 1200px)';
