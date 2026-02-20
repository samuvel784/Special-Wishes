import { useState, useRef, useEffect, useCallback } from 'react';
import { Volume2, VolumeX, Play } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MusicPlayerProps {
  musicUrl?: string;
  autoPlay?: boolean;
}

// Singleton to prevent multiple audio instances
let globalAudioInstance: HTMLAudioElement | null = null;
let globalIsPlaying = false;

const MusicPlayer = ({ musicUrl, autoPlay = true }: MusicPlayerProps) => {
  const [isPlaying, setIsPlaying] = useState(globalIsPlaying);
  const [isMuted, setIsMuted] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const fadeIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const hasInitialized = useRef(false);

  // Fade in volume
  const fadeIn = useCallback(() => {
    if (!globalAudioInstance) return;
    
    globalAudioInstance.volume = 0;
    
    if (fadeIntervalRef.current) {
      clearInterval(fadeIntervalRef.current);
    }
    
    fadeIntervalRef.current = setInterval(() => {
      if (globalAudioInstance) {
        const newVolume = Math.min(globalAudioInstance.volume + 0.05, 0.7);
        globalAudioInstance.volume = newVolume;
        
        if (newVolume >= 0.7) {
          if (fadeIntervalRef.current) {
            clearInterval(fadeIntervalRef.current);
          }
        }
      }
    }, 100);
  }, []);

  useEffect(() => {
    if (!musicUrl || hasInitialized.current) return;
    hasInitialized.current = true;

    // Clean up any existing instance
    if (globalAudioInstance && globalAudioInstance.src !== musicUrl) {
      globalAudioInstance.pause();
      globalAudioInstance = null;
      globalIsPlaying = false;
    }

    // Create new audio instance if needed
    if (!globalAudioInstance) {
      globalAudioInstance = new Audio(musicUrl);
      globalAudioInstance.loop = true;
      globalAudioInstance.volume = 0;
    }

    // Try autoplay
    if (autoPlay && !globalIsPlaying) {
      globalAudioInstance.play()
        .then(() => {
          globalIsPlaying = true;
          setIsPlaying(true);
          fadeIn();
        })
        .catch(() => {
          setIsPlaying(false);
        });
    }
    
    // Show player after a short delay
    setTimeout(() => setIsVisible(true), 500);

    return () => {
      if (fadeIntervalRef.current) {
        clearInterval(fadeIntervalRef.current);
      }
    };
  }, [musicUrl, autoPlay, fadeIn]);

  // Sync state with global
  useEffect(() => {
    setIsPlaying(globalIsPlaying);
  }, []);

  const handlePlay = () => {
    if (globalAudioInstance && !globalIsPlaying) {
      globalAudioInstance.play().then(() => {
        globalIsPlaying = true;
        setIsPlaying(true);
        fadeIn();
      });
    }
  };

  const toggleMute = () => {
    if (globalAudioInstance) {
      globalAudioInstance.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  if (!musicUrl) return null;

  return (
    <div
      className={cn(
        "fixed top-4 right-4 z-50 flex items-center gap-2 px-3 py-2 rounded-full transition-all duration-700",
        "bg-white/90 backdrop-blur-xl border border-white/50 shadow-lg",
        isVisible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-10"
      )}
    >
      {/* Animated music visualizer bars */}
      <div className="flex items-end gap-0.5 h-4">
        {[...Array(3)].map((_, i) => (
          <div
            key={i}
            className={cn(
              "w-0.5 bg-gradient-to-t from-primary to-coral rounded-full transition-all"
            )}
            style={{
              height: isPlaying && !isMuted ? `${8 + Math.sin(Date.now() / 200 + i) * 6}px` : '3px',
              animation: isPlaying && !isMuted ? `pulse 0.5s ease-in-out ${i * 0.1}s infinite alternate` : 'none',
            }}
          />
        ))}
      </div>

      {/* Play button - only shows if not playing */}
      {!isPlaying ? (
        <button
          onClick={handlePlay}
          className={cn(
            "w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300",
            "bg-gradient-to-br from-primary to-coral text-white shadow-md",
            "hover:scale-110 active:scale-95"
          )}
        >
          <Play className="w-3 h-3 ml-0.5" />
        </button>
      ) : (
        <div className="w-8 h-8 rounded-full flex items-center justify-center bg-gradient-to-br from-primary to-coral text-white shadow-md">
          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
        </div>
      )}

      {/* Mute button */}
      <button
        onClick={toggleMute}
        className={cn(
          "w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300",
          "bg-secondary text-secondary-foreground",
          "hover:scale-110 active:scale-95"
        )}
      >
        {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
      </button>
    </div>
  );
};

export default MusicPlayer;
