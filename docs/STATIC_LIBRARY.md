# Ready-to-Share library

Public, read-only greeting cards that anyone can open and send without signing in.

- `/ready-to-share` — all cards, search and category filters
- `/ready-to-share/category/:categoryId` — one category
- `/ready-to-share/:slug` — the card itself

## What "read-only" means here

The library viewer has **no write path at all**: no image or music upload, no text editor, no theme or
font picker, no database call. A card is fixed content plus a fixed animation. The only interaction is:

1. **Open** the greeting (runs its scene), then **Read the message**.
2. **Share** the link (copy / WhatsApp / Telegram / email / native share).
3. **Personalise the names in the link** — `?to=Riya&from=Sam`. Names are rendered as plain text
   (React escapes them), capped at 40 characters, stripped of control characters, and never stored on
   a server. Removing the parameters removes the names.
4. **Create one like this** — opens the normal creation flow with the occasion pre-selected. This is a
   link to the *editor*; the library card itself is never modified.

Reduced-motion visitors skip the animation and land straight on the message, with an explicit
"Play the animation anyway" opt-in. There is no audio and nothing autoplays sound.

## Content model

`src/data/staticGreetings.json`:

```json
{
  "categories": [{ "id", "name", "tagline", "description", "icon", "gradient", "occasion" }],
  "greetings": [{ "slug", "title", "category", "tone", "message", "animation", "effect", "theme", "tags", "featured" }]
}
```

- `animation`, `effect` and `theme` must be ids already on the app's allow-lists
  (`animationTypes.ts`, `effectRegistry.ts`, `themes.ts`). Unknown values would silently fall back, so
  `tests/unit/library.test.ts` fails the build instead.
- `occasion` is used only for the "Create one like this" link. It must be a real `OccasionType`.
- `slug` is permanent: it is the public URL. Never rename a published slug without a redirect,
  because shared links would break.
- `message` is plain text, at most 300 characters (fits the card), and must be original.

Adding a card: append an object to `greetings`, run `npm run sitemap` (or just `npm run build`) so the
new URL is in `public/sitemap.xml`, then run `npm run test:unit`.

## Artwork and licence record

| Asset | Source | Licence |
| --- | --- | --- |
| Greeting copy (titles, messages, taglines) | Written for Special Wishes | © Special Wishes, original work |
| Card artwork (colour panels, gradients, layout) | CSS / Tailwind utilities in this repo | Original code, same licence as the project |
| Icons on cards | Unicode emoji, rendered by the visitor's OS font | No bundled image asset, no third-party artwork |
| Animations | Existing in-repo canvas scenes (`src/components/animations`) | Original code |
| Audio | None on library cards | — |

No stock photography, no Unsplash/Pexels compilation, no brand characters, no scraped text, no
licensed fonts bundled for the library. If real audio is ever added it must be under a licence that
allows commercial use (with the attribution recorded here) and must stay behind an explicit play
control — never autoplay.

## SEO

The detail page sets a canonical URL without query parameters and emits JSON-LD `CreativeWork`
(title, message, category, `inLanguage: "en"`, free to access). List and category pages set their own
title/description/canonical. `public/sitemap.xml` is generated from this JSON by
`scripts/generate-sitemap.mjs` during `prebuild`; it fails on duplicate slugs or unknown categories.

## Tests

- `tests/unit/library.test.ts` — data integrity, allow-list membership, share URL encoding, media
  validation rules.
- `tests/unit/reply.test.ts` — English-only guard (fails if Tamil script or a language switcher is
  added to `src/`).
