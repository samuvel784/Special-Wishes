import type { ReactNode } from 'react';
import { useState, useRef, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import CinematicBackground from './CinematicBackground';
import { useNavigate } from "react-router-dom";

interface FinalMessageCardProps {
  title: string;
  senderName: string;
  recipientName: string;
  message?: string;
  onReplay: () => void;
  greetingCode?: string;
  /** Optional extra content shown under the Next button (e.g. Send a Greeting Back). */
  extra?: ReactNode;
}

const FinalMessageCard = ({ 
  title, 
  senderName, 
  recipientName, 
  message,
  onReplay,
  greetingCode,
  extra
}: FinalMessageCardProps) => {
  const [rotationX, setRotationX] = useState(0);
  const [rotationY, setRotationY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  
  // Word animation state
  const [isBackVisible, setIsBackVisible] = useState(false);
  const [revealedWordCount, setRevealedWordCount] = useState(0);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const lastPos = useRef({ x: 0, y: 0 });
  const wordIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const isDraggingRef = useRef(false);
  const autoRotateIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const navigate = useNavigate();

  // Default message if none provided (kept occasion-neutral: this card is used for every occasion)
  const defaultMessage = "Wishing you a day filled with happiness and a year filled with joyful moments.";
  const messageText = message || defaultMessage;
  const words = messageText.split(/\s+/);

  // Calculate if back face is visible based on rotation
  const normalizedRotationY = ((rotationY % 360) + 360) % 360;
  const showingBack = normalizedRotationY >= 90 && normalizedRotationY <= 270;

  // Word animation effect - plays once, 5 words per second, NO reset on flip back
  useEffect(() => {
    if (showingBack && !isBackVisible) {
      setIsBackVisible(true);
      
      wordIntervalRef.current = setInterval(() => {
        setRevealedWordCount(prev => {
          if (prev >= words.length) {
            if (wordIntervalRef.current) {
              clearInterval(wordIntervalRef.current);
            }
            return prev;
          }
          return prev + 1;
        });
      }, 200); // 5 words per second (200ms)
    } else if (!showingBack) {
      setIsBackVisible(false);
      if (wordIntervalRef.current) {
        clearInterval(wordIntervalRef.current);
        wordIntervalRef.current = null;
      }
    }
    
    return () => {
      if (wordIntervalRef.current) {
        clearInterval(wordIntervalRef.current);
        wordIntervalRef.current = null;
      }
    };
  }, [showingBack, words.length]);

  // Sync dragging ref with state
  useEffect(() => {
    isDraggingRef.current = isDragging;
  }, [isDragging]);

  // Auto-rotation effect - pauses when dragging, resumes when released
  useEffect(() => {
    if (autoRotateIntervalRef.current) {
      clearInterval(autoRotateIntervalRef.current);
      autoRotateIntervalRef.current = null;
    }
    
    if (isDraggingRef.current) return;
    
    autoRotateIntervalRef.current = setInterval(() => {
      setRotationY(prev => (prev + 0.8) % 360);
    }, 50);
    
    return () => {
      if (autoRotateIntervalRef.current) {
        clearInterval(autoRotateIntervalRef.current);
        autoRotateIntervalRef.current = null;
      }
    };
  }, [isDragging]);

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    lastPos.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    
    const deltaX = e.clientX - lastPos.current.x;
    const deltaY = e.clientY - lastPos.current.y;
    
    setRotationY(prev => prev + deltaX * 0.3);
    setRotationX(prev => Math.max(-20, Math.min(20, prev - deltaY * 0.3)));
    
    lastPos.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setIsDragging(true);
    lastPos.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return;
    
    const deltaX = e.touches[0].clientX - lastPos.current.x;
    const deltaY = e.touches[0].clientY - lastPos.current.y;
    
    setRotationY(prev => prev + deltaX * 0.3);
    setRotationX(prev => Math.max(-20, Math.min(20, prev - deltaY * 0.3)));
    
    lastPos.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  return (
    <div 
      ref={containerRef}
      className="min-h-screen w-full flex flex-col items-center justify-center p-4 cursor-grab active:cursor-grabbing relative"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      style={{ perspective: '1200px' }}
    >
      {/* Cinematic Background */}
      <CinematicBackground />

      {/* 3D Card Container */}
      <div
        className={cn(
          "relative w-[300px] h-[400px] sm:w-[360px] sm:h-[480px] md:w-[420px] md:h-[540px] transition-transform z-10",
          isDragging ? "duration-0" : "duration-150"
        )}
        style={{
          transformStyle: 'preserve-3d',
          transform: `rotateX(${rotationX}deg) rotateY(${rotationY}deg)`,
        }}
      >
        {/* Front face */}
        <div 
          className="absolute inset-0 rounded-2xl overflow-hidden"
          style={{
            backfaceVisibility: 'hidden',
            background: `
              linear-gradient(
                145deg,
                hsl(0 0% 100% / 0.95) 0%,
                hsl(340 20% 98% / 0.92) 50%,
                hsl(280 15% 97% / 0.9) 100%
              )
            `,
            boxShadow: `
              0 25px 60px -15px hsl(280 40% 20% / 0.25),
              0 10px 30px -10px hsl(340 30% 30% / 0.15),
              inset 0 1px 0 0 hsl(0 0% 100% / 0.5)
            `,
          }}
        >
          {/* Subtle border */}
          <div 
            className="absolute inset-0 rounded-2xl pointer-events-none"
            style={{
              border: '1px solid hsl(280 20% 80% / 0.3)',
            }}
          />
          
          {/* Inner decorative frame */}
          <div className="absolute inset-4 sm:inset-5 border border-primary/10 rounded-xl pointer-events-none" />

          {/* Content */}
          <div className="relative h-full flex flex-col items-center justify-center p-6 sm:p-8 text-center">
            {/* Title */}
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-display font-bold text-foreground/90 mb-6 sm:mb-8 leading-tight">
              {title}
            </h1>
            
            {/* Sender info */}
            <div className="mb-6">
              <p className="text-base sm:text-lg text-foreground/60 mb-1">
                With warm wishes
              </p>
              <p className="text-xl sm:text-2xl md:text-3xl font-display font-semibold text-primary">
                {senderName}
              </p>
            </div>
            
            {/* Recipient */}
            <p className="text-sm sm:text-base text-foreground/50">
              To {recipientName}💐💐
            </p>
          </div>
        </div>

        {/* Back face - displays the message */}
        <div 
          className="absolute inset-0 rounded-2xl overflow-hidden"
          style={{
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
            background: `
              linear-gradient(
                145deg,
                hsl(280 15% 97% / 0.95) 0%,
                hsl(340 20% 98% / 0.92) 50%,
                hsl(0 0% 100% / 0.9) 100%
              )
            `,
            boxShadow: `
              0 25px 60px -15px hsl(280 40% 20% / 0.25),
              0 10px 30px -10px hsl(340 30% 30% / 0.15),
              inset 0 1px 0 0 hsl(0 0% 100% / 0.5)
            `,
          }}
        >
          <div 
            className="absolute inset-0 rounded-2xl pointer-events-none"
            style={{
              border: '1px solid hsl(280 20% 80% / 0.3)',
            }}
          />
          
          <div className="absolute inset-4 sm:inset-5 border border-primary/10 rounded-xl pointer-events-none" />

          <div className="relative h-full flex flex-col items-center justify-center p-6 sm:p-8">
            {/* Occasion-neutral label (the same card is used for birthdays, farewells, sympathy, ...) */}
            <p className="text-sm sm:text-base font-semibold text-red-600 mb-4 animate-pulse">
              A message for you
            </p>
            
            {/* Message with word animation */}
            <div className="max-h-[280px] sm:max-h-[320px] overflow-y-auto px-2">
              <p className="text-base sm:text-lg text-foreground/80 text-center leading-relaxed font-display italic">
                {words.map((word, index) => (
                  <span
                    key={index}
                    style={{
                      color: index < revealedWordCount ? '#581c87' : undefined,
                      fontWeight: index < revealedWordCount ? 700 : undefined,
                      transition: 'color 0.3s ease-out, font-weight 0.3s ease-out'
                    }}
                  >
                    {word}{index < words.length - 1 ? ' ' : ''}
                  </span>
                ))}
                {revealedWordCount >= words.length && <span style={{ color: '#581c87' }}> ❤️</span>}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Next button - appears when all words are revealed */}
      {revealedWordCount >= words.length && (
        <div className="mt-10 sm:mt-12 z-10 animate-fade-in-scale">
          <Button
            onClick={() => {
              navigate(`/heartstorm?code=${greetingCode}`);
            }}
            className="animate-golden-glow px-8 py-4 text-lg font-bold rounded-full"
          >
            Next ✨
          </Button>
          {extra && <div className="mt-6 flex justify-center">{extra}</div>}
          <button
            type="button"
            onClick={onReplay}
            className="mt-5 block w-full text-center text-sm font-medium text-foreground/70 underline underline-offset-2 hover:text-foreground"
          >
            Watch the animation again
          </button>
        </div>
      )}
    </div>
  );
};

export default FinalMessageCard;
