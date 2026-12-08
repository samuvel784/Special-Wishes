import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { isReplyCode, isAfterAuthPath } from '@/lib/replyCodes';

test('reply codes: only the public share-code shape is accepted', () => {
  for (const ok of ['ABC123', 'abcd', 'Zz9Zz9Zz9Zz9Zz9Z']) assert.ok(isReplyCode(ok), ok);
  for (const bad of ['', 'abc', 'a b c d', '../../x', "' OR 1=1 --", '<script>', 'toolongtoolongtoolong', 'ab-cd1', null, undefined, 12345]) {
    assert.ok(!isReplyCode(bad), String(bad));
  }
});

test('post-sign-in redirect can only ever be /reply/<code> (no open redirects)', () => {
  assert.ok(isAfterAuthPath('/reply/ABC123'));
  for (const bad of ['https://evil.example', '//evil.example', '/dashboard', '/reply/', '/reply/ab', '/reply/ABC123/x', '/reply/ABC123?x=1', '/reply/ABC123#x', 'javascript:alert(1)', '/reply/../admin', '', null]) {
    assert.ok(!isAfterAuthPath(bad), String(bad));
  }
});

// Special Wishes is English-only. This guards against a Tamil interface or a language switcher slipping in.
function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = path.join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : /\.(tsx?|css)$/.test(p) ? [p] : [];
  });
}
test('the interface is English-only: no Tamil script and no language switcher in src/', () => {
  const offenders: string[] = [];
  for (const f of walk('src')) {
    const text = readFileSync(f, 'utf8');
    if (/[\u0B80-\u0BFF]/.test(text)) offenders.push(`${f}: Tamil script`);
    if (/i18n|useTranslation|LanguageSwitcher|language-switch|setLanguage/i.test(text)) offenders.push(`${f}: language machinery`);
  }
  assert.deepEqual(offenders, []);
});
