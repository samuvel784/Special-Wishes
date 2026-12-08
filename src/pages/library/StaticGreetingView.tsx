import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, RefreshCw, Sparkles, UserRound } from 'lucide-react';
import { applyPageMeta, setStructuredData } from '@/lib/pageMeta';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { AdRailsLayout, MobileAdBanner } from '@/components/ads/AdLayouts';
import { AnimationStage } from '@/components/animations/AnimationStage';
import { LibraryShareRow } from '@/components/library/LibraryShareRow';
import { CategoryIcon } from '@/components/library/categoryIcons';
import {
  absoluteLibraryUrl,
  getCategory,
  getLibraryGreeting,
  libraryConfig,
  libraryPath,
  librarySceneAllowed,
  sceneTitle,
} from '@/data/staticGreetings';
import { NotFoundBody } from '@/pages/library/NotFoundBody';

type Stage = 'cover' | 'animation' | 'card';

/** Trims user-supplied display names from the URL: no control characters, sensible length. */
function cleanName(value: string | null, fallback: string): string {
  let printable = '';
  for (const ch of value ?? '') {
    const code = ch.codePointAt(0) ?? 0;
    if (code >= 32 && code !== 127) printable += ch;
  }
  const cleaned = printable.trim().slice(0, 40);
  return cleaned || fallback;
}

/**
 * Read-only viewer for a single Ready-to-Share greeting.
 *
 * Nothing on this page can edit the greeting or upload anything. The only personalisation is the
 * optional ?to= / ?from= display names, which are rendered as plain text (React escapes them) and are
 * never stored on a server.
 */
