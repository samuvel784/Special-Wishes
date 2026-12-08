import { useState } from 'react';
import type { AnimationId } from '@/components/animations/animationTypes';
import { AnimationGallery } from '@/components/animations/AnimationGallery';
import { MixPreviewModal } from '@/components/animations/MixPreviewModal';
import { EFFECT_LIST } from '@/components/animations/effects/effectRegistry';
import { THEME_LIST } from '@/components/animations/themes';
import type { IntensityId, SpeedId } from '@/components/animations/animationConfig';
import type { EffectId } from '@/components/animations/effects/effectRegistry';
import type { ThemeId } from '@/components/animations/themes';
import { Button } from '@/components/ui/button';
import { Occasion } from '@/types/greeting';
import { Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface AnimationExtras {
  effect: EffectId;
  theme: ThemeId;
  speed: SpeedId;
  intensity: IntensityId;
}

interface AnimationSectionProps {
  animationId: AnimationId | null;
  setAnimationId: (id: AnimationId | null) => void;
  extras: AnimationExtras;
  setExtras: React.Dispatch<React.SetStateAction<AnimationExtras>>;
  currentOccasion?: Occasion;
}

const SPEEDS: { id: SpeedId; label: string }[] = [
  { id: 'slow', label: 'Slow' },
  { id: 'normal', label: 'Normal' },
  { id: 'fast', label: 'Fast' },
];

const INTENSITIES: { id: IntensityId; label: string }[] = [
  { id: 'subtle', label: 'Subtle' },
  { id: 'balanced', label: 'Balanced' },
  { id: 'rich', label: 'Rich' },
];

function Chip({
  active,
  onClick,
  children,
  title,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  title?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      title={title}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs sm:text-sm transition-colors',
        active
          ? 'border-primary bg-primary/15 text-foreground font-medium'
          : 'border-border/70 bg-background/60 text-muted-foreground hover:border-primary/50 hover:text-foreground',
      )}
    >
      {children}
    </button>
  );
}

export function AnimationSection({ animationId, setAnimationId, extras, setExtras, currentOccasion }: AnimationSectionProps) {
  const [mixOpen, setMixOpen] = useState(false);
  const set = <K extends keyof AnimationExtras>(key: K, value: AnimationExtras[K]) =>
    setExtras((prev) => ({ ...prev, [key]: value }));

  return (
    <section aria-labelledby="animation-heading" className="glass-card rounded-xl sm:rounded-2xl p-4 sm:p-6 space-y-4 animate-fade-up">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 id="animation-heading" className="text-sm sm:text-base font-medium flex items-center gap-2">
            <Sparkles className="w-4 h-4" aria-hidden="true" /> Celebration Animation
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Your recipient sees this after the letter. Previewing is free and saves nothing.
          </p>
        </div>
        {animationId && (
          <Button type="button" variant="ghost" size="sm" onClick={() => setAnimationId(null)}>
            Use classic card
          </Button>
        )}
      </div>

      <AnimationGallery
        selectedId={animationId}
        onSelect={setAnimationId}
        occasion={currentOccasion?.id ?? null}
        initialLimit={6}
        className="sm:grid-cols-2 xl:grid-cols-2"
      />

      {animationId ? (
        <div className="space-y-4 rounded-xl border border-border/60 bg-background/40 p-3 sm:p-4">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Ambient effect</p>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Ambient effect">
              {EFFECT_LIST.map((e) => (
                <Chip key={e.id} active={extras.effect === e.id} onClick={() => set('effect', e.id)}>
                  <span aria-hidden="true">{e.icon}</span> {e.name}
                </Chip>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Theme</p>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Theme">
              {THEME_LIST.map((t) => (
                <Chip key={t.id} active={extras.theme === t.id} onClick={() => set('theme', t.id)}>
                  <span
                    aria-hidden="true"
                    className="inline-block h-3.5 w-3.5 rounded-full ring-1 ring-black/10"
                    style={{ background: t.swatch }}
                  />
                  {t.name}
                </Chip>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-3">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Speed</p>
              <div className="flex gap-1.5" role="group" aria-label="Animation speed">
                {SPEEDS.map((s) => (
                  <Chip key={s.id} active={extras.speed === s.id} onClick={() => set('speed', s.id)}>
                    {s.label}
                  </Chip>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Effect intensity</p>
              <div className="flex gap-1.5" role="group" aria-label="Effect intensity">
                {INTENSITIES.map((i) => (
                  <Chip key={i.id} active={extras.intensity === i.id} onClick={() => set('intensity', i.id)}>
                    {i.label}
                  </Chip>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-3">
            <p className="text-xs text-muted-foreground">
              Scene + effect + theme are layered together. The gallery preview shows the scene alone.
            </p>
            <Button type="button" variant="outline" size="sm" onClick={() => setMixOpen(true)}>
              <Sparkles className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" /> Preview full mix
            </Button>
          </div>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">
          Pick a scene above to unlock ambient effects, themes and playback controls.
        </p>
      )}

      <MixPreviewModal
        config={mixOpen && animationId ? { scene: animationId, ...extras } : null}
        onClose={() => setMixOpen(false)}
      />
    </section>
  );
}
