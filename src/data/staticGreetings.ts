import raw from './staticGreetings.json';
import { ANIMATIONS, isAnimationAllowedForOccasion } from '@/components/animations/animationRegistry';
import { normalizeAnimationConfig, type AnimationConfig } from '@/components/animations/animationConfig';
import type { OccasionType } from '@/types/greeting';

/**
 * The "Ready to Share" library.
 *
 * Content lives in staticGreetings.json so it can be edited without touching components, and so the
 * sitemap generator can read exactly the same entries. Everything here is original text written for
 * Special Wishes; the artwork is CSS-only (no stock photos, no third-party characters).
 *
 * This library is READ-ONLY: no uploads, no editing, no theme changes. Each card carries a scene,
 * ambient effect and theme that are validated against the same allow-lists the creation form uses.
 */

export interface LibraryCategory {
  id: string;
  name: string;
  tagline: string;
  description: string;
  icon: string;
  gradient: string;
  /** Occasion used when a visitor chooses "Create one like this". */
  occasion: OccasionType;
}

export interface LibraryGreeting {
  slug: string;
  title: string;
  category: string;
  tone: string;
  message: string;
  animation: string;
  effect: string;
  theme: string;
  tags: string[];
  featured: boolean;
}

interface LibraryData {
  version: number;
  updatedAt: string;
  categories: LibraryCategory[];
  greetings: LibraryGreeting[];
}

const data = raw as unknown as LibraryData;

export const LIBRARY_CATEGORIES: LibraryCategory[] = data.categories;
export const LIBRARY_GREETINGS: LibraryGreeting[] = data.greetings;
export const LIBRARY_UPDATED_AT = data.updatedAt;

const categoryById = new Map(LIBRARY_CATEGORIES.map((c) => [c.id, c]));
const greetingBySlug = new Map(LIBRARY_GREETINGS.map((g) => [g.slug, g]));

export function getCategory(id: string | undefined): LibraryCategory | undefined {
  return id ? categoryById.get(id) : undefined;
}

export function getLibraryGreeting(slug: string | undefined): LibraryGreeting | undefined {
  return slug ? greetingBySlug.get(slug) : undefined;
}

export function greetingsInCategory(categoryId: string): LibraryGreeting[] {
  return LIBRARY_GREETINGS.filter((g) => g.category === categoryId);
}

export function categoryCount(categoryId: string): number {
  return greetingsInCategory(categoryId).length;
}

/**
 * Validated animation config for a static greeting. Unknown scene/effect/theme values degrade to the
 * safe defaults instead of rendering something random.
 */
export function libraryConfig(entry: LibraryGreeting): AnimationConfig {
  return normalizeAnimationConfig(
    { scene: entry.animation, effect: entry.effect, theme: entry.theme, speed: 'normal', intensity: 'balanced' },
    entry.animation,
  );
}

/** The scene is only used if the greeting's category occasion allows it (e.g. the Christmas tree). */
export function librarySceneAllowed(entry: LibraryGreeting): boolean {
  const category = getCategory(entry.category);
  return !category || isAnimationAllowedForOccasion(entry.animation as never, category.occasion);
}

export function libraryPath(slug: string): string {
  return `/ready-to-share/${slug}`;
}

export function categoryPath(id: string): string {
  return `/ready-to-share/category/${id}`;
}

/** Absolute URL for sharing/canonical links (runtime origin, so previews and production both work). */
export function absoluteLibraryUrl(path: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://special-wishes-kohl.vercel.app';
  return `${origin}${path}`;
}

/** Human-readable scene name for the card. */
export function sceneTitle(entry: LibraryGreeting): string {
  const meta = ANIMATIONS[entry.animation as keyof typeof ANIMATIONS];
  return meta?.title ?? 'Animation';
}
