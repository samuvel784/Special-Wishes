// Generates public/sitemap.xml from the Ready-to-Share library.
// Runs automatically before `npm run build` (prebuild) and can be run with `npm run sitemap`.
//
// Only public, indexable pages are listed. Personal greetings (/g/...), the dashboard, profile,
// checkout and the reply flow are deliberately excluded and are also disallowed in robots.txt.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const site = (process.env.VITE_PUBLIC_URL || 'https://special-wishes-kohl.vercel.app').replace(/\/$/, '');

const data = JSON.parse(readFileSync(join(root, 'src', 'data', 'staticGreetings.json'), 'utf8'));

const categoryIds = new Set(data.categories.map((c) => c.id));
const slugs = new Set();
const errors = [];

for (const g of data.greetings) {
  if (!categoryIds.has(g.category)) errors.push(`Greeting "${g.slug}" uses unknown category "${g.category}"`);
  if (slugs.has(g.slug)) errors.push(`Duplicate slug "${g.slug}"`);
  slugs.add(g.slug);
}

if (errors.length) {
  console.error('Sitemap generation failed:');
  for (const e of errors) console.error(' -', e);
  process.exit(1);
}

const urls = [
  { loc: '/', priority: '1.0', changefreq: 'weekly' },
  { loc: '/ready-to-share', priority: '0.9', changefreq: 'weekly' },
  { loc: '/animations', priority: '0.7', changefreq: 'monthly' },
  { loc: '/premium', priority: '0.6', changefreq: 'monthly' },
  { loc: '/about', priority: '0.4', changefreq: 'yearly' },
  { loc: '/contact', priority: '0.4', changefreq: 'yearly' },
  { loc: '/information', priority: '0.4', changefreq: 'yearly' },
  { loc: '/privacy', priority: '0.3', changefreq: 'yearly' },
  { loc: '/terms', priority: '0.3', changefreq: 'yearly' },
  ...data.categories.map((c) => ({
    loc: `/ready-to-share/category/${c.id}`,
    priority: '0.7',
    changefreq: 'monthly',
  })),
  ...data.greetings.map((g) => ({
    loc: `/ready-to-share/${g.slug}`,
    priority: '0.6',
    changefreq: 'monthly',
    lastmod: data.updatedAt,
  })),
];

const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const body = urls
  .map((u) => {
    const parts = [`    <loc>${escape(site + u.loc)}</loc>`];
    if (u.lastmod) parts.push(`    <lastmod>${u.lastmod}</lastmod>`);
    if (u.changefreq) parts.push(`    <changefreq>${u.changefreq}</changefreq>`);
    if (u.priority) parts.push(`    <priority>${u.priority}</priority>`);
    return `  <url>\n${parts.join('\n')}\n  </url>`;
  })
  .join('\n');

const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;

const outDir = join(root, 'public');
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'sitemap.xml'), xml);

console.log(`sitemap.xml written with ${urls.length} URLs for ${site}`);
