import { Check, Eye, Heart, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ANIMATIONS } from './animationRegistry';
import { AnimationThumbnail } from './AnimationThumbnail';
import type { AnimationId } from './animationTypes';

interface Props {
  id: AnimationId;
  selected: boolean;
  suggested?: boolean;
  /** When set, the animation cannot be selected and this explains why. */
  disabledReason?: string;
  favorite?: boolean;
  onToggleFavorite?: (id: AnimationId) => void;
  onPreview: (id: AnimationId) => void;
  onSelect: (id: AnimationId) => void;
}

export function AnimationCard({ id, selected, suggested, disabledReason, favorite, onToggleFavorite, onPreview, onSelect }: Props) {
  const meta = ANIMATIONS[id];
  const headingId = `anim-${id}-title`;
  return (
    <article
      aria-labelledby={headingId}
      data-animation-card={id}
      data-selected={selected}
      className={cn(
        'group flex flex-col overflow-hidden rounded-2xl border bg-white/90 dark:bg-slate-900/80 shadow-card transition-shadow hover:shadow-elevated card-hover',
        selected ? 'border-primary ring-2 ring-primary/40' : 'border-border',
      )}
    >
      <div className="relative aspect-[8/5] overflow-hidden bg-neutral-900">
        <AnimationThumbnail id={id} />
        {selected && (
          <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-[hsl(350_82%_42%)] px-2.5 py-1 text-xs font-semibold text-white shadow">
            <Check className="h-3 w-3" aria-hidden="true" /> Selected
          </span>
        )}
        {onToggleFavorite && (
          <button
            type="button"
            onClick={() => onToggleFavorite(id)}
            aria-pressed={!!favorite}
            aria-label={favorite ? `Remove ${meta.title} from favourites` : `Add ${meta.title} to favourites`}
            title={favorite ? 'Remove from favourites' : 'Add to favourites'}
            className={cn(
              'absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full border shadow transition-colors',
              favorite
                ? 'border-[hsl(350_82%_55%)] bg-[hsl(350_82%_50%)] text-white'
                : 'border-white/40 bg-black/40 text-white/90 hover:bg-black/60',
            )}
          >
            <Heart className={cn('h-4 w-4', favorite && 'fill-current')} aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 id={headingId} className="font-display text-lg font-semibold leading-snug">{meta.title}</h3>
          {suggested && !selected && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium text-foreground">
              <Sparkles className="h-3 w-3 text-primary" aria-hidden="true" /> Suggested
            </span>
          )}
        </div>
        <p className="text-sm text-muted-foreground">{meta.description}</p>
        <ul className="flex flex-wrap gap-1.5" aria-label="Suitable occasions">
          {meta.occasionLabels.map((o) => (
            <li key={o} className="rounded-full bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">{o}</li>
          ))}
        </ul>
        {disabledReason && <p className="text-xs text-muted-foreground">{disabledReason}</p>}
        <div className="mt-auto flex gap-2 pt-2">
          <Button type="button" variant="outline" size="sm" className="flex-1" onClick={() => onPreview(id)} aria-label={`Preview ${meta.title}`}>
            <Eye aria-hidden="true" /> Preview
          </Button>
          <Button
            type="button"
            variant={selected ? 'default' : 'gradient'}
            size="sm"
            className={cn('flex-1', selected && 'bg-[hsl(350_82%_42%)] text-white hover:bg-[hsl(350_82%_36%)] disabled:opacity-100')}
            disabled={!!disabledReason}
            aria-pressed={selected}
            onClick={() => onSelect(id)}
            aria-label={selected ? `${meta.title} is selected` : `Select ${meta.title}`}
          >
            {selected ? <><Check aria-hidden="true" /> Selected</> : 'Select'}
          </Button>
        </div>
      </div>
    </article>
  );
}
