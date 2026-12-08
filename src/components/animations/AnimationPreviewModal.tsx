import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ANIMATIONS } from './animationRegistry';
import { AnimationRenderer } from './AnimationRenderer';
import { AnimationControls } from './AnimationControls';
import { SAMPLE_PREVIEW, type AnimationId } from './animationTypes';

interface Props {
  /** null = closed. Only ONE animation is ever mounted, and only while this is open. */
  animationId: AnimationId | null;
  onClose: () => void;
  onSelect?: (id: AnimationId) => void;
  selected?: boolean;
  selectDisabledReason?: string;
}

/**
 * Preview is a pure display: it uses the clearly-labelled sample data and never touches tokens,
 * the database or any saved greeting.
 */
export function AnimationPreviewModal({ animationId, onClose, onSelect, selected, selectDisabledReason }: Props) {
  const [playing, setPlaying] = useState(true);
  const [replayKey, setReplayKey] = useState(0);

  useEffect(() => { if (animationId) { setPlaying(true); setReplayKey((k) => k + 1); } }, [animationId]);

  const meta = animationId ? ANIMATIONS[animationId] : null;
  return (
    <Dialog open={!!animationId} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-h-[96vh] w-[96vw] max-w-[96vw] gap-3 overflow-y-auto overscroll-contain p-3 sm:max-w-4xl sm:p-5">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">{meta?.title ?? 'Preview'}</DialogTitle>
          <DialogDescription>
            Sample preview only (Recipient: {SAMPLE_PREVIEW.recipientName}, Sender: {SAMPLE_PREVIEW.senderName}). Nothing is saved and no tokens are used.
          </DialogDescription>
        </DialogHeader>
        <div className="relative h-[min(62vh,520px)] min-h-[320px] w-full overflow-hidden rounded-xl bg-neutral-950" data-testid="animation-stage">
          {animationId && (
            <AnimationRenderer animationId={animationId} {...SAMPLE_PREVIEW} playing={playing} replayKey={replayKey} />
          )}
          <span className="pointer-events-none absolute left-2 top-2 z-20 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white/90">Sample preview</span>
        </div>
        {meta?.interactiveHint && <p className="text-center text-sm text-muted-foreground">{meta.interactiveHint}</p>}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <AnimationControls playing={playing} onTogglePlay={() => setPlaying((p) => !p)} onReplay={() => { setPlaying(true); setReplayKey((k) => k + 1); }} onClose={onClose} />
          {onSelect && animationId && (
            <Button type="button" variant="gradient" size="sm" disabled={!!selectDisabledReason || selected} onClick={() => { onSelect(animationId); onClose(); }}>
              {selected ? 'Already selected' : 'Use this animation'}
            </Button>
          )}
        </div>
        {selectDisabledReason && <p className="text-xs text-muted-foreground">{selectDisabledReason}</p>}
      </DialogContent>
    </Dialog>
  );
}
