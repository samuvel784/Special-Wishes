import { useState, useRef, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Bold, RotateCcw } from 'lucide-react';
import CinematicBackground from './CinematicBackground';
import { useNavigate } from "react-router-dom";


interface FinalMessageCardProps {
  title: string;
  senderName: string;
  recipientName: string;
  message?: string;
  onReplay: () => void;
  greetingCode?: string;
}

const FinalMessageCard = ({ 
  title, 
  senderName, 
  recipientName, 
  message,
  onReplay,
  greetingCode
}: FinalMessageCardProps) => {
  const [rotationX, setRotationX] = useState(0);
  const [rotationY, setRotationY] = useState(0);
  const [autoRotateAngle, setAutoRotateAngle] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const lastPos = useRef({ x: 0, y: 0 });
  const navigate = useNavigate();


  // Slow auto-rotation when not dragging
  useEffect(() => {
    if (isDragging) return;
    
    const interval = setInterval(() => {
      setAutoRotateAngle(prev => prev + 0.85);
    }, 50);
    
    return () => clearInterval(interval);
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

  const totalRotation = isDragging ? rotationY : rotationY + autoRotateAngle;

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
          transform: `rotateX(${rotationX}deg) rotateY(${totalRotation}deg)`,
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
                With all my love 💖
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
            <p className="text-sm sm:text-base text-foreground/50 mb-4">For My Soul...🥰</p>
            
            {message ? (
              <p className="text-base sm:text-lg text-foreground/80 text-center leading-relaxed font-display italic max-h-[280px] sm:max-h-[320px] overflow-y-auto px-2">
                "{message}"
              </p>
            ) : (
              <p className="text-foreground/40 italic text-center">
              
                In all the world there 
                no heart for me like yours. 
                In all the world there is 
                no love for you like mine.❤️
                
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Replay button */}
      <div className="mt-10 sm:mt-12 z-10">
        <Button
           onClick={() => {
           navigate(`/heartstorm?code=${greetingCode}`);
          }}
           >
          Next
          </Button>

      </div>
    </div>
  );
};

export default FinalMessageCard;
