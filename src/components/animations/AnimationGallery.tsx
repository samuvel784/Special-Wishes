import { useMemo, useState } from 'react';
import { Dices, Heart, Search, X, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { OccasionType } from '@/types/greeting';
import { cn } from '@/lib/utils';
import {
  ANIMATION_LIST,
  SCENE_GROUPS,
  SCENE_GROUP_OF,
  getFavoriteAnimations,
  isAnimationAllowedForOccasion,
  toggleFavoriteAnimation,
  type SceneGroupId,
} from './animationRegistry';
import { AnimationCard } from './AnimationCard';
import { AnimationPreviewModal } from './AnimationPreviewModal';
import type { AnimationId } from './animationTypes';

interface Props {
  selectedId: AnimationId | null;
  onSelect: (id: AnimationId) => void;
  /** Occasion context (creation form). Used to flag suggestions and to lock holiday-only scenes. */
  occasion?: OccasionType | string | null;
  /** Creation form: start with this many cards and expand on demand. */
  initialLimit?: number;
  className?: string;
}

const OCCASION_NAME: Record<string, string> = {
  christmas: 'Christmas',
  diwali: 'Diwali',
  halloween: 'Halloween',
  easter: 'Easter',
  'valentines-day': "Valentine's Day",
};

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/**
 * All scenes as cards (never running at once). Search, group filters, favourites and a
 * "surprise me" pick keep 24 scenes browsable; preview opens ONE scene in a modal.
 */
export function AnimationGallery({ selectedId, onSelect, occasion, initialLimit, className }: Props) {
  const [previewId, setPreviewId] = useState<AnimationId | null>(null);
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<'all' | SceneGroupId>('all');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [favorites, setFavorites] = useState<AnimationId[]>(() => getFavoriteAnimations());
  const [expanded, setExpanded] = useState(!initialLimit);

  const allowed = (id: AnimationId) => occasion === undefined || isAnimationAllowedForOccasion(id, occasion);

  const reasonFor = (id: AnimationId) => {
    if (allowed(id)) return undefined;
    const only = ANIMATION_LIST.find((m) => m.id === id)?.onlyFor ?? [];
    const names = only.map((o) => OCCASION_NAME[o] ?? o).join(' or ');
    return `Only available for ${names} greetings.`;
  };

  const visible = useMemo(() => {
    const q = norm(query.trim());
    return ANIMATION_LIST.filter((m) => {
      if (group !== 'all' && SCENE_GROUP_OF[m.id] !== group) return false;
      if (onlyFavorites && !favorites.includes(m.id)) return false;
      if (!q) return true;
      return norm([m.title, m.description, ...m.occasionLabels].join(' ')).includes(q);
    });
  }, [query, group, onlyFavorites, favorites]);

  const toggleFav = (id: AnimationId) => setFavorites(toggleFavoriteAnimation(id));

  const surprise = () => {
    const pool = ANIMATION_LIST.filter((m) => m.id !== selectedId && allowed(m.id));
    if (!pool.length) return;
    const pickOne = pool[Math.floor(Math.random() * pool.length)];
    onSelect(pickOne.id);
    setPreviewId(pickOne.id);
  };

  const shown = expanded || !initialLimit ? visible : visible.slice(0, initialLimit);
  const canToggle = !!initialLimit && visible.length > initialLimit;

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 rounded-xl border border-border/60 bg-background/50 p-2.5 sm:p-3">
        <div className="flex flex-wrap items-center gap-2">
          <label className="relative min-w-[180px] flex-1">
            <span className="sr-only">Search animations</span>
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search scenes…"
              className="h-9 w-full rounded-lg border border-border/70 bg-background/80 pl-8 pr-3 text-sm outline-none focus:border-primary/60"
            />
          </label>
          <button
            type="button"
            onClick={surprise}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border/70 bg-background/80 px-3 text-sm font-medium transition-colors hover:border-primary/60"
          >
            <Dices className="h-4 w-4" aria-hidden="true" /> Surprise me
          </button>
          <button
            type="button"
            onClick={() => setOnlyFavorites((v) => !v)}
            aria-pressed={onlyFavorites}
            className={cn(
              'inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors',
              onlyFavorites
                ? 'border-[hsl(350_82%_55%)] bg-[hsl(350_82%_50%)] text-white'
                : 'border-border/70 bg-background/80 hover:border-primary/60',
            )}
          >
            <Heart className={cn('h-4 w-4', onlyFavorites && 'fill-current')} aria-hidden="true" />
            Favourites{favorites.length ? ` (${favorites.length})` : ''}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <FilterChip active={group === 'all'} onClick={() => setGroup('all')}>All scenes</FilterChip>
          {SCENE_GROUPS.map((g) => (
            <FilterChip key={g.id} active={group === g.id} onClick={() => setGroup(g.id)}>{g.label}</FilterChip>
          ))}
          {(query || group !== 'all' || onlyFavorites) && (
            <button
              type="button"
              onClick={() => { setQuery(''); setGroup('all'); setOnlyFavorites(false); }}
              className="ml-auto inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" /> Reset
            </button>
          )}
        </div>
        <p className="text-xs text-muted-foreground" aria-live="polite">
          Showing {shown.length} of {ANIMATION_LIST.length} scenes
        </p>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          No scenes match that search.
          {onlyFavorites && ' Add some favourites with the heart button first.'}
        </div>
      ) : (
        <div className={cn('grid gap-4 sm:grid-cols-2 xl:grid-cols-3', className)} data-testid="animation-gallery">
          {shown.map((m) => (
            <AnimationCard
              key={m.id}
              id={m.id}
              selected={selectedId === m.id}
              suggested={!!occasion && m.suggestedFor.includes(occasion as OccasionType)}
              disabledReason={reasonFor(m.id)}
              favorite={favorites.includes(m.id)}
              onToggleFavorite={toggleFav}
              onPreview={setPreviewId}
              onSelect={onSelect}
            />
          ))}
          {!expanded && canToggle && (
            <div className="col-span-full flex items-center justify-center rounded-2xl border border-dashed border-border bg-background/40 p-6">
              <Button type="button" variant="outline" size="sm" onClick={() => setExpanded(true)}>
                <ChevronDown className="mr-1.5 h-4 w-4" aria-hidden="true" /> Show more animations
              </Button>
            </div>
          )}
          {expanded && canToggle && (
            <div className="col-span-full flex items-center justify-center rounded-2xl border border-dashed border-border bg-background/40 p-6">
              <Button type="button" variant="outline" size="sm" onClick={() => setExpanded(false)}>
                <ChevronUp className="mr-1.5 h-4 w-4" aria-hidden="true" /> Show less
              </Button>
            </div>
          )}
        </div>
      )}

      <AnimationPreviewModal
        animationId={previewId}
        onClose={() => setPreviewId(null)}
        onSelect={onSelect}
        selected={!!previewId && selectedId === previewId}
        selectDisabledReason={previewId ? reasonFor(previewId) : undefined}
      />
    </div>
  );
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'rounded-full border px-2.5 py-1 text-xs transition-colors',
        active
          ? 'border-primary bg-primary/15 font-medium text-foreground'
          : 'border-border/70 bg-background/60 text-muted-foreground hover:border-primary/50 hover:text-foreground',
      )}
    >
      {children}
    </button>
  );
}
