import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveAdUnit } from '@/config/ads';
import { readFileSync } from 'node:fs';
import { buildAdFrameSrc, AD_IFRAME_SANDBOX } from '@/components/ads/adDocument';

test('supplied units are exactly the owner snippets (key, url, size)', () => {
  const r = resolveAdUnit('desktopRight160x600')!;
  assert.deepEqual([r.key, r.scriptSrc, r.width, r.height], ['e315104314aabf150fe24eafbf5224b7', 'https://bicea.org/22/e315104314aabf150fe24eafbf5224b7', 160, 600]);
  const m = resolveAdUnit('mobile320x50')!;
  assert.deepEqual([m.key, m.scriptSrc, m.width, m.height], ['0011ddef99ec68fb4b92d5984f858a27', 'https://bicea.org/22/0011ddef99ec68fb4b92d5984f858a27', 320, 50]);
  const l = resolveAdUnit('desktopLeft160x600')!;
  assert.deepEqual([l.key, l.scriptSrc, l.width, l.height], ['e315104314aabf150fe24eafbf5224b7', 'https://bicea.org/22/e315104314aabf150fe24eafbf5224b7', 160, 600]);
});

test('the mid-form placement reuses the owner 320x50 unit (Adsterra has no 300x50 for this account)', () => {
  const mobile = resolveAdUnit('mobile320x50')!;
  const form = resolveAdUnit('formMiddle320x50')!;
  assert.deepEqual([form.key, form.scriptSrc, form.width, form.height], [mobile.key, mobile.scriptSrc, 320, 50]);
  assert.notEqual(form.id, mobile.id, 'separate slot ids keep the one-instance-per-placement guard working');
});

test('the left long rail mirrors the supplied right 160x600 under a separate slot id (owner request)', () => {
  const right = resolveAdUnit('desktopRight160x600')!;
  const left = resolveAdUnit('desktopLeft160x600')!;
  assert.deepEqual([left.key, left.scriptSrc, left.width, left.height], [right.key, right.scriptSrc, right.width, right.height]);
  assert.notEqual(left.id, right.id, 'separate slot ids keep the one-instance-per-placement guard working');
});

test('every placement is enabled from a supplied snippet, with no environment variables required', () => {
  for (const id of ['desktopLeft160x600', 'desktopRight160x600', 'mobile320x50', 'formMiddle320x50'] as const) {
    assert.ok(resolveAdUnit(id), `${id} should be enabled`);
  }
});

test('ad frame URL carries exactly the supplied unit values (unit-isolated, hash-only, no inline script)', () => {
  const unit = resolveAdUnit('desktopLeft160x600')!;
  const url = buildAdFrameSrc(unit, 'n0nce', '/');
  assert.match(url, /^\/ad-frame\.html#/);
  const q = new URLSearchParams(url.split('#')[1]);
  assert.equal(q.get('k'), 'e315104314aabf150fe24eafbf5224b7');
  assert.equal(q.get('w'), '160');
  assert.equal(q.get('h'), '600');
  assert.equal(q.get('s'), 'https://bicea.org/22/e315104314aabf150fe24eafbf5224b7');
  assert.equal(q.get('n'), 'n0nce');
});

test('ad frame URL sanitises the nonce; sandbox blocks top navigation, forms and downloads', () => {
  const url = buildAdFrameSrc(resolveAdUnit('mobile320x50')!, `x'"</script><script>alert(1)`, '/');
  assert.doesNotMatch(decodeURIComponent(url), /<|>|alert\(1\)|'|"/);
  assert.doesNotMatch(AD_IFRAME_SANDBOX, /allow-top-navigation|allow-forms|allow-downloads/);
  assert.match(AD_IFRAME_SANDBOX, /allow-scripts/);
  // Adsterra serves a blank creative when the frame has an opaque origin, so same-origin is required.
  assert.match(AD_IFRAME_SANDBOX, /allow-same-origin/);
});

test('ad-frame.js mirrors the supplied snippet shape and re-validates before loading a third-party script', () => {
  const js = readFileSync('public/ad-frame.js', 'utf8');
  assert.match(js, /window\.atOptions = \{ key: key, format: 'iframe', height: h, width: w, params: \{\} \}/);
  assert.match(js, /\^\[a-f0-9\]\{32\}\$/);          // key must be 32 hex chars
  assert.match(js, /https:\\\/\\\//);                 // https only
  assert.match(js, /src\.indexOf\(key\) !== -1/);       // script URL must contain the key
  assert.doesNotMatch(js, /eval\(|new Function|innerHTML/);
});
