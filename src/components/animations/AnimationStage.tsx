import { useState } from 'react';
import { ArrowRight, Pause, Play, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AnimationRenderer } from './AnimationRenderer';
import type { AnimationConfig } from './animationConfig';

interface Props {
  animationId?: unknown;
  /** Full three-layer selection. Takes precedence over animationId. */
  config?: AnimationConfig;
  recipientName: string;
  senderName: string;
  title: string;
  message: string;
  onContinue: () => void;
  /** Shown if the animation id is unknown or the animation crashes: lets the viewer carry on regardless. */
  continueLabel?: string;
}

/**
 * The recipient-facing animation moment. Lives inside the greeting column, so ads (which sit in side
 * rails outside this column) can never overlap it.
 */
export function AnimationStage({ animationId, config, recipientName, senderName, title, message, onContinue, continueLabel = 'Continue' }: Props) {
  const [playing, setPlaying] = useState(true);
  const [replayKey, setReplayKey] = useState(0);
  return (
    <div className="relative h-[100svh] min-h-[480px] w-full bg-neutral-950" data-testid="greeting-animation-stage">
      <AnimationRenderer
        animationId={animationId}
        config={config}
        recipientName={recipientName}
        senderName={senderName}
        title={title}
        message={message}
        playing={playing}
        replayKey={replayKey}
        fallback={null}
      />
      <div role="group" aria-label="Animation controls" className="absolute right-3 top-3 z-30 flex flex-wrap justify-end gap-2">
        <Button type="button" size="sm" variant="secondary" className="bg-white/15 text-white backdrop-blur hover:bg-white/25" onClick={() => { setPlaying(true); setReplayKey((k) => k + 1); }}>
          <RotateCcw aria-hidden="true" /> Replay
        </Button>
        <Button type="button" size="sm" variant="secondary" className="bg-white/15 text-white backdrop-blur hover:bg-white/25" onClick={() => setPlaying((p) => !p)} aria-pressed={!playing}>
          {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />} {playing ? 'Pause' : 'Resume'}
        </Button>
        <Button type="button" size="sm" variant="gradient" onClick={onContinue}>
          {continueLabel} <ArrowRight aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
