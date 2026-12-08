import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveAdUnit } from '@/config/ads';
import { readFileSync } from 'node:fs';
import { buildAdFrameSrc, AD_IFRAME_SANDBOX } from '@/components/ads/adDocument';

test('supplied units are exactly the owner snippets (key, url, size)', () => {
  const r = resolveAdUnit('desktopRight160x600', {})!;
  assert.deepEqual([r.key, r.scriptSrc, r.width, r.height], ['e315104314aabf150fe24eafbf5224b7', 'https://bicea.org/22/e315104314aabf150fe24eafbf5224b7', 160, 600]);
  const m = resolveAdUnit('mobile320x50', {})!;
  assert.deepEqual([m.key, m.scriptSrc, m.width, m.height], ['0011ddef99ec68fb4b92d5984f858a27', 'https://bicea.org/22/0011ddef99ec68fb4b92d5984f858a27', 320, 50]);
  const l = resolveAdUnit('desktopLeft300x250', {})!;
  assert.deepEqual([l.key, l.scriptSrc, l.width, l.height], ['cb221a430de6080e50bed6e37bd648b8', 'https://bicea.org/22/cb221a430de6080e50bed6e37bd648b8', 300, 250]);
});

const KEY = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
const SRC = `https://example-ads.test/22/${KEY}`;

test('300x50 form unit is DISABLED until the owner supplies key and url', () => {
  assert.equal(resolveAdUnit('formMiddle300x50', {}), null);
  assert.equal(resolveAdUnit('formMiddle300x50', { VITE_ADSTERRA_FORM_300X50_KEY: KEY }), null);
  assert.equal(resolveAdUnit('formMiddle300x50', { VITE_ADSTERRA_FORM_300X50_SRC: SRC }), null);
  assert.equal(resolveAdUnit('formMiddle300x50', { VITE_ADSTERRA_FORM_300X50_KEY: '  ', VITE_ADSTERRA_FORM_300X50_SRC: '' }), null);
});

test('300x50 form unit enables with a valid, independent key + https url', () => {
  const u = resolveAdUnit('formMiddle300x50', { VITE_ADSTERRA_FORM_300X50_KEY: KEY, VITE_ADSTERRA_FORM_300X50_SRC: SRC })!;
  assert.deepEqual([u.width, u.height, u.key, u.scriptSrc], [300, 50, KEY, SRC]);
});

test('300x50 form unit refuses to reuse another unit\'s key (no simulated placement)', () => {
  for (const reused of ['0011ddef99ec68fb4b92d5984f858a27', 'e315104314aabf150fe24eafbf5224b7', 'cb221a430de6080e50bed6e37bd648b8']) {
    assert.equal(resolveAdUnit('formMiddle300x50', { VITE_ADSTERRA_FORM_300X50_KEY: reused, VITE_ADSTERRA_FORM_300X50_SRC: `https://bicea.org/22/${reused}` }), null);
  }
});

test('300x50 form unit rejects malformed config', () => {
  const bad = [
    { VITE_ADSTERRA_FORM_300X50_KEY: 'not-a-key', VITE_ADSTERRA_FORM_300X50_SRC: SRC },
    { VITE_ADSTERRA_FORM_300X50_KEY: KEY, VITE_ADSTERRA_FORM_300X50_SRC: `http://example-ads.test/${KEY}` },
    { VITE_ADSTERRA_FORM_300X50_KEY: KEY, VITE_ADSTERRA_FORM_300X50_SRC: 'https://example-ads.test/other' },
    { VITE_ADSTERRA_FORM_300X50_KEY: KEY, VITE_ADSTERRA_FORM_300X50_SRC: `javascript:alert(1)//${KEY}` },
    { VITE_ADSTERRA_FORM_300X50_KEY: KEY, VITE_ADSTERRA_FORM_300X50_SRC: `https://user:pw@example-ads.test/${KEY}` },
    { VITE_ADSTERRA_FORM_300X50_KEY: KEY, VITE_ADSTERRA_FORM_300X50_SRC: `https://localhost/${KEY}` },
  ];
  for (const env of bad) assert.equal(resolveAdUnit('formMiddle300x50', env), null, JSON.stringify(env));
});

test('ad frame URL carries exactly the supplied unit values (unit-isolated, hash-only, no inline script)', () => {
  const unit = resolveAdUnit('desktopLeft300x250', {})!;
  const url = buildAdFrameSrc(unit, 'n0nce', '/');
  assert.match(url, /^\/ad-frame\.html#/);
  const q = new URLSearchParams(url.split('#')[1]);
  assert.equal(q.get('k'), 'cb221a430de6080e50bed6e37bd648b8');
  assert.equal(q.get('w'), '300');
  assert.equal(q.get('h'), '250');
  assert.equal(q.get('s'), 'https://bicea.org/22/cb221a430de6080e50bed6e37bd648b8');
  assert.equal(q.get('n'), 'n0nce');
});

test('ad frame URL sanitises the nonce; sandbox never allows same-origin or top navigation', () => {
  const url = buildAdFrameSrc(resolveAdUnit('mobile320x50', {})!, `x'"</script><script>alert(1)`, '/');
  assert.doesNotMatch(decodeURIComponent(url), /<|>|alert\(1\)|'|"/);
  assert.doesNotMatch(AD_IFRAME_SANDBOX, /allow-same-origin|allow-top-navigation|allow-forms|allow-downloads/);
  assert.match(AD_IFRAME_SANDBOX, /allow-scripts/);
});

test('ad-frame.js mirrors the supplied snippet shape and re-validates before loading a third-party script', () => {
  const js = readFileSync('public/ad-frame.js', 'utf8');
  assert.match(js, /window\.atOptions = \{ key: key, format: 'iframe', height: h, width: w, params: \{\} \}/);
  assert.match(js, /\^\[a-f0-9\]\{32\}\$/);          // key must be 32 hex chars
  assert.match(js, /https:\\\/\\\//);                 // https only
  assert.match(js, /src\.indexOf\(key\) !== -1/);       // script URL must contain the key
  assert.doesNotMatch(js, /eval\(|new Function|innerHTML/);
});
