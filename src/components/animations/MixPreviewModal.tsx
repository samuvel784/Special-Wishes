import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ANIMATIONS } from './animationRegistry';
import { AnimationRenderer } from './AnimationRenderer';
import { AnimationControls } from './AnimationControls';
import { SAMPLE_PREVIEW } from './animationTypes';
import { EFFECT_LIST } from './effects/effectRegistry';
import { THEME_LIST } from './themes';
import type { AnimationConfig } from './animationConfig';

interface Props {
  /** null = closed. Only ONE mix is ever mounted, and only while this is open. */
  config: AnimationConfig | null;
  onClose: () => void;
}

const SPEED_LABEL: Record<string, string> = { slow: 'Slow', normal: 'Normal', fast: 'Fast' };
const INTENSITY_LABEL: Record<string, string> = { subtle: 'Subtle', balanced: 'Balanced', rich: 'Rich' };

/**
 * Shows the exact combination the recipient will see: scene + ambient effect + theme + speed.
 * Pure display — sample data only, nothing saved, no tokens used.
 */
export function MixPreviewModal({ config, onClose }: Props) {
  const [playing, setPlaying] = useState(true);
  const [replayKey, setReplayKey] = useState(0);
  const open = !!config && !!config.scene;

  useEffect(() => { if (open) { setPlaying(true); setReplayKey((k) => k + 1); } }, [open, config?.scene, config?.effect, config?.theme, config?.speed, config?.intensity]);

  const scene = config?.scene ? ANIMATIONS[config.scene] : null;
  const effect = EFFECT_LIST.find((e) => e.id === config?.effect);
  const theme = THEME_LIST.find((t) => t.id === config?.theme);

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[96vh] w-[96vw] max-w-[96vw] gap-3 overflow-y-auto overscroll-contain p-3 sm:max-w-4xl sm:p-5">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Your mix: {scene?.title ?? 'Preview'}</DialogTitle>
          <DialogDescription>
            Exactly what your recipient sees — sample names only ({SAMPLE_PREVIEW.recipientName} &amp; {SAMPLE_PREVIEW.senderName}). Nothing is saved.
          </DialogDescription>
        </DialogHeader>
        <div className="relative h-[min(62vh,520px)] min-h-[320px] w-full overflow-hidden rounded-xl bg-neutral-950" data-testid="mix-stage">
          {config && (
            <AnimationRenderer config={config} {...SAMPLE_PREVIEW} playing={playing} replayKey={replayKey} />
          )}
          <span className="pointer-events-none absolute left-2 top-2 z-20 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white/90">Full mix preview</span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <AnimationControls playing={playing} onTogglePlay={() => setPlaying((p) => !p)} onReplay={() => { setPlaying(true); setReplayKey((k) => k + 1); }} onClose={onClose} />
          <Button type="button" variant="outline" size="sm" onClick={onClose}>Close</Button>
        </div>
        {config && (
          <p className="text-center text-xs text-muted-foreground">
            Scene: {scene?.title ?? config.scene} · Effect: {effect?.name ?? 'None'} · Theme: {theme?.name ?? config.theme} · Speed: {SPEED_LABEL[config.speed] ?? config.speed} · Intensity: {INTENSITY_LABEL[config.intensity] ?? config.intensity}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
