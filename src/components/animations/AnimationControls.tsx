import { Pause, Play, RotateCcw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Props {
  playing: boolean;
  onTogglePlay: () => void;
  onReplay: () => void;
  onClose?: () => void;
}

export function AnimationControls({ playing, onTogglePlay, onReplay, onClose }: Props) {
  return (
    <div role="group" aria-label="Animation controls" className="flex flex-wrap items-center gap-2">
      <Button type="button" variant="outline" size="sm" onClick={onReplay}>
        <RotateCcw aria-hidden="true" /> Replay
      </Button>
      <Button type="button" variant="outline" size="sm" onClick={onTogglePlay} aria-pressed={!playing}>
        {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
        {playing ? 'Pause' : 'Resume'}
      </Button>
      {onClose && (
        <Button type="button" variant="ghost" size="sm" onClick={onClose} aria-label="Close preview">
          <X aria-hidden="true" /> Close
        </Button>
      )}
    </div>
  );
}
