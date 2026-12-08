import { useState, useEffect } from 'react';
import { Volume2, VolumeX, Play } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  getBackgroundAudio,
  isMuted,
  isStarted,
  markStarted,
  subscribeAudio,
  toggleMuted,
} from '@/lib/backgroundAudio';

interface MusicPlayerProps {
  musicUrl?: string;
}

/**
 * Floating control for the greeting's background track.
 *
 * The audio element itself lives in `lib/backgroundAudio` so the gate that starts it and this
 * control share one track. The previous version created its own element, which meant a second
 * copy of the song (or a silent control) depending on which component mounted first.
 */
const MusicPlayer = ({ musicUrl }: MusicPlayerProps) => {
  const [isPlaying, setIsPlaying] = useState(isStarted());
  const [isMutedState, setIsMutedState] = useState(isMuted());
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeAudio(() => {
      setIsPlaying(isStarted());
      setIsMutedState(isMuted());
    });
    // The greeting's audio may already be playing when this control appears.
    setIsPlaying(isStarted());
    setIsMutedState(isMuted());
    return unsubscribe;
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 500);
    return () => clearTimeout(timer);
  }, []);

  if (!musicUrl) return null;

  const handlePlay = () => {
    const audio = getBackgroundAudio(musicUrl);
    audio
      .play()
      .then(() => {
        audio.volume = 0.6;
        markStarted(true);
      })
      .catch(() => markStarted(false));
  };

  const handleToggleMute = () => {
    const nowMuted = toggleMuted();
    setIsMutedState(nowMuted);
  };

  return (
    <div
      className={cn(
        'fixed top-4 right-4 z-50 flex items-center gap-2 px-3 py-2 rounded-full transition-all duration-700',
        'bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-white/50 dark:border-white/10 shadow-lg',
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-10'
      )}
    >
      {/* Animated music visualizer bars */}
      <div className="flex items-end gap-0.5 h-4" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="w-0.5 bg-gradient-to-t from-primary to-coral rounded-full transition-all"
            style={{
              height: isPlaying && !isMutedState ? `${8 + Math.sin(Date.now() / 200 + i) * 6}px` : '3px',
              animation: isPlaying && !isMutedState ? `pulse 0.5s ease-in-out ${i * 0.1}s infinite alternate` : 'none',
            }}
          />
        ))}
      </div>

      {/* Play button - only shows if the track was skipped or paused */}
      {!isPlaying ? (
        <button
          type="button"
          onClick={handlePlay}
          aria-label="Play background music"
          className={cn(
            'w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300',
            'bg-gradient-to-br from-primary to-coral text-white shadow-md',
            'hover:scale-110 active:scale-95'
          )}
        >
          <Play className="w-3 h-3 ml-0.5" />
        </button>
      ) : (
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center bg-gradient-to-br from-primary to-coral text-white shadow-md"
          aria-hidden="true"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
        </div>
      )}

      {/* Mute button */}
      <button
        type="button"
        onClick={handleToggleMute}
        aria-label={isMutedState ? 'Unmute background music' : 'Mute background music'}
        aria-pressed={isMutedState}
        className={cn(
          'w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300',
          'bg-secondary text-secondary-foreground',
          'hover:scale-110 active:scale-95'
        )}
      >
        {isMutedState ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
      </button>
    </div>
  );
};

export default MusicPlayer;
