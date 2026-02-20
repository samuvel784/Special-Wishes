import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import CinematicBackground from './CinematicBackground';

interface CountdownProps {
  onComplete: () => void;
  startFrom?: number;
}

const Countdown = ({ onComplete, startFrom = 3 }: CountdownProps) => {
  const [count, setCount] = useState(startFrom);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    if (count > 0) {
      const timer = setTimeout(() => {
        setIsExiting(true);
        setTimeout(() => {
          setIsExiting(false);
          setCount(count - 1);
        }, 400);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (count === 0) {
      const timer = setTimeout(() => {
        setIsExiting(true);
        setTimeout(onComplete, 600);
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [count, onComplete]);

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50">
      {/* Cinematic Background */}
      <CinematicBackground />

      {/* Main countdown number */}
      <div className="relative z-10">
        {/* Outer glow ring */}
        <div 
          className={cn(
            "absolute inset-0 rounded-full transition-all duration-500",
            count > 0 ? "animate-pulse-glow" : ""
          )}
          style={{
            width: '300px',
            height: '300px',
            left: '-75px',
            top: '-75px',
            background: 'radial-gradient(circle, hsl(340 50% 60% / 0.15) 0%, transparent 70%)',
          }}
        />

        {/* Inner ring */}
        <div 
          className={cn(
            "w-[150px] h-[150px] rounded-full border-2 border-white/20 flex items-center justify-center transition-all duration-300",
            isExiting ? "scale-150 opacity-0" : "scale-100 opacity-100"
          )}
        >
          {/* Number */}
          <span 
            className={cn(
              "text-8xl font-display font-bold text-white transition-all duration-300",
              isExiting ? "scale-0 rotate-180" : "scale-100 rotate-0",
            )}
          >
            {count === 0 ? '' : count}
          </span>
          
          {/* Glow indicator for zero */}
          {count === 0 && !isExiting && (
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-white/30 to-white/10 animate-pulse" />
          )}
        </div>

        {/* Expanding rings on number change */}
        <div 
          className={cn(
            "absolute inset-0 w-[150px] h-[150px] rounded-full border border-white/20",
            !isExiting && "animate-ping"
          )}
        />
      </div>

      {/* Text label */}
      <div 
        className={cn(
          "absolute bottom-1/3 text-center transition-all duration-500 z-10",
          isExiting ? "opacity-0 translate-y-4" : "opacity-100 translate-y-0"
        )}
      >
        <p className="text-xl font-display text-white/50">
          {count > 0 ? "Get ready..." : "Here we go!"}
        </p>
      </div>
    </div>
  );
};

export default Countdown;