const StaticGreetingView = () => {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const greeting = getLibraryGreeting(slug);
  const category = greeting ? getCategory(greeting.category) : undefined;
  const prefersReducedMotion = useReducedMotion();

  const [stage, setStage] = useState<Stage>('cover');
  const [replayKey, setReplayKey] = useState(0);

  // Navigating from one library card to another reuses this component (same route pattern), so the
  // previous stage would otherwise carry over and hide the new greeting behind its cover.
  useEffect(() => {
    setStage('cover');
    setReplayKey(0);
  }, [slug]);

  const toName = cleanName(searchParams.get('to'), 'you');
  const fromName = cleanName(searchParams.get('from'), 'A friend');

  const path = greeting ? libraryPath(greeting.slug) : '/ready-to-share';
  const shareUrl = useMemo(() => {
    if (!greeting) return '';
    const params = new URLSearchParams();
    if (searchParams.get('to')) params.set('to', toName);
    if (searchParams.get('from')) params.set('from', fromName);
    const qs = params.toString();
    return absoluteLibraryUrl(`${path}${qs ? `?${qs}` : ''}`);
  }, [greeting, path, searchParams, toName, fromName]);

  useEffect(() => {
    if (!greeting || !category) return;
    applyPageMeta({
      title: `${greeting.title} — ${category.name} greeting`,
      description: greeting.message.slice(0, 155),
      url: absoluteLibraryUrl(path),
      type: 'article',
    });
    setStructuredData({
      '@context': 'https://schema.org',
      '@type': 'CreativeWork',
      name: greeting.title,
      abstract: greeting.message,
      genre: category.name,
      inLanguage: 'en',
      isAccessibleForFree: true,
      publisher: { '@type': 'Organization', name: 'Special Wishes' },
    });
    return () => setStructuredData(null);
  }, [greeting, category, path]);

  useEffect(() => {
    if (!greeting) {
      applyPageMeta({ title: 'Greeting not found', noIndex: true });
      setStructuredData(null);
    }
  }, [greeting]);

  if (!greeting || !category) {
    return <NotFoundBody />;
  }

  const config = libraryConfig(greeting);
  const canAnimate = librarySceneAllowed(greeting) && config.scene !== null;
  const gradient = category.gradient;

  const open = () => {
    if (canAnimate && !prefersReducedMotion) {
      setStage('animation');
    } else {
      setStage('card');
    }
  };

  const playAnyway = () => {
    setReplayKey((k) => k + 1);
    setStage('animation');
  };

  const setNames = (to: string, from: string) => {
    const next = new URLSearchParams(searchParams);
    if (to.trim()) next.set('to', to.trim().slice(0, 40));
    else next.delete('to');
    if (from.trim()) next.set('from', from.trim().slice(0, 40));
    else next.delete('from');
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-cream to-champagne/30 greeting-light">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3">
          <Link
            to={category ? `/ready-to-share/category/${category.id}` : '/ready-to-share'}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm font-medium text-primary hover:bg-primary/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> {category.name} greetings
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-primary">
            <Sparkles className="h-3 w-3" aria-hidden="true" /> Read-only
          </span>
        </div>
      </header>

      <AdRailsLayout>
        <main className="mx-auto max-w-4xl px-4 py-6">
          <MobileAdBanner className="mb-4" />

          {stage === 'cover' && (
            <section
              className={cn('relative overflow-hidden rounded-3xl bg-gradient-to-br p-8 text-center text-white shadow-xl sm:p-14', gradient)}
              aria-labelledby="greeting-title"
            >
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_20%_20%,white,transparent_35%),radial-gradient(circle_at_80%_70%,white,transparent_30%)]" />
              <div className="relative">
                <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-white/20 ring-1 ring-white/40 backdrop-blur-sm">
                  <CategoryIcon id={category.id} className="h-10 w-10 text-white" strokeWidth={1.6} />
                </span>
                <p className="mt-4 text-xs font-semibold uppercase tracking-[0.2em] text-white/80">
                  {category.name} • {sceneTitle(greeting)}
                </p>
                <h1 id="greeting-title" className="mx-auto mt-2 max-w-xl font-display text-3xl font-bold sm:text-4xl">
                  {greeting.title}
                </h1>
                <p className="mx-auto mt-3 max-w-md text-sm text-white/85">For {toName}, from {fromName}.</p>
                <Button type="button" size="lg" variant="glass" className="mt-8" onClick={open}>
                  Open greeting <ArrowRight aria-hidden="true" />
                </Button>
                {canAnimate && prefersReducedMotion && (
                  <p className="mt-3 text-xs text-white/80">
                    Motion is reduced on this device.{' '}
                    <button type="button" onClick={playAnyway} className="underline underline-offset-2 hover:text-white">
                      Play the animation anyway
                    </button>
                  </p>
                )}
              </div>
            </section>
          )}

          {stage === 'animation' && canAnimate && (
            <div className="overflow-hidden rounded-3xl shadow-xl">
              <AnimationStage
                key={replayKey}
                animationId={config.scene}
                config={config}
                recipientName={toName}
                senderName={fromName}
                title={greeting.title}
                message={greeting.message}
                onContinue={() => setStage('card')}
                continueLabel="Read the message"
              />
            </div>
          )}

          {stage === 'card' && (
            <section aria-labelledby="card-title" className="glass-card overflow-hidden rounded-3xl shadow-xl">
              <div className={cn('flex items-center justify-between gap-3 bg-gradient-to-r px-6 py-4 text-white', gradient)}>
                <p className="text-xs font-semibold uppercase tracking-[0.2em]">
                  {category.name} • {greeting.tone}
                </p>
                <button
                  type="button"
                  onClick={() => { setReplayKey((k) => k + 1); setStage('animation'); }}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full bg-black/20 px-3 py-1 text-xs font-semibold text-white ring-1 ring-white/40 backdrop-blur hover:bg-black/30',
                    !canAnimate && 'hidden',
                  )}
                >
                  <RefreshCw className="h-3 w-3" aria-hidden="true" /> Replay animation
                </button>
              </div>

              <div className="px-6 py-8 sm:px-10 sm:py-12">
                <span className={cn('inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-sm', gradient)}>
                  <CategoryIcon id={category.id} className="h-7 w-7" strokeWidth={1.75} />
                </span>
                <h1 id="card-title" className="mt-3 font-display text-3xl font-bold text-foreground sm:text-4xl">
                  {greeting.title}
                </h1>
                <p className="mt-5 whitespace-pre-line text-lg leading-relaxed text-foreground/90">{greeting.message}</p>
                <p className="mt-6 text-right font-display text-xl text-primary">— {fromName}</p>
                <p className="mt-1 text-right text-xs uppercase tracking-wide text-muted-foreground">for {toName}</p>

                <hr className="my-8 border-border/60" />

                <h2 className="font-display text-lg font-bold">Send this greeting</h2>
                <p className="mb-3 mt-1 text-sm text-muted-foreground">
                  Share the link below. The person who opens it sees this card — nothing to download, no sign-in.
                </p>
                <LibraryShareRow url={shareUrl} title={greeting.title} />

                <details className="mt-6 rounded-xl border border-border/60 bg-background/60 p-4">
                  <summary className="cursor-pointer text-sm font-medium">
                    <UserRound className="mr-1 inline h-4 w-4" aria-hidden="true" /> Personalise the names on the link
                  </summary>
                  <form
                    className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto]"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const form = e.currentTarget;
                      const to = (form.elements.namedItem('to') as HTMLInputElement).value;
                      const from = (form.elements.namedItem('from') as HTMLInputElement).value;
                      setNames(to, from);
                    }}
                  >
                    <label className="text-sm">
                      <span className="mb-1 block text-xs font-medium text-muted-foreground">To</span>
                      <input
                        name="to"
                        defaultValue={searchParams.get('to') ? toName : ''}
                        maxLength={40}
                        placeholder="Their name"
                        className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                      />
                    </label>
                    <label className="text-sm">
                      <span className="mb-1 block text-xs font-medium text-muted-foreground">From</span>
                      <input
                        name="from"
                        defaultValue={searchParams.get('from') ? fromName : ''}
                        maxLength={40}
                        placeholder="Your name"
                        className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                      />
                    </label>
                    <Button type="submit" variant="outline" className="h-10 self-end">
                      Apply
                    </Button>
                  </form>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Names stay in the link only. Nothing is saved on our servers.
                  </p>
                </details>
              </div>

              <div className="border-t border-border/60 bg-background/60 px-6 py-5 text-center">
                <p className="text-sm text-muted-foreground">Created with Special Wishes</p>
                <Link
                  to={`/create?occasion=${encodeURIComponent(category.occasion)}`}
                  className="mt-2 inline-flex h-10 items-center rounded-lg bg-gradient-to-r from-primary to-coral px-5 text-sm font-semibold text-white shadow hover:opacity-95"
                >
                  Create one like this <ArrowRight className="ml-1 h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </section>
          )}

          <div className="mt-6 flex flex-wrap justify-center gap-3 text-sm">
            <Link to="/ready-to-share" className="text-primary hover:underline">Browse all greetings</Link>
            <span aria-hidden="true" className="text-muted-foreground/40">•</span>
            <Link to="/animations" className="text-primary hover:underline">Animation gallery</Link>
          </div>
        </main>
      </AdRailsLayout>
    </div>
  );
};

export default StaticGreetingView;
