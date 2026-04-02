// src/components/RomanticLetterCard.tsx
import { useState, useEffect, useRef } from 'react';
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

const OrnamentCorner = ({ position }: { position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' }) => {
  const rotate = {
    'top-left': 0,
    'top-right': 90,
    'bottom-left': -90,
    'bottom-right': 180,
  }[position];

  return (
    <div className={cn(
      "absolute w-20 h-20 sm:w-28 sm:h-28 md:w-36 md:h-36 opacity-70",
      position === 'top-left' && "top-3 sm:top-4 left-3 sm:left-4",
      position === 'top-right' && "top-3 sm:top-4 right-3 sm:right-4",
      position === 'bottom-left' && "bottom-3 sm:bottom-4 left-3 sm:left-4",
      position === 'bottom-right' && "bottom-3 sm:bottom-4 right-3 sm:right-4",
    )}>
      <svg viewBox="0 0 100 100" className="w-full h-full" style={{ transform: `rotate(${rotate}deg)` }}>
        {/* Main bold curves */}
        <path d="M50,50 Q20,20 5,5 Q15,15 50,50" fill="none" stroke="#D4AF37" strokeWidth="3" opacity="0.9"/>
        <path d="M50,50 Q30,15 10,5 Q25,20 50,50" fill="none" stroke="#D4AF37" strokeWidth="2.5" opacity="0.7"/>
        <path d="M50,50 Q25,25 5,10 Q20,25 50,50" fill="none" stroke="#D4AF37" strokeWidth="2" opacity="0.6"/>
        <path d="M50,50 Q35,30 15,15 Q30,30 50,50" fill="none" stroke="#D4AF37" strokeWidth="1.5" opacity="0.5"/>
        {/* Center jewel with highlight */}
        <circle cx="50" cy="50" r="6" fill="#D4AF37" opacity="1"/>
        <circle cx="50" cy="50" r="3.5" fill="#FFF8DC" opacity="0.6"/>
        <circle cx="48" cy="48" r="1.5" fill="#FFF" opacity="0.4"/>
        {/* Radiating lines - bolder */}
        <path d="M50,50 L50,8" stroke="#D4AF37" strokeWidth="2.5" opacity="0.6"/>
        <path d="M50,50 L8,50" stroke="#D4AF37" strokeWidth="2.5" opacity="0.6"/>
        <path d="M50,50 L22,22" stroke="#D4AF37" strokeWidth="2" opacity="0.5"/>
        {/* Decorative dots - larger and more prominent */}
        <circle cx="50" cy="6" r="3" fill="#D4AF37" opacity="0.8"/>
        <circle cx="6" cy="50" r="3" fill="#D4AF37" opacity="0.8"/>
        <circle cx="18" cy="18" r="2.5" fill="#D4AF37" opacity="0.6"/>
        <circle cx="35" cy="10" r="2" fill="#D4AF37" opacity="0.5"/>
        <circle cx="10" cy="35" r="2" fill="#D4AF37" opacity="0.5"/>
        {/* Extra accent curves */}
        <path d="M50,50 Q45,32 28,18" fill="none" stroke="#D4AF37" strokeWidth="1.5" opacity="0.4"/>
        <path d="M50,50 Q32,45 18,28" fill="none" stroke="#D4AF37" strokeWidth="1.5" opacity="0.4"/>
      </svg>
    </div>
  );
};

const OrnamentSideLeft = () => (
  <div className="absolute left-6 sm:left-8 md:left-10 top-1/4 bottom-1/4 flex flex-col items-center gap-4 sm:gap-5">
    <div className="w-0.5 h-10 sm:h-14 bg-gradient-to-b from-transparent via-amber-400/60 to-amber-400/40" />
    <div className="w-2.5 h-2.5 rotate-45 border-2 border-amber-400/50" />
    <div className="w-0.5 flex-1 bg-gradient-to-b from-amber-400/40 via-amber-400/60 to-transparent" />
  </div>
);

const OrnamentSideRight = () => (
  <div className="absolute right-6 sm:right-8 md:right-10 top-1/4 bottom-1/4 flex flex-col items-center gap-4 sm:gap-5">
    <div className="w-0.5 h-10 sm:h-14 bg-gradient-to-b from-transparent via-amber-400/60 to-amber-400/40" />
    <div className="w-2.5 h-2.5 rotate-45 border-2 border-amber-400/50" />
    <div className="w-0.5 flex-1 bg-gradient-to-b from-amber-400/40 via-amber-400/60 to-transparent" />
  </div>
);

const TopFlourish = () => (
  <div className="flex justify-center items-center gap-3 sm:gap-4 md:gap-5 mb-10 sm:mb-12 md:mb-14">
    <div className="w-20 sm:w-28 md:w-36 h-px bg-gradient-to-r from-transparent via-amber-400/70 to-amber-400/40" />
    <svg viewBox="0 0 180 50" className="w-24 sm:w-32 md:w-40 h-auto text-amber-400/80">
      {/* Central ornate element with diamond */}
      <rect x="86" y="21" width="8" height="8" transform="rotate(45 90 25)" fill="currentColor" />
      <circle cx="90" cy="25" r="3" fill="#FFF8DC" opacity="0.5"/>
      {/* Left flowing curves */}
      <path d="M90,25 Q115,10 150,15 Q135,25 150,35 Q115,40 90,25" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M90,25 Q110,15 140,18 Q128,25 140,32 Q110,35 90,25" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.7"/>
      <path d="M90,25 Q75,8 35,12 Q55,20 35,28 Q75,32 90,25" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M90,25 Q78,12 50,16 Q62,23 50,30 Q78,34 90,25" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.7"/>
      {/* Small diamonds */}
      <rect x="55" y="22" width="4" height="4" transform="rotate(45 57 24)" fill="currentColor" opacity="0.6"/>
      <rect x="121" y="22" width="4" height="4" transform="rotate(45 123 24)" fill="currentColor" opacity="0.6"/>
      {/* Accent dots */}
      <circle cx="30" cy="18" r="2" fill="currentColor" opacity="0.5"/>
      <circle cx="150" cy="18" r="2" fill="currentColor" opacity="0.5"/>
      <circle cx="38" cy="32" r="1.5" fill="currentColor" opacity="0.4"/>
      <circle cx="142" cy="32" r="1.5" fill="currentColor" opacity="0.4"/>
    </svg>
    <div className="w-20 sm:w-28 md:w-36 h-px bg-gradient-to-l from-transparent via-amber-400/70 to-amber-400/40" />
  </div>
);

const BottomFlourish = () => (
  <div className="mt-10 sm:mt-12 md:mt-14 flex justify-center">
    <svg viewBox="0 0 280 60" className="w-48 sm:w-60 md:w-72 h-auto text-amber-400/70">
      {/* Central diamond cluster */}
      <rect x="136" y="26" width="10" height="10" transform="rotate(45 141 31)" fill="currentColor" opacity="0.7"/>
      <circle cx="141" cy="31" r="3" fill="#FFF8DC" opacity="0.5"/>
      <circle cx="138" cy="28" r="1.5" fill="#FFF" opacity="0.3"/>
      {/* Left flowing curves - more elaborate */}
      <path d="M141,31 Q180,12 230,20 Q210,31 230,42 Q180,50 141,31" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M141,31 Q175,18 220,24 Q202,31 220,38 Q175,44 141,31" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.7"/>
      <path d="M141,31 Q100,12 50,20 Q70,31 50,42 Q100,50 141,31" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M141,31 Q105,18 60,24 Q78,31 60,38 Q105,44 141,31" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.7"/>
      {/* Accent dots along curves */}
      <circle cx="105" cy="20" r="2" fill="currentColor" opacity="0.6"/>
      <circle cx="175" cy="20" r="2" fill="currentColor" opacity="0.6"/>
      <circle cx="80" cy="38" r="1.5" fill="currentColor" opacity="0.5"/>
      <circle cx="200" cy="38" r="1.5" fill="currentColor" opacity="0.5"/>
      {/* Small diamonds */}
      <rect x="115" y="28" width="4" height="4" transform="rotate(45 117 30)" fill="currentColor" opacity="0.5"/>
      <rect x="161" y="28" width="4" height="4" transform="rotate(45 163 30)" fill="currentColor" opacity="0.5"/>
      {/* Bottom accent curves */}
      <path d="M115,42 Q141,52 167,42" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.4"/>
    </svg>
  </div>
);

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
  const [hasAnimatedIn, setHasAnimatedIn] = useState<Set<number>>(new Set([0]));
  
  // Handwritten animation states
  const [displayedText, setDisplayedText] = useState('');
  const [isAnimating, setIsAnimating] = useState(true);
  const animationRef = useRef<NodeJS.Timeout | null>(null);
  
  // Animation settings: ~20 characters per second (slower, more romantic)
  const CHARS_PER_SECOND = 20;
  const CHAR_DELAY = 1000 / CHARS_PER_SECOND;

  const totalCards = messages.length;
  const isFirstCard = currentCardIndex === 0;
  const isLastCard = currentCardIndex === totalCards - 1;

  const currentMessage = messages[currentCardIndex] || '';

  // Handwritten animation effect
  useEffect(() => {
    // Reset animation when card changes
    setDisplayedText('');
    setIsAnimating(true);
    
    let charIndex = 0;
    
    const animate = () => {
      if (charIndex < currentMessage.length) {
        charIndex++;
        setDisplayedText(currentMessage.slice(0, charIndex));
        animationRef.current = setTimeout(animate, CHAR_DELAY);
      } else {
        setIsAnimating(false);
      }
    };
    
    // Start animation after a short delay for better UX
    const startTimeout = setTimeout(animate, 300);
    
    return () => {
      clearTimeout(startTimeout);
      if (animationRef.current) {
        clearTimeout(animationRef.current);
      }
    };
  }, [currentCardIndex, currentMessage]);

  // Skip animation and show full text
  const skipAnimation = () => {
    if (animationRef.current) {
      clearTimeout(animationRef.current);
    }
    setDisplayedText(currentMessage);
    setIsAnimating(false);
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

      <div className="w-full max-w-[92%] sm:max-w-[85%] md:max-w-3xl lg:max-w-4xl mx-auto">

        {/* Title - Always visible with dark backdrop for contrast */}
        <div className="relative text-center mb-8 sm:mb-10 md:mb-12 w-full">
          {/* Dark backdrop for title area */}
          <div className="absolute inset-0 -mx-4 sm:-mx-6 md:-mx-8 bg-gradient-to-b from-black/60 via-black/40 to-transparent rounded-2xl sm:rounded-3xl" />
          
          <div className="relative z-10 py-4 sm:py-6">
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-display font-bold text-white mb-5 sm:mb-6 md:mb-7 px-4 leading-tight"
              style={{
                textShadow: '0 4px 40px rgba(0, 0, 0, 0.8), 0 0 30px rgba(212, 175, 55, 0.5)',
              }}>
              {title}
            </h1>
            <div className="flex items-center justify-center gap-3 sm:gap-4 md:gap-5 mb-4 sm:mb-5">
              <div className="h-0.5 w-14 sm:w-18 md:w-22 bg-gradient-to-r from-transparent to-white/60" />
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="text-white/80 text-sm sm:text-base">✦</span>
                <p className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl xl:text-6xl text-white font-display">
                  Dear <span className="font-bold drop-shadow-lg" style={{ fontFamily: "'Dancing Script', cursive" }}>{recipientName}</span>
                </p>
                <span className="text-white/80 text-sm sm:text-base">✦</span>
              </div>
              <div className="h-0.5 w-14 sm:w-18 md:w-22 bg-gradient-to-l from-transparent to-white/60" />
            </div>
          </div>
        </div>

        {/* Counter */}
        <div className="mb-6 sm:mb-8 flex justify-center">
          <div className="px-6 sm:px-8 md:px-10 py-3 sm:py-3.5 md:py-4 rounded-full bg-white/12 backdrop-blur-md border-2 border-amber-300/30 shadow-lg shadow-amber-400/10">
            <span className="text-sm sm:text-base md:text-lg text-amber-100/75 font-medium">
              Message {currentCardIndex + 1} of {totalCards}
            </span>
          </div>
        </div>

        {/* Letter Card */}
        <div className={cn(
          "relative w-full transition-all duration-500 ease-out mb-8 sm:mb-10 md:mb-12",
          isNewCard && "animate-slide-in-up",
          isTransitioning && slideDirection === 'down' && "opacity-0 translate-y-8 scale-95",
          isTransitioning && slideDirection === 'up' && "opacity-0 -translate-y-8 scale-95",
        )}>
          <div className="relative rounded-3xl sm:rounded-[2.5rem] md:rounded-[3rem] overflow-hidden shadow-2xl"
            style={{
              background: 'linear-gradient(145deg, hsl(40 35% 99% / 0.99) 0%, hsl(38 30% 97% / 0.97) 50%, hsl(35 25% 95% / 0.95) 100%)',
              boxShadow: '0 35px 100px -20px hsl(35 45% 35% / 0.35), 0 20px 60px -20px hsl(0 0% 0% / 0.2), inset 0 0 120px rgba(212, 175, 55, 0.06)',
            }}>

            {/* Bold Corner Ornaments */}
            <OrnamentCorner position="top-left" />
            <OrnamentCorner position="top-right" />
            <OrnamentCorner position="bottom-left" />
            <OrnamentCorner position="bottom-right" />

            {/* Side ornaments */}
            <OrnamentSideLeft />
            <OrnamentSideRight />

            {/* Paper texture */}
            <div className="absolute inset-0 opacity-[0.05] pointer-events-none mix-blend-multiply"
              style={{
                backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
                backgroundSize: '200px',
              }}
            />

            {/* Triple border system - bolder */}
            <div className="absolute inset-4 border-2 border-amber-400/35 rounded-2xl sm:rounded-3xl pointer-events-none" />
            <div className="absolute inset-5 sm:inset-6 md:inset-7 border border-amber-400/25 rounded-xl sm:rounded-2xl pointer-events-none" />
            <div className="absolute inset-6 sm:inset-7 md:inset-8 border border-amber-300/18 rounded-lg sm:rounded-xl pointer-events-none" />

            {/* Content */}
            <div className="relative p-8 sm:p-10 md:p-12 lg:p-14 xl:p-16">

              <TopFlourish />

              {/* Message with handwritten animation */}
              <div 
                className="min-h-[220px] sm:min-h-[280px] md:min-h-[320px] lg:min-h-[380px] flex flex-col items-center justify-center px-4 sm:px-6 cursor-pointer"
                onClick={isAnimating ? skipAnimation : undefined}
              >
                <p
                  className={cn(
                    "text-lg sm:text-xl md:text-2xl lg:text-3xl xl:text-4xl",
                    "leading-relaxed sm:leading-loose",
                    "text-amber-900/90",
                    "font-display",
                    "text-center",
                    "max-w-[750px]",
                    "mx-auto",
                    "px-4 sm:px-6",
                    "break-words",
                    "whitespace-pre-wrap",
                    isAnimating && "animate-handwrite"
                  )}
                  style={{
                    fontFamily: "'Crimson Text', 'Georgia', serif",
                    fontStyle: "italic",
                    letterSpacing: "0.02em",
                    lineHeight: "1.85",
                  }}
                >
                  {displayedText}
                  {/* Blinking cursor during animation */}
                  {isAnimating && (
                    <span className="inline-block w-0.5 h-6 sm:h-8 bg-amber-900/70 ml-1 animate-pulse" />
                  )}
                </p>
                
                {/* Tap to skip indicator */}
                {isAnimating && (
                  <p className="mt-4 sm:mt-6 text-xs sm:text-sm text-amber-700/60 animate-pulse">
                    ✨ Tap to see full message ✨
                  </p>
                )}
              </div>

              <BottomFlourish />
            </div>
          </div>
        </div>

        {/* Signature - Stays visible until they click Next */}
        {isLastCard && !isTransitioning && (
          <div className="relative text-center w-full px-4 sm:px-6 md:px-8 mb-8 sm:mb-10">
            {/* Dark backdrop for signature */}
            <div className="absolute inset-0 -mx-4 sm:-mx-6 md:-mx-8 bg-gradient-to-t from-black/60 via-black/40 to-transparent rounded-2xl sm:rounded-3xl" />
            
            <div className="relative z-10 py-4 sm:py-6">
              <p className="text-base sm:text-lg md:text-xl lg:text-2xl font-display text-white/90 mb-3 sm:mb-4">
                Forever by your side,
              </p>
              <p className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-bold text-white"
                style={{ 
                  fontFamily: "'Dancing Script', cursive",
                  textShadow: '0 4px 30px rgba(0, 0, 0, 0.8), 0 0 20px rgba(212, 175, 55, 0.6)',
                }}>
                {senderName}
              </p>
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="flex items-center justify-center gap-4 sm:gap-6 md:gap-8 w-full max-w-lg mx-auto px-4">
          {!isFirstCard ? (
            <Button onClick={handlePrevious} variant="outline"
              className={cn(
                "flex-1 sm:flex-none px-6 sm:px-8 md:px-10 py-4 sm:py-5 md:py-6",
                "text-sm sm:text-base md:text-lg rounded-full",
                "bg-white/18 hover:bg-white/28 backdrop-blur-md",
                "border-2 border-amber-300/40 text-amber-100",
                "transition-all duration-300 hover:scale-105 active:scale-95 shadow-lg"
              )}
              disabled={isTransitioning}
              aria-label="Previous message">
              <ChevronLeft className="w-4 sm:w-5 md:w-6 h-4 sm:h-5 md:h-6 mr-2" />
              <span className="hidden sm:inline">Previous</span>
              <span className="sm:hidden">Prev</span>
            </Button>
          ) : (
            <div className="flex-1 sm:flex-none sm:w-[140px]" />
          )}

          <Button onClick={handleNext}
            className={cn(
              "flex-1 sm:flex-none px-8 sm:px-10 md:px-12 py-4 sm:py-5 md:py-6",
              "text-sm sm:text-base md:text-lg rounded-full font-semibold",
              "bg-gradient-to-r from-amber-400 via-amber-300 to-amber-400",
              "text-amber-900 shadow-xl shadow-amber-400/40 transition-all duration-300",
              "hover:scale-105 active:scale-95 relative overflow-hidden group"
            )}
            disabled={isTransitioning}
            aria-label="Next message">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/45 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
            <span className="relative z-10 flex items-center">
              {isLastCard ? 'Continue' : 'Next'}
              {isLastCard ? (
                <ChevronRight className="w-4 sm:w-5 md:w-6 h-4 sm:h-5 md:h-6 ml-2" />
              ) : (
                <ChevronDown className="w-4 sm:w-5 md:w-6 h-4 sm:h-5 md:h-6 ml-2" />
              )}
            </span>
          </Button>
        </div>
      </div>

      {/* Progress dots */}
      <div className="absolute bottom-6 sm:bottom-8 md:bottom-10 left-1/2 -translate-x-1/2 flex gap-2 sm:gap-2.5 z-10">
        {messages.map((_, index) => (
          <div key={index}
            className={cn(
              "h-2 sm:h-2.5 rounded-full transition-all duration-300",
              index === currentCardIndex
                ? "w-8 sm:w-10 md:w-12 bg-amber-300/95 shadow-lg shadow-amber-400/40"
                : "w-2 sm:w-2.5 bg-white/45 hover:bg-white/65 cursor-pointer"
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