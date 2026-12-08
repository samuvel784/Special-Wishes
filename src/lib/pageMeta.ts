/**
 * Lightweight per-route metadata. React Router is client-side, so we update the document head
 * directly instead of pulling in a helmet dependency. Social crawlers read the static index.html
 * tags; this keeps titles/descriptions correct for browsers, tabs, history and JS-aware crawlers.
 */

const SITE_URL =
  (import.meta.env.VITE_PUBLIC_URL as string | undefined)?.replace(/\/$/, '') ||
  'https://special-wishes-kohl.vercel.app';

const DEFAULT_TITLE = 'Special Wishes - Create Beautiful Greeting Cards';
const DEFAULT_DESCRIPTION =
  'Create and share personalised greeting cards with animated wishes, music, photos and secret messages.';
const DEFAULT_IMAGE = `${SITE_URL}/og-image.jpg`;

export interface PageMeta {
  title?: string;
  description?: string;
  image?: string | null;
  /** Absolute or path; defaults to the current URL. */
  url?: string;
  type?: 'website' | 'article';
  noIndex?: boolean;
}

function upsert(selector: string, create: () => HTMLElement, apply: (el: HTMLElement) => void) {
  let el = document.head.querySelector<HTMLElement>(selector);
  if (!el) {
    el = create();
    document.head.appendChild(el);
  }
  apply(el);
}

function setMetaName(name: string, content: string) {
  upsert(
    `meta[name="${name}"]`,
    () => {
      const m = document.createElement('meta');
      m.setAttribute('name', name);
      return m;
    },
    (el) => el.setAttribute('content', content),
  );
}

function setMetaProperty(property: string, content: string) {
  upsert(
    `meta[property="${property}"]`,
    () => {
      const m = document.createElement('meta');
      m.setAttribute('property', property);
      return m;
    },
    (el) => el.setAttribute('content', content),
  );
}

/**
 * Adds/replaces a JSON-LD block for the current page. Pass null to remove it (e.g. when leaving a page
 * whose structured data no longer applies). Content is always JSON.stringify'd, never raw HTML.
 */
export function setStructuredData(data: Record<string, unknown> | null) {
  if (typeof document === 'undefined') return;
  const id = 'sw-structured-data';
  const existing = document.getElementById(id);
  if (!data) {
    existing?.remove();
    return;
  }
  const script = (existing as HTMLScriptElement | null) ?? document.createElement('script');
  script.id = id;
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(data);
  if (!existing) document.head.appendChild(script);
}

export function applyPageMeta(meta: PageMeta = {}) {
  if (typeof document === 'undefined') return;

  const title = meta.title ? `${meta.title} | Special Wishes` : DEFAULT_TITLE;
  const description = meta.description?.trim() || DEFAULT_DESCRIPTION;
  const image = meta.image === null ? DEFAULT_IMAGE : meta.image || DEFAULT_IMAGE;
  const url = meta.url || (typeof window !== 'undefined' ? window.location.href : SITE_URL);
  const type = meta.type || 'website';

  document.title = title;

  setMetaName('description', description);
  setMetaName('robots', meta.noIndex ? 'noindex, nofollow' : 'index, follow');
  setMetaProperty('og:title', title);
  setMetaProperty('og:description', description);
  setMetaProperty('og:image', image);
  setMetaProperty('og:url', url);
  setMetaProperty('og:type', type);
  setMetaName('twitter:card', 'summary_large_image');
  setMetaName('twitter:title', title);
  setMetaName('twitter:description', description);
  setMetaName('twitter:image', image);

  upsert(
    'link[rel="canonical"]',
    () => {
      const l = document.createElement('link');
      l.setAttribute('rel', 'canonical');
      return l;
    },
    (el) => el.setAttribute('href', url),
  );
}

export { SITE_URL, DEFAULT_TITLE, DEFAULT_DESCRIPTION, DEFAULT_IMAGE };
