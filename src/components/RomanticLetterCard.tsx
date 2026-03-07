// src/components/RomanticLetterCard.tsx
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react';
import CinematicBackground from './CinematicBackground';
import './romantic-letter-animation.css';

interface RomanticLetterCardProps {
  title: string;
  recipientName: string;
  senderName: string;
  messages: string[];
  onComplete: () => void;
}

const RomanticLetterCard = ({
  title,
  recipientName,
  senderName,
  messages,
  onComplete
}: RomanticLetterCardProps) => {
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [slideDirection, setSlideDirection] = useState<'down' | 'up' | null>(null);
  const [hasAnimatedIn, setHasAnimatedIn] = useState<Set<number>>(new Set([0])); // first card already animated

  const totalCards = messages.length;
  const isFirstCard = currentCardIndex === 0;
  const isLastCard = currentCardIndex === totalCards - 1;

  const truncateMessage = (msg: string) => {
    const words = msg.split(/\s+/);
    if (words.length > 70) {
      return words.slice(0, 70).join(' ') + '...';
    }
    return msg;
  };

  const handlePrevious = () => {
    if (isTransitioning || isFirstCard) return;
    setSlideDirection('up');
    setIsTransitioning(true);
    setTimeout(() => {
      setCurrentCardIndex(prev => prev - 1);
      setIsTransitioning(false);
      setSlideDirection(null);
    }, 500);
  };

  const handleNext = () => {
    if (isTransitioning) return;
    if (isLastCard) {
      onComplete();
      return;
    }
    setSlideDirection('down');
    setIsTransitioning(true);
    setTimeout(() => {
      const nextIndex = currentCardIndex + 1;
      setCurrentCardIndex(nextIndex);
      setHasAnimatedIn(prev => new Set([...prev, nextIndex]));
      setIsTransitioning(false);
      setSlideDirection(null);
    }, 500);
  };

  const isNewCard = !hasAnimatedIn.has(currentCardIndex);

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center p-4 sm:p-6 md:p-8 lg:p-12 relative overflow-hidden">
      <CinematicBackground />

      <div className="w-full max-w-[90%] sm:max-w-[80%] md:max-w-3xl lg:max-w-4xl mx-auto">

        {/* Title */}
        <div className="text-center mb-6 sm:mb-8 md:mb-10 lg:mb-12 animate-fade-up w-full">
          <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-display font-bold text-white/90 mb-3 sm:mb-4 md:mb-5 px-4 leading-tight">
            {title}
          </h1>
          <div className="flex items-center justify-center gap-2 sm:gap-3 mb-2 sm:mb-3">
            <div className="h-px w-8 sm:w-12 md:w-16 bg-gradient-to-r from-transparent to-white/30" />
            <p className="text-sm sm:text-base md:text-lg lg:text-xl text-white/70 font-display px-2">
              🍁🍁Dear <span className="text-white/90 font-semibold">{recipientName}✨✨</span>
            </p>
            <div className="h-px w-8 sm:w-12 md:w-16 bg-gradient-to-l from-transparent to-white/30" />
          </div>
        </div>

        {/* Counter */}
        <div className="mb-4 sm:mb-5 md:mb-6 flex justify-center">
          <div className="px-4 sm:px-6 md:px-8 py-2 sm:py-2.5 md:py-3 rounded-full bg-white/10 backdrop-blur-md border border-white/20">
            <span className="text-xs sm:text-sm md:text-base text-white/70 font-medium">
              Message {currentCardIndex + 1} of {totalCards}
            </span>
          </div>
        </div>

        {/* Letter Card */}
        <div className={cn(
          "relative w-full transition-all duration-500 ease-out mb-6 sm:mb-8 md:mb-10",
          isNewCard && "animate-slide-in-up",
          isTransitioning && slideDirection === 'down' && "opacity-0 translate-y-8 scale-95",
          isTransitioning && slideDirection === 'up' && "opacity-0 -translate-y-8 scale-95",
        )}>
          <div className="relative rounded-2xl sm:rounded-3xl md:rounded-[2rem] overflow-hidden shadow-2xl"
            style={{
              background: 'linear-gradient(145deg, hsl(0 0% 100% / 0.98) 0%, hsl(340 15% 99% / 0.95) 50%, hsl(280 10% 98% / 0.92) 100%)',
              boxShadow: '0 25px 80px -20px hsl(280 40% 20% / 0.35), 0 10px 40px -15px hsl(0 0% 0% / 0.2)',
            }}>

            {/* Corner decorations */}
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className={cn(
                "absolute w-8 sm:w-10 md:w-12 h-8 sm:h-10 md:h-12 opacity-20",
                i === 0 && "top-3 sm:top-4 md:top-6 left-3 sm:left-4 md:left-6",
                i === 1 && "top-3 sm:top-4 md:top-6 right-3 sm:right-4 md:right-6 rotate-90",
                i === 2 && "bottom-3 sm:bottom-4 md:bottom-6 left-3 sm:left-4 md:left-6 -rotate-90",
                i === 3 && "bottom-3 sm:bottom-4 md:bottom-6 right-3 sm:right-4 md:right-6 rotate-180"
              )}>
                <svg viewBox="0 0 100 100" className="w-full h-full text-primary">
                  <path d="M0,0 L100,0 L100,20 Q50,40 0,20 Z" fill="currentColor" opacity="0.3"/>
                  <path d="M0,0 L20,0 L20,100 Q40,50 20,0 Z" fill="currentColor" opacity="0.3"/>
                  <circle cx="15" cy="15" r="3" fill="currentColor"/>
                </svg>
              </div>
            ))}

            {/* Paper texture */}
            <div className="absolute inset-0 opacity-[0.15] pointer-events-none mix-blend-multiply"
              style={{
                backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
                backgroundSize: '200px',
              }}
            />

            {/* Inner border */}
            <div className="absolute inset-4 sm:inset-5 md:inset-6 lg:inset-8 border-2 border-primary/8 rounded-xl sm:rounded-2xl md:rounded-3xl pointer-events-none" />

            {/* Content */}
            <div className="relative p-6 sm:p-8 md:p-10 lg:p-12 xl:p-16">

              {/* Top decoration */}
              <div className="flex justify-center items-center gap-2 sm:gap-3 md:gap-4 mb-6 sm:mb-7 md:mb-8 lg:mb-10">
                <div className="w-6 sm:w-8 md:w-10 lg:w-12 h-px bg-gradient-to-r from-transparent via-primary/30 to-primary/10" />
                <div className="flex items-center gap-1 sm:gap-1.5 md:gap-2">
                  <div className="w-1.5 sm:w-2 md:w-2.5 h-1.5 sm:h-2 md:h-2.5 rounded-full bg-primary/20" />
                  <div className="w-2 sm:w-2.5 md:w-3 h-2 sm:h-2.5 md:h-3 rounded-full bg-primary/25" />
                  <div className="w-1.5 sm:w-2 md:w-2.5 h-1.5 sm:h-2 md:h-2.5 rounded-full bg-primary/20" />
                </div>
                <div className="w-6 sm:w-8 md:w-10 lg:w-12 h-px bg-gradient-to-l from-transparent via-primary/30 to-primary/10" />
              </div>

              {/* Message */}
              <div className="min-h-[200px] sm:min-h-[250px] md:min-h-[300px] lg:min-h-[350px] flex items-center justify-center px-4">
                <p
                  className="text-base sm:text-lg md:text-xl lg:text-2xl xl:text-3xl 
                  leading-relaxed sm:leading-loose 
                  text-foreground/90 
                  font-display 
                  text-center 
                  max-w-[700px] 
                  mx-auto 
                  px-6 
                  break-words 
                  whitespace-pre-wrap"
                  style={{
                    fontFamily: "'Crimson Text', 'Georgia', serif",
                    fontStyle: "italic",
                    letterSpacing: "0.02em",
                    lineHeight: "1.9",
                  }}
                >
                  {truncateMessage(messages[currentCardIndex])}
                </p>
              </div>

              {/* Bottom decoration */}
              <div className="flex justify-center items-center gap-2 sm:gap-3 md:gap-4 mt-6 sm:mt-7 md:mt-8 lg:mt-10">
                <div className="w-6 sm:w-8 md:w-10 lg:w-12 h-px bg-gradient-to-r from-transparent via-primary/30 to-primary/10" />
                <div className="flex items-center gap-1 sm:gap-1.5 md:gap-2">
                  <div className="w-1.5 sm:w-2 md:w-2.5 h-1.5 sm:h-2 md:h-2.5 rounded-full bg-primary/20" />
                  <div className="w-2 sm:w-2.5 md:w-3 h-2 sm:h-2.5 md:h-3 rounded-full bg-primary/25" />
                  <div className="w-1.5 sm:w-2 md:w-2.5 h-1.5 sm:h-2 md:h-2.5 rounded-full bg-primary/20" />
                </div>
                <div className="w-6 sm:w-8 md:w-10 lg:w-12 h-px bg-gradient-to-l from-transparent via-primary/30 to-primary/10" />
              </div>

              {/* Flourish */}
              <div className="mt-6 sm:mt-7 md:mt-8 flex justify-center">
                <svg viewBox="0 0 100 20" className="w-16 sm:w-20 md:w-24 lg:w-28 h-auto text-primary/20">
                  <path d="M0,10 Q25,0 50,10 T100,10" fill="none" stroke="currentColor" strokeWidth="0.5"/>
                  <circle cx="50" cy="10" r="2" fill="currentColor" />
                  <circle cx="25" cy="7" r="1" fill="currentColor" opacity="0.6" />
                  <circle cx="75" cy="7" r="1" fill="currentColor" opacity="0.6" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Signature */}
        {isLastCard && !isTransitioning && (
          <div className="text-center animate-fade-up w-full px-4 sm:px-6 md:px-8 mb-6">
            <p className="text-sm sm:text-base md:text-lg lg:text-xl font-display text-white/60 mb-2 sm:mb-3">
              Forever by your side💖,
            </p>
            <p className="text-xl sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-display font-bold text-white/95"
              style={{ fontFamily: "'Dancing Script', cursive" }}>
              {senderName}
            </p>
          </div>
        )}

        {/* Navigation */}
        <div className="flex items-center justify-center gap-3 sm:gap-4 md:gap-6 w-full max-w-md mx-auto px-4">
          {!isFirstCard ? (
            <Button onClick={handlePrevious} variant="outline"
              className={cn(
                "flex-1 sm:flex-none px-4 sm:px-6 md:px-8 py-3 sm:py-4 md:py-5",
                "text-xs sm:text-sm md:text-base rounded-full",
                "bg-white/10 hover:bg-white/20 backdrop-blur-md",
                "border-2 border-white/25 text-white",
                "transition-all duration-300 hover:scale-105 active:scale-95"
              )}
              disabled={isTransitioning}
              aria-label="Previous message">
              <ChevronLeft className="w-3 sm:w-4 md:w-5 h-3 sm:h-4 md:h-5 mr-1 sm:mr-2" />
              <span className="hidden sm:inline">Previous</span>
              <span className="sm:hidden">Prev</span>
            </Button>
          ) : (
            <div className="flex-1 sm:flex-none sm:w-[120px]" />
          )}

          <Button onClick={handleNext}
            className={cn(
              "flex-1 sm:flex-none px-4 sm:px-6 md:px-8 py-3 sm:py-4 md:py-5",
              "text-xs sm:text-sm md:text-base rounded-full",
              "bg-gradient-to-r from-primary to-primary/80",
              "text-white shadow-xl transition-all duration-300",
              "hover:scale-105 active:scale-95 relative overflow-hidden group"
            )}
            disabled={isTransitioning}
            aria-label="Next message">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
            <span className="relative z-10 flex items-center">
              {isLastCard ? 'Continue' : 'Next'}
              {isLastCard ? (
                <ChevronRight className="w-3 sm:w-4 md:w-5 h-3 sm:h-4 md:h-5 ml-1 sm:ml-2" />
              ) : (
                <ChevronDown className="w-3 sm:w-4 md:w-5 h-3 sm:h-4 md:h-5 ml-1 sm:ml-2" />
              )}
            </span>
          </Button>
        </div>
      </div>

      {/* Progress dots */}
      <div className="absolute bottom-4 sm:bottom-6 md:bottom-8 left-1/2 -translate-x-1/2 flex gap-1.5 sm:gap-2 z-10">
        {messages.map((_, index) => (
          <div key={index}
            className={cn(
              "h-1.5 sm:h-2 rounded-full transition-all duration-300",
              index === currentCardIndex
                ? "w-6 sm:w-8 md:w-10 bg-white/80"
                : "w-1.5 sm:w-2 bg-white/30 hover:bg-white/50 cursor-pointer"
            )}
            onClick={() => {
              if (index !== currentCardIndex && !isTransitioning) {
                setSlideDirection(index > currentCardIndex ? 'down' : 'up');
                setIsTransitioning(true);
                setTimeout(() => {
                  setCurrentCardIndex(index);
                  setHasAnimatedIn(prev => new Set([...prev, index]));
                  setIsTransitioning(false);
                  setSlideDirection(null);
                }, 500);
              }
            }}
          />
        ))}
      </div>
    </div>
  );
};

export default RomanticLetterCard;