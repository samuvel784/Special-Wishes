import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LIBRARY_CATEGORIES,
  LIBRARY_GREETINGS,
  getCategory,
  getLibraryGreeting,
  categoryCount,
  greetingsInCategory,
  libraryConfig,
  libraryPath,
} from '@/data/staticGreetings';
import { isSceneId } from '@/components/animations/animationConfig';
import { EFFECT_IDS } from '@/components/animations/effects/effectRegistry';
import { THEME_IDS } from '@/components/animations/themes';
import { buildShareUrls, generateShortCode } from '@/components/create-greeting/share';
import { partitionImageFiles, validateMusicFile } from '@/components/create-greeting/media';

test('library: category ids and slugs are unique and content is filled in', () => {
  const catIds = new Set<string>();
  for (const c of LIBRARY_CATEGORIES) {
    assert.ok(!catIds.has(c.id), `duplicate category ${c.id}`);
    catIds.add(c.id);
    assert.ok(c.name && c.tagline && c.description, `category ${c.id} is missing copy`);
    assert.ok(c.icon && c.gradient, `category ${c.id} is missing artwork metadata`);
  }

  const slugs = new Set<string>();
  for (const g of LIBRARY_GREETINGS) {
    assert.ok(!slugs.has(g.slug), `duplicate slug ${g.slug}`);
    slugs.add(g.slug);
    assert.ok(catIds.has(g.category), `${g.slug} points at unknown category ${g.category}`);
    assert.ok(g.title.trim().length > 0, `${g.slug} has no title`);
    assert.ok(g.message.trim().length > 20, `${g.slug} message is too short`);
    assert.ok(g.message.length <= 300, `${g.slug} message is too long for a card`);
    assert.ok(Array.isArray(g.tags) && g.tags.length > 0, `${g.slug} has no tags`);
  }
});

test('library: every category has at least two original greetings', () => {
  for (const c of LIBRARY_CATEGORIES) {
    assert.ok(categoryCount(c.id) >= 2, `${c.id} has only ${categoryCount(c.id)} greeting(s)`);
    assert.equal(greetingsInCategory(c.id).length, categoryCount(c.id));
  }
  assert.equal(
    LIBRARY_CATEGORIES.reduce((sum, c) => sum + categoryCount(c.id), 0),
    LIBRARY_GREETINGS.length,
    'every greeting belongs to exactly one category',
  );
});

test('library: every scene, effect and theme is on the app allow-list (no raw strings reach a canvas)', () => {
  for (const g of LIBRARY_GREETINGS) {
    assert.ok(isSceneId(g.animation), `${g.slug} uses unknown scene ${g.animation}`);
    assert.ok((EFFECT_IDS as readonly string[]).includes(g.effect), `${g.slug} uses unknown effect ${g.effect}`);
    assert.ok((THEME_IDS as readonly string[]).includes(g.theme), `${g.slug} uses unknown theme ${g.theme}`);

    const config = libraryConfig(g);
    assert.equal(config.scene, g.animation);
    assert.equal(config.effect, g.effect);
    assert.equal(config.theme, g.theme);
  }
});

test('library: lookups and paths are stable', () => {
  const g = LIBRARY_GREETINGS[0];
  assert.equal(getLibraryGreeting(g.slug)?.slug, g.slug);
  assert.equal(getLibraryGreeting('not-a-real-slug'), undefined);
  assert.equal(getCategory(g.category)?.id, g.category);
  assert.equal(libraryPath(g.slug), `/ready-to-share/${g.slug}`);
});

test('share codes are 6 unambiguous characters', () => {
  for (let i = 0; i < 50; i++) {
    const code = generateShortCode();
    assert.match(code, /^[A-HJ-NP-Za-km-z2-9]{6}$/);
    assert.ok(!/[0O1lI]/.test(code));
  }
});

test('share URLs are encoded and cannot break out of their parameters', () => {
  const urls = buildShareUrls('https://example.test/g/ABC123?x=1&y=2', 'Riya & Sam');
  for (const key of ['whatsapp', 'telegram', 'email'] as const) {
    assert.ok(urls[key].includes(encodeURIComponent('https://example.test/g/ABC123?x=1&y=2')));
    assert.ok(!urls[key].includes('&y=2&'));
  }
  assert.ok(urls.whatsapp.includes(encodeURIComponent('Riya & Sam')));
  assert.ok(urls.email.startsWith('mailto:?subject='));
});

test('image validation enforces type, size and the 5-image cap', () => {
  const png = (name: string, bytes = 10) => new File([new Uint8Array(bytes)], name, { type: 'image/png' });
  const big = new File([new Uint8Array(4 * 1024 * 1024)], 'big.png', { type: 'image/png' });
  const text = new File([new Uint8Array(10)], 'notes.txt', { type: 'text/plain' });

  const ok = partitionImageFiles([png('a.png'), png('b.png')], 0);
  assert.equal(ok.valid.length, 2);
  assert.deepEqual(ok.errors, []);

  const mixed = partitionImageFiles([big, text, png('c.png')], 0);
  assert.equal(mixed.valid.length, 1);
  assert.equal(mixed.errors.length, 2);

  const overCap = partitionImageFiles([png('a.png')], 5);
  assert.equal(overCap.valid.length, 0);
  assert.match(overCap.errors[0], /Maximum 5 images/);
});

test('music validation rejects wrong types and oversized files', () => {
  assert.equal(validateMusicFile(new File([new Uint8Array(10)], 'song.mp3', { type: 'audio/mpeg' })), null);
  assert.match(validateMusicFile(new File([new Uint8Array(10)], 'x.txt', { type: 'text/plain' })) ?? '', /valid audio/);
  assert.match(
    validateMusicFile(new File([new Uint8Array(11 * 1024 * 1024)], 'big.mp3', { type: 'audio/mpeg' })) ?? '',
    /less than 10MB/,
  );
});
