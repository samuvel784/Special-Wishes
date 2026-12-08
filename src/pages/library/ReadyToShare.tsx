import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Home, Search, Sparkles } from 'lucide-react';
import { applyPageMeta } from '@/lib/pageMeta';
import { cn } from '@/lib/utils';
import { AdRailsLayout, MobileAdBanner } from '@/components/ads/AdLayouts';
import { LibraryCard } from '@/components/library/LibraryCard';
import { CategoryIcon } from '@/components/library/categoryIcons';
import {
  LIBRARY_CATEGORIES,
  LIBRARY_GREETINGS,
  categoryCount,
  categoryPath,
  getCategory,
  greetingsInCategory,
} from '@/data/staticGreetings';

/**
 * Public, read-only "Ready to Share" library. No sign-in required, no uploads, no editing:
 * every card opens a fixed greeting that can only be viewed and shared.
 */
const ReadyToShare = () => {
  const { categoryId } = useParams<{ categoryId?: string }>();
  const activeCategory = getCategory(categoryId);
  const [query, setQuery] = useState('');

  // Chips navigate to a different category in place; a search term typed for the previous category
  // would otherwise silently hide every card on the new one.
  useEffect(() => { setQuery(''); }, [categoryId]);

  useEffect(() => {
    const title = activeCategory ? `${activeCategory.name} greetings` : 'Ready-to-share greetings';
    applyPageMeta({
      title,
      description: activeCategory?.description ?? 'Free, ready-to-share greeting cards for every occasion. Open one, share the link, no sign-in needed.',
      url: `${window.location.origin}/ready-to-share${activeCategory ? `/category/${activeCategory.id}` : ''}`,
    });
  }, [activeCategory]);

  // A missing category in the URL is treated as "all", never as an error page.
  const baseList = useMemo(
    () => (activeCategory ? greetingsInCategory(activeCategory.id) : LIBRARY_GREETINGS),
    [activeCategory],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return baseList;
    return baseList.filter((g) => {
      const category = getCategory(g.category);
      return (
        g.title.toLowerCase().includes(q) ||
        g.message.toLowerCase().includes(q) ||
        g.tone.toLowerCase().includes(q) ||
        g.tags.some((t) => t.toLowerCase().includes(q)) ||
        (category?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [baseList, query]);

  const featured = !activeCategory && !query ? LIBRARY_GREETINGS.filter((g) => g.featured).slice(0, 3) : [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-cream to-champagne/30">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm font-medium text-primary hover:bg-primary/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Home
          </Link>
          <h1 className="font-display text-xl font-bold sm:text-2xl">Ready to Share</h1>
        </div>
      </header>

      <main className="min-h-screen">
        <AdRailsLayout>
          <div className="mx-auto max-w-6xl px-4 py-8">
          <div className="mb-6 max-w-3xl">
            <p className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Free • no sign-in
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold sm:text-4xl">
              {activeCategory ? activeCategory.name : 'Ready-to-share greetings'}
            </h2>
            <p className="mt-2 text-muted-foreground">
              {activeCategory
                ? activeCategory.description
                : 'Open a greeting, watch it come to life and send the link to someone who needs it. Every card here is read-only — nothing to set up.'}
            </p>
          </div>

          <MobileAdBanner className="mb-4" />

          <div className="mb-6">
            <label htmlFor="library-search" className="sr-only">
              Search greetings
            </label>
            <div className="relative max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input
                id="library-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by occasion, mood or words"
                className="h-11 w-full rounded-xl border border-border bg-background pl-10 pr-4 text-sm shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              />
            </div>
          </div>

          <nav aria-label="Greeting categories" className="mb-8 flex flex-wrap gap-2">
            <Link
              to="/ready-to-share"
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors',
                !activeCategory
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-background text-foreground hover:border-primary/60 hover:text-primary',
              )}
            >
              <Home className="h-3.5 w-3.5" aria-hidden="true" /> All
              <span className="text-xs opacity-70">{LIBRARY_GREETINGS.length}</span>
            </Link>
            {LIBRARY_CATEGORIES.map((c) => (
              <Link
                key={c.id}
                to={categoryPath(c.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors',
                  activeCategory?.id === c.id
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-background text-foreground hover:border-primary/60 hover:text-primary',
                )}
              >
                <CategoryIcon id={c.id} className="h-3.5 w-3.5" />
                {c.name}
                <span className="text-xs opacity-70">{categoryCount(c.id)}</span>
              </Link>
            ))}
          </nav>

          {featured.length > 0 && (
            <section aria-labelledby="featured-heading" className="mb-10">
              <h2 id="featured-heading" className="mb-3 font-display text-xl font-bold">
                Start here
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {featured.map((g) => (
                  <LibraryCard key={g.slug} greeting={g} />
                ))}
              </div>
            </section>
          )}

          <section aria-labelledby="library-heading">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="library-heading" className="font-display text-xl font-bold">
                {query ? 'Search results' : activeCategory ? `All ${activeCategory.name.toLowerCase()} greetings` : 'All greetings'}
              </h2>
              <p className="text-sm text-muted-foreground" aria-live="polite">
                {filtered.length} {filtered.length === 1 ? 'greeting' : 'greetings'}
              </p>
            </div>

            {filtered.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-background/60 p-8 text-center">
                <p className="font-medium">No greetings match “{query}”.</p>
                <p className="mt-1 text-sm text-muted-foreground">Try a different word, or browse all categories.</p>
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="mt-4 inline-flex h-10 items-center rounded-lg border border-primary/30 px-4 text-sm font-medium text-primary hover:bg-primary/10"
                >
                  Clear search
                </button>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map((g) => (
                  <LibraryCard key={g.slug} greeting={g} />
                ))}
              </div>
            )}
          </section>

          <div className="mt-12 rounded-2xl border border-border/60 bg-card p-6 text-center shadow-sm">
            <h2 className="font-display text-xl font-bold">Want it to say your own words?</h2>
            <p className="mx-auto mt-1 max-w-xl text-sm text-muted-foreground">
              Create a personalised greeting with your photos, music and a secret message. It takes a few minutes.
            </p>
            <Link
              to="/create"
              className="mt-4 inline-flex h-11 items-center rounded-lg bg-gradient-to-r from-primary to-coral px-6 text-sm font-semibold text-white shadow hover:opacity-95"
            >
              Create your own greeting
            </Link>
          </div>
          </div>
        </AdRailsLayout>
      </main>
    </div>
  );
};

export default ReadyToShare;
