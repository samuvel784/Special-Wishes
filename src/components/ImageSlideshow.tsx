import { useState, useRef, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import CinematicBackground from './CinematicBackground';

interface ImageSlideshowProps {
  images: string[];
  onComplete: () => void;
}

const ImageSlideshow = ({ images, onComplete }: ImageSlideshowProps) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [swipeDirection, setSwipeDirection] = useState<'left' | 'right' | null>(null);
  const [showPopup, setShowPopup] = useState(true);
  const [displayedIndex, setDisplayedIndex] = useState(0);

  const touchStartX = useRef<number>(0);
  const touchEndX = useRef<number>(0);

  const [shownPopups, setShownPopups] = useState<Set<number>>(new Set());

  const isFirstImage = currentIndex === 0;
  const isLastImage = currentIndex === images.length - 1;

  useEffect(() => {
    if (!shownPopups.has(currentIndex)) {
      setShowPopup(true);

      setShownPopups(prev => {
        const updated = new Set(prev);
        updated.add(currentIndex);
        return updated;
      });

      const timer = setTimeout(() => setShowPopup(false), 600);
      return () => clearTimeout(timer);
    }
  }, [currentIndex, shownPopups]);

  useEffect(() => {
    const next = images[currentIndex + 1];
    if (next) {
      const img = new Image();
      img.src = next;
    }
  }, [currentIndex, images]);

  const handlePrevious = () => {
    if (isTransitioning || isFirstImage) return;

    setSwipeDirection('right');
    setIsTransitioning(true);

    setTimeout(() => {
      const newIndex = currentIndex - 1;
      setCurrentIndex(newIndex);
      setDisplayedIndex(newIndex);
      setIsTransitioning(false);
      setSwipeDirection(null);
    }, 400);
  };

  const handleNext = () => {
    if (isTransitioning) return;

    if (isLastImage) {
      onComplete();
      return;
    }

    setSwipeDirection('left');
    setIsTransitioning(true);

    const nextIndex = currentIndex + 1;

    setTimeout(() => {
      setCurrentIndex(nextIndex);
      setDisplayedIndex(nextIndex);
      setIsTransitioning(false);
      setSwipeDirection(null);
    }, 400);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length > 0) {
      touchEndX.current = e.touches[0].clientX;
    }
  };

  const handleTouchEnd = () => {
    const diff = touchStartX.current - touchEndX.current;
    const threshold = 40;

    if (Math.abs(diff) > threshold) {
      if (diff > 0 && !isLastImage) {
        handleNext();
      } else if (diff < 0 && !isFirstImage) {
        handlePrevious();
      }
    }
  };

  if (!images || images.length === 0) return null;

  if (currentIndex >= images.length) return null;

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center p-3 sm:p-4 overflow-hidden relative">
      {/* Cinematic background */}
      <CinematicBackground />

      {/* Progress dots */}
      <div className="absolute top-4 sm:top-6 left-1/2 -translate-x-1/2 flex gap-1.5 sm:gap-2 z-20">
        {images.map((_, idx) => (
          <div key={idx} className="relative">
            <div
              className={cn(
                "w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full transition-all duration-500",
                idx === currentIndex
                  ? "bg-white scale-125"
                  : idx < currentIndex
                  ? "bg-white/60"
                  : "bg-white/30"
              )}
            />
            {idx === currentIndex && (
              <div className="absolute inset-0 rounded-full bg-white animate-ping opacity-30" />
            )}
          </div>
        ))}
      </div>

      {/* Main image container */}
      <div
        className={cn(
          "relative w-[98vw] sm:w-[92vw] md:w-[85vw] lg:w-[70vw] max-w-6xl rounded-2xl sm:rounded-3xl overflow-hidden transition-all duration-400 ease-out z-10",
          showPopup && "animate-popup",
          isTransitioning && swipeDirection === 'left' && "opacity-0 translate-x-[-30px] scale-95",
          isTransitioning && swipeDirection === 'right' && "opacity-0 translate-x-[30px] scale-95",
          !isTransitioning && !showPopup && "opacity-100 translate-x-0 scale-100"
        )}
        style={{
          boxShadow:
            '0 25px 60px -15px hsl(0 0% 0% / 0.4), 0 10px 30px -10px hsl(0 0% 0% / 0.25)',
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Frame border */}
        <div className="absolute inset-0 border-4 sm:border-[6px] border-white/20 rounded-2xl sm:rounded-3xl z-10 pointer-events-none" />
        <div className="absolute inset-1.5 sm:inset-2 border border-white/10 rounded-xl sm:rounded-2xl z-10 pointer-events-none" />

        {/* Image */}
        <div className="w-full flex items-center justify-center bg-black/10">
          <img
            src={images[displayedIndex]}
            alt={`Memory ${displayedIndex + 1}`}
            className="w-full h-auto max-h-[100vh] object-contain"
            loading="lazy"
          />
        </div>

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
        >
          {isLastImage ? 'Continue💐' : 'Next'}
          <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 ml-1" />
        </Button>
      </div>

      {/* Swipe hint */}
      <div className="mt-3 sm:mt-4 text-center relative z-10">
        <p className="text-xs sm:text-sm text-white/40"></p>
      </div>
    </div>
  );
};

export default ImageSlideshow;