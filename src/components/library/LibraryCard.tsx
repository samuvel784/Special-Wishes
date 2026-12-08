import { Link } from 'react-router-dom';
import { ArrowRight, Play } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { LibraryGreeting } from '@/data/staticGreetings';
import { getCategory, libraryPath, sceneTitle } from '@/data/staticGreetings';
import { AnimationThumbnail } from '@/components/animations/AnimationThumbnail';
import type { AnimationId } from '@/components/animations/animationTypes';
import { getCategoryIcon } from './categoryIcons';

interface Props {
  greeting: LibraryGreeting;
  className?: string;
}

/**
 * A single read-only library card. Purely presentational: the whole card links to the viewer, and
 * nothing here can upload, edit or change the greeting.
 */
export function LibraryCard({ greeting, className }: Props) {
  const category = getCategory(greeting.category);
  const gradient = category?.gradient ?? 'from-primary to-coral';
  const Icon = getCategoryIcon(greeting.category);

  return (
    <Link
      to={libraryPath(greeting.slug)}
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-2xl border border-border/60 bg-card text-left shadow-sm transition-all',
        'hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
        className,
      )}
      aria-label={`Open greeting: ${greeting.title}`}
    >
      <div className={cn('relative h-36 overflow-hidden bg-gradient-to-br', gradient)}>
        <div className="absolute inset-0 transition-transform duration-500 group-hover:scale-105 motion-reduce:transform-none">
          <AnimationThumbnail id={greeting.animation as AnimationId} />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/5 to-black/15" aria-hidden="true" />
        <span className="absolute left-3 top-3 flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 text-white shadow-sm ring-1 ring-white/40 backdrop-blur-sm">
          <Icon className="h-5 w-5" aria-hidden="true" strokeWidth={1.75} />
        </span>
        <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-black/40 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur">
          <Play className="h-3 w-3" aria-hidden="true" /> {sceneTitle(greeting)}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-primary">
          <span>{category?.name ?? 'Greeting'}</span>
          <span className="text-muted-foreground/50" aria-hidden="true">•</span>
          <span className="text-muted-foreground">{greeting.tone}</span>
        </div>
        <h3 className="font-display text-lg font-bold leading-snug text-foreground">{greeting.title}</h3>
        <p className="line-clamp-3 text-sm text-muted-foreground">{greeting.message}</p>
        <span className="mt-auto inline-flex items-center gap-1 pt-2 text-sm font-medium text-primary">
          Open &amp; share <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}
