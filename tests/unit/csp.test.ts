import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const vercel = JSON.parse(readFileSync('vercel.json', 'utf8'));
const html = readFileSync('index.html', 'utf8');
const header = (source: string, key: string) =>
  vercel.headers.find((h: { source: string }) => h.source.includes(source))?.headers.find((h: { key: string }) => h.key === key)?.value as string;
const appCsp = header('(?!ad-frame', 'Content-Security-Policy-Report-Only');
const adCsp = header('ad-frame.(html|js)', 'Content-Security-Policy-Report-Only');

test('the inline analytics script is allowed by hash, so script-src needs no unsafe-inline', () => {
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  assert.equal(inline.length, 1, 'index.html must have exactly one inline script (update the hash if this changes)');
  const hash = 'sha256-' + createHash('sha256').update(inline[0]).digest('base64');
  assert.ok(appCsp.includes(`'${hash}'`), `CSP hash is stale; expected '${hash}'`);
  assert.doesNotMatch(appCsp.match(/script-src [^;]*/)![0], /unsafe-inline|unsafe-eval|\*/);
});

test('app policy is locked down where it matters', () => {
  assert.match(appCsp, /default-src 'self'/);
  assert.match(appCsp, /object-src 'none'/);
  assert.match(appCsp, /base-uri 'self'/);
  assert.match(appCsp, /frame-ancestors 'none'/);
  assert.doesNotMatch(appCsp.match(/script-src [^;]*/)![0], /bicea\.org/); // ads never run in the app's own window
});

test('ad frame has its own narrow policy: only itself and the ad provider may run scripts', () => {
  const scripts = adCsp.match(/script-src [^;]*/)![0];
  assert.equal(scripts, "script-src 'self' https://bicea.org");
  assert.match(adCsp, /default-src 'none'/);
  assert.match(adCsp, /frame-ancestors 'self'/);
});

test('the ad frame may be framed by this site (the global DENY must not apply to it)', () => {
  const rule = vercel.headers.find((h: { source: string }) => h.source.includes('(?!ad-frame'));
  assert.equal(rule.headers.find((h: { key: string }) => h.key === 'X-Frame-Options').value, 'DENY');
  const adRule = vercel.headers.find((h: { source: string }) => h.source.includes('ad-frame.(html|js)'));
  assert.equal(adRule.headers.find((h: { key: string }) => h.key === 'X-Frame-Options').value, 'SAMEORIGIN');
});

test('policy ships as Report-Only until live third-party behaviour has been observed', () => {
  const keys = vercel.headers.flatMap((h: { headers: { key: string }[] }) => h.headers.map((x) => x.key));
  assert.ok(!keys.includes('Content-Security-Policy'), 'enforce deliberately, after reviewing violation reports');
});
