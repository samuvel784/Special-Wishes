import { useState, useRef, useEffect, useCallback } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import CinematicBackground from './CinematicBackground';
import './romantic-letter-animation.css';

interface ImageSlideshowProps {
  images: string[];
  onComplete: () => void;
}

const ImageSlideshow = ({ images, onComplete }: ImageSlideshowProps) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [swipeDirection, setSwipeDirection] = useState<'left' | 'right' | null>(null);
  const [displayedIndex, setDisplayedIndex] = useState(0);
  const [isFadingIn, setIsFadingIn] = useState(false);
  const [currentProgress, setCurrentProgress] = useState(0);

  // Refs for stable values in intervals/callbacks
  const isTransitioningRef = useRef(false);
  const currentIndexRef = useRef(0);
  const progressRef = useRef(0);

  // Callbacks / timers. The parent may re-render on unrelated state (music, layout), which used to
  // change onComplete's identity and restart the 6s progress interval from zero. Keeping the latest
  // callback in a ref means the slideshow only restarts when the slide actually changes.
  const onCompleteRef = useRef(onComplete);
  useEffect(() => { onCompleteRef.current = onComplete; }, [onComplete]);

  const transitionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fadeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoAdvanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Every pending timeout is cleared on unmount so nothing can set state on a gone slideshow.
  useEffect(() => () => {
    clearTimeout(transitionTimer.current ?? undefined);
    clearTimeout(fadeTimer.current ?? undefined);
    clearTimeout(autoAdvanceTimer.current ?? undefined);
  }, []);

  // ── FIX: track each image's detected aspect ratio ──────────────────────────
  const [imageAspectRatio, setImageAspectRatio] = useState<number | null>(null);
  // Cache ratios so we don't re-detect on back-navigation
  const aspectRatioCache = useRef<Record<number, number>>({});
  // ───────────────────────────────────────────────────────────────────────────

  // Image loading states
  const [imageLoaded, setImageLoaded] = useState<Record<number, boolean>>({});
  const [imageError, setImageError] = useState<Record<number, boolean>>({});
  const [progressResetKey, setProgressResetKey] = useState(0);

  const touchStartX = useRef<number>(0);
  const touchEndX = useRef<number>(0);

  // Preload images for faster display
  const preloadImage = (src: string) => {
    const img = new Image();
    img.src = src;
  };

  // Preload adjacent images when index changes
  useEffect(() => {
    const preloadAdjacent = () => {
      // Preload previous
      if (currentIndex > 0) {
        preloadImage(images[currentIndex - 1]);
      }
      // Preload next
      if (currentIndex < images.length - 1) {
        preloadImage(images[currentIndex + 1]);
      }
      // Preload current
      preloadImage(images[currentIndex]);
    };
    preloadAdjacent();
  }, [currentIndex, images]);

  const isFirstImage = currentIndex === 0;
  const isLastImage = currentIndex === images.length - 1;
  // Sync refs with state
  useEffect(() => {
    isTransitioningRef.current = isTransitioning;
  }, [isTransitioning]);

  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);

  // ── FIX: restore cached ratio when the displayed index changes ─────────────
  useEffect(() => {
    const cached = aspectRatioCache.current[displayedIndex];
    setImageAspectRatio(cached ?? null);
  }, [displayedIndex]);
  // ───────────────────────────────────────────────────────────────────────────

  // ── FIX: Progress-based auto-advance with loading bar dots ──────────────────
  // Timer resets when progressResetKey changes (on navigation)
  useEffect(() => {
    // Reset progress immediately
    progressRef.current = 0;
    setCurrentProgress(0);

    const TOTAL_DURATION = 6000;
    const TICK_INTERVAL = 50;
    const ticksPerCycle = TOTAL_DURATION / TICK_INTERVAL;
    let tickCount = 0;

    const progressInterval = setInterval(() => {
      tickCount++;
      const progress = (tickCount / ticksPerCycle) * 100;
      progressRef.current = progress;
      setCurrentProgress(progress);

      if (tickCount >= ticksPerCycle) {
        tickCount = 0;
        progressRef.current = 0;
        setCurrentProgress(0);

        const currentIdx = currentIndexRef.current;
        const totalImages = images.length;

        if (!isTransitioningRef.current && currentIdx < totalImages - 1) {
          // Guard synchronously so a second tick during the 400ms fade cannot queue another slide.
          isTransitioningRef.current = true;
          setSwipeDirection('left');
          setIsTransitioning(true);

          autoAdvanceTimer.current = setTimeout(() => {
            const nextIndex = currentIdx + 1;
            setCurrentIndex(nextIndex);
            setDisplayedIndex(nextIndex);
            setIsTransitioning(false);
            isTransitioningRef.current = false;
            setSwipeDirection(null);
          }, 400);
        } else if (currentIdx >= totalImages - 1) {
          clearInterval(progressInterval);
          onCompleteRef.current();
        }
      }
    }, TICK_INTERVAL);

    return () => clearInterval(progressInterval);
  }, [images.length, progressResetKey]);
  // ───────────────────────────────────────────────────────────────────────────

  // ── FIX: called when the <img> element finishes loading ────────────────────
  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth, naturalHeight } = e.currentTarget;
    if (!naturalWidth || !naturalHeight) return;

    const ratio = naturalWidth / naturalHeight;
    aspectRatioCache.current[displayedIndex] = ratio;
    setImageAspectRatio(ratio);
    setImageLoaded(prev => ({ ...prev, [displayedIndex]: true }));
    setImageError(prev => ({ ...prev, [displayedIndex]: false }));
  };

  // Handle image load error
  const handleImageError = () => {
    setImageError(prev => ({ ...prev, [displayedIndex]: true }));
    setImageLoaded(prev => ({ ...prev, [displayedIndex]: true }));
  };
  // ───────────────────────────────────────────────────────────────────────────

  const goTo = useCallback((target: number, direction: 'left' | 'right') => {
    if (isTransitioningRef.current) return;
    if (target < 0 || target >= images.length) return;
    // Set the ref immediately: state updates are async, so a fast double tap/keypress could otherwise
    // start two transitions from the same index.
    isTransitioningRef.current = true;
    setSwipeDirection(direction);
    setIsTransitioning(true);
    setIsFadingIn(true);

    clearTimeout(transitionTimer.current ?? undefined);
    transitionTimer.current = setTimeout(() => {
      setCurrentIndex(target);
      setDisplayedIndex(target);
      setIsTransitioning(false);
      isTransitioningRef.current = false;
      setSwipeDirection(null);
      clearTimeout(fadeTimer.current ?? undefined);
      fadeTimer.current = setTimeout(() => setIsFadingIn(false), 800);
    }, 400);

    // Reset progress timer to start fresh for the new slide.
    setProgressResetKey(prev => prev + 1);
  }, [images.length]);

  const handlePrevious = useCallback(() => {
    goTo(currentIndex - 1, 'right');
  }, [currentIndex, goTo]);

  const handleNext = useCallback(() => {
    if (currentIndex >= images.length - 1) {
      onCompleteRef.current();
      return;
    }
    goTo(currentIndex + 1, 'left');
  }, [currentIndex, images.length, goTo]);

  // ── Keyboard navigation for accessibility ──────────────────────────────────
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        handlePrevious();
      } else if (e.key === 'ArrowRight') {
        handleNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handlePrevious, handleNext]);
  // ───────────────────────────────────────────────────────────────────────────

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length > 0) touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    const diff = touchStartX.current - touchEndX.current;
    const threshold = 30;
    if (Math.abs(diff) > threshold) {
      if (diff > 0 && !isLastImage) handleNext();
      else if (diff < 0 && !isFirstImage) handlePrevious();
    }
  };

  if (!images || images.length === 0) return null;
  if (currentIndex >= images.length) return null;

  // ── FIX: portrait images get a narrow container; landscape gets a wide one ─
  //   • aspectRatio null  → no constraint yet (prevents layout jump)
  //   • portrait (< 1)    → cap width so the frame hugs the image
  //   • landscape (>= 1)  → use the existing responsive width classes
  const isPortrait = imageAspectRatio !== null && imageAspectRatio < 1;

  const containerWidthClass = isPortrait
    ? 'w-[55vw] sm:w-[45vw] md:w-[38vw] lg:w-[30vw]'   // narrow for portrait
    : 'w-[98vw] sm:w-[92vw] md:w-[85vw] lg:w-[70vw]';   // wide for landscape / square

  // Inline aspect-ratio keeps the frame exactly proportional to the image
  // Default to 16:9 until image loads to prevent white page
  const containerStyle: React.CSSProperties = {
    aspectRatio: imageAspectRatio ? String(imageAspectRatio) : '16/9',
    boxShadow:
      '0 25px 60px -15px hsl(0 0% 0% / 0.4), 0 10px 30px -10px hsl(0 0% 0% / 0.25)',
  };
  // ───────────────────────────────────────────────────────────────────────────

  return (
    <div 
      className="min-h-screen w-full flex flex-col items-center justify-center p-3 sm:p-4 overflow-hidden relative"
      role="region"
      aria-label="Image slideshow"
    >
      {/* Cinematic background */}
      <CinematicBackground />

      {/* Progress loading bars */}
      <div 
        className="absolute top-4 sm:top-6 left-1/2 -translate-x-1/2 flex gap-2 sm:gap-3 z-20"
        role="tablist"
        aria-label="Slideshow progress"
      >
        {images.map((_, idx) => (
          <div 
            key={idx} 
            className="cursor-pointer"
            role="tab"
            aria-selected={idx === currentIndex}
            aria-label={`Image ${idx + 1} of ${images.length}`}
            tabIndex={0}
            onClick={() => {
              if (idx !== currentIndex && !isTransitioningRef.current) {
                goTo(idx, idx > currentIndex ? 'left' : 'right');
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.currentTarget.click();
              }
            }}
          >
            {idx === currentIndex ? (
              <div className="w-8 h-2 sm:w-10 sm:h-2.5 rounded-full bg-white/25 overflow-hidden">
                <div 
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 transition-all duration-100"
                  style={{ width: `${currentProgress}%` }}
                  role="progressbar"
                  aria-valuenow={currentProgress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                />
              </div>
            ) : (
              <div className={cn(
                "w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full transition-all duration-300",
                idx < currentIndex
                  ? "bg-white/60 hover:bg-white/80"
                  : "bg-white/30 hover:bg-white/50"
              )} />
            )}
          </div>
        ))}
      </div>

      {/* ── FIX: container now adjusts width + aspect-ratio per image ───────── */}
      <div
        className={cn(
          'relative max-w-6xl rounded-2xl sm:rounded-3xl overflow-hidden transition-all duration-400 ease-out z-10',
          containerWidthClass,
          isFadingIn && 'animate-fade-in-scale',
          isTransitioning && swipeDirection === 'left'  && 'opacity-0 -translate-x-8 scale-95',
          isTransitioning && swipeDirection === 'right' && 'opacity-0  translate-x-8 scale-95'
        )}
        style={containerStyle}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Frame border */}
        <div className="absolute inset-0 border-4 sm:border-[6px] border-white/20 rounded-2xl sm:rounded-3xl z-10 pointer-events-none" />
        <div className="absolute inset-1.5 sm:inset-2 border border-white/10 rounded-xl sm:rounded-2xl z-10 pointer-events-none" />

        {/* ── FIX: image fills the frame exactly via object-cover ─────────── */}
        {!imageLoaded[displayedIndex] && (
          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-gray-800 to-gray-900">
            <div className="flex flex-col items-center gap-3">
              <div className="w-10 h-10 border-4 border-white/30 border-t-white rounded-full animate-spin" />
              <span className="text-white/60 text-sm">Loading image...</span>
            </div>
          </div>
        )}
        
        {imageError[displayedIndex] ? (
          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-gray-800 to-gray-900">
            <div className="flex flex-col items-center gap-3 text-center p-4">
              <div className="text-5xl opacity-50">🖼️</div>
              <p className="text-white/70 text-sm">Image could not be loaded</p>
              <p className="text-white/60 text-xs">Please try again or skip to next</p>
            </div>
          </div>
        ) : (
          <img
            key={displayedIndex}
            src={images[displayedIndex]}
            alt={`Memory ${displayedIndex + 1}`}
            onLoad={handleImageLoad}
            onError={handleImageError}
            className={cn(
              "w-full h-full object-cover block",
              !imageLoaded[displayedIndex] && "hidden"
            )}
            loading="eager"
          />
        )}
        {/* ─────────────────────────────────────────────────────────────────── */}

        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-black/10 z-[5]" />

        {/* Counter */}
        <div className="absolute bottom-4 sm:bottom-5 left-1/2 -translate-x-1/2 z-20">
          <div className="px-3 py-1.5 sm:px-4 sm:py-2 rounded-full bg-black/40 backdrop-blur-md border border-white/10">
            <span className="text-white text-xs sm:text-sm font-medium">
              {currentIndex + 1} / {images.length}
            </span>
          </div>
        </div>

        {/* Corner accents */}
        <div className="absolute top-3 left-3 sm:top-4 sm:left-4 w-6 h-6 sm:w-8 sm:h-8 border-t-2 border-l-2 border-white/30 rounded-tl-lg z-10" />
        <div className="absolute top-3 right-3 sm:top-4 sm:right-4 w-6 h-6 sm:w-8 sm:h-8 border-t-2 border-r-2 border-white/30 rounded-tr-lg z-10" />
        <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 w-6 h-6 sm:w-8 sm:h-8 border-b-2 border-l-2 border-white/30 rounded-bl-lg z-10" />
        <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 w-6 h-6 sm:w-8 sm:h-8 border-b-2 border-r-2 border-white/30 rounded-br-lg z-10" />
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-center gap-3 sm:gap-6 mt-6 sm:mt-8 w-full max-w-sm px-4 relative z-10">
        {!isFirstImage ? (
          <Button
            onClick={handlePrevious}
            variant="outline"
            className={cn(
              "px-4 py-4 sm:px-6 sm:py-5 text-sm sm:text-base rounded-full",
              "bg-white/10 hover:bg-white/20 backdrop-blur-sm",
              "border border-white/20 text-white"
            )}
            disabled={isTransitioning}
            aria-label="Previous image"
          >
            <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5 mr-1" />
            Previous
          </Button>
        ) : (
          <div className="w-[100px] sm:w-[120px]" />
        )}

        <Button
          onClick={handleNext}
          className={cn(
            "px-4 py-4 sm:px-6 sm:py-5 text-sm sm:text-base rounded-full",
            "bg-white/15 hover:bg-white/25 backdrop-blur-sm",
            "border border-white/25 text-white shadow-xl"
          )}
          disabled={isTransitioning}
          aria-label={isLastImage ? "Continue to next step" : "Next image"}
        >
          {isLastImage ? 'Continue💐' : 'Next'}
          <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 ml-1" />
        </Button>
      </div>

      {/* Swipe hint */}
      <div className="mt-3 sm:mt-4 text-center relative z-10">
        <p className="text-xs sm:text-sm text-white/50">Swipe or use arrows to navigate</p>
      </div>
    </div>
  );
};

export default ImageSlideshow;
