import { useState, useRef, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { RotateCcw } from 'lucide-react';
import AnimatedBackground from './AnimatedBackground';

interface Celebration3DProps {
  title: string;
  senderName: string;
  recipientName: string;
  occasion: string;
  occasionIcon: string;
  message?: string;
  onReplay: () => void;
}

type BackgroundType = 'nebula' | 'party' | 'moon' | 'nature' | 'snow';

const Celebration3D = ({ 
  title, 
  senderName, 
  recipientName, 
  occasion,
  occasionIcon,
  message,
  onReplay 
}: Celebration3DProps) => {
  const [rotationX, setRotationX] = useState(0);
  const [rotationY, setRotationY] = useState(0);
  const [autoRotateAngle, setAutoRotateAngle] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [backgroundType] = useState<BackgroundType>(() => {
    const types: BackgroundType[] = ['nebula', 'party', 'moon', 'nature', 'snow'];
    return types[Math.floor(Math.random() * types.length)];
  });
  const containerRef = useRef<HTMLDivElement>(null);
  const lastPos = useRef({ x: 0, y: 0 });

  // Slow auto-rotation when not dragging
  useEffect(() => {
    if (isDragging) return;
    
    const interval = setInterval(() => {
      setAutoRotateAngle(prev => prev + 0.3);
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
    
    setRotationY(prev => prev + deltaX * 0.5);
    setRotationX(prev => Math.max(-30, Math.min(30, prev - deltaY * 0.5)));
    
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
    
    setRotationY(prev => prev + deltaX * 0.5);
    setRotationX(prev => Math.max(-30, Math.min(30, prev - deltaY * 0.5)));
    
    lastPos.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  // Get 3D elements based on occasion
  const get3DElements = () => {
    switch (occasion) {
      case 'birthday':
        return ['🎂', '🎈', '🎁', '🎉', '🎊', '✨'];
      case 'anniversary':
        return ['💍', '💖', '🌹', '💕', '💑', '✨'];
      case 'wedding':
        return ['💒', '👰', '🤵', '💍', '🌸', '💖'];
      case 'graduation':
        return ['🎓', '📚', '🏆', '⭐', '🎊', '✨'];
      case 'baby':
        return ['👶', '🍼', '🧸', '💕', '🌟', '✨'];
      case 'congratulations':
        return ['🏆', '🎉', '⭐', '🌟', '🎊', '✨'];
      case 'thankyou':
        return ['🙏', '💖', '🌸', '✨', '💕', '🌟'];
      case 'valentine':
        return ['💘', '💝', '💖', '🌹', '💕', '❤️'];
      case 'mothersday':
        return ['💐', '🌷', '💖', '👩‍👧', '🌸', '💕'];
      case 'fathersday':
        return ['👔', '🏆', '💙', '👨‍👧', '⭐', '💖'];
      default:
        return ['💖', '✨', '🌟', '💫', '🎉', '🌸'];
    }
  };

  const elements = get3DElements();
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
      style={{ perspective: '1000px' }}
    >
      {/* Animated Background */}
      <AnimatedBackground type={backgroundType} />

      {/* Background particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="absolute animate-float opacity-40"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 3}s`,
              animationDuration: `${4 + Math.random() * 4}s`,
            }}
          >
            <span className="text-2xl">{elements[i % elements.length]}</span>
          </div>
        ))}
      </div>

      {/* 3D Card Container */}
      <div
        className={cn(
          "relative w-[280px] h-[360px] sm:w-[320px] sm:h-[400px] md:w-[400px] md:h-[500px] transition-transform z-10",
          isDragging ? "duration-0" : "duration-100"
        )}
        style={{
          transformStyle: 'preserve-3d',
          transform: `rotateX(${rotationX}deg) rotateY(${totalRotation}deg)`,
        }}
      >
        {/* Main card face */}
        <div 
          className="absolute inset-0 rounded-3xl shadow-2xl overflow-hidden"
          style={{
            backfaceVisibility: 'hidden',
            background: 'linear-gradient(135deg, rgba(255,255,255,0.95) 0%, rgba(255,240,245,0.95) 100%)',
          }}
        >
          {/* Decorative border */}
          <div className="absolute inset-3 border-2 border-primary/20 rounded-2xl" />
          
          {/* Content */}
          <div className="relative h-full flex flex-col items-center justify-center p-6 sm:p-8 text-center">
            {/* Main icon */}
            <div className="text-6xl sm:text-7xl md:text-8xl mb-4 sm:mb-6 animate-heart-beat">
              {occasionIcon}
            </div>
            
            {/* Title */}
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-display font-bold text-gradient mb-3 sm:mb-4">
              {title}
            </h1>
            
            {/* Sender */}
            <p className="text-lg sm:text-xl md:text-2xl text-foreground/80 mb-1 sm:mb-2">
              With love from
            </p>
            <p className="text-xl sm:text-2xl md:text-3xl font-display font-bold text-primary mb-3 sm:mb-4">
              {senderName}
            </p>
            
            {/* Recipient */}
            <p className="text-base sm:text-lg text-foreground/60">
              To: {recipientName} 💖
            </p>
            
            {/* Decorative elements at corners */}
            <div className="absolute top-4 left-4 text-2xl sm:text-3xl opacity-50">{elements[0]}</div>
            <div className="absolute top-4 right-4 text-2xl sm:text-3xl opacity-50">{elements[1]}</div>
            <div className="absolute bottom-4 left-4 text-2xl sm:text-3xl opacity-50">{elements[2]}</div>
            <div className="absolute bottom-4 right-4 text-2xl sm:text-3xl opacity-50">{elements[3]}</div>
          </div>
        </div>

        {/* Card back - shows user's message */}
        <div 
          className="absolute inset-0 rounded-3xl shadow-2xl overflow-hidden"
          style={{
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
            background: 'linear-gradient(135deg, rgba(255,240,245,0.95) 0%, rgba(255,255,255,0.95) 100%)',
          }}
        >
          <div className="absolute inset-3 border-2 border-primary/20 rounded-2xl" />
          <div className="relative h-full flex flex-col items-center justify-center p-6 sm:p-8">
            <div className="text-5xl sm:text-6xl mb-4">💌</div>
            <p className="text-lg sm:text-xl font-display text-foreground/70 mb-4">Special Message</p>
            {message ? (
              <p className="text-sm sm:text-base text-foreground/80 text-center leading-relaxed font-display italic max-h-[200px] overflow-y-auto px-2">
                {message}
              </p>
            ) : (
              <div className="flex gap-2">
                {elements.map((el, i) => (
                  <span key={i} className="text-xl sm:text-2xl opacity-60">{el}</span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Floating 3D elements around the card */}
        {elements.map((el, i) => {
          const angle = (i / elements.length) * Math.PI * 2 + totalRotation * (Math.PI / 180);
          const radius = 150;
          const x = Math.cos(angle) * radius;
          const z = Math.sin(angle) * radius;
          
          return (
            <div
              key={i}
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-2xl sm:text-3xl md:text-4xl"
              style={{
                transform: `translateX(${x}px) translateZ(${z}px) translateY(${Math.sin(Date.now() / 1000 + i) * 10}px)`,
                opacity: 0.7,
              }}
            >
              {el}
            </div>
          );
        })}
      </div>

      {/* Action button - only Replay */}
      <div className="mt-8 sm:mt-10 flex justify-center pointer-events-auto z-10">
        <Button
          variant="outline"
          className="bg-white/20 backdrop-blur-sm text-white border-white/30 hover:bg-white/30 px-6 py-5 text-base"
          onClick={(e) => { e.stopPropagation(); onReplay(); }}
        >
          <RotateCcw className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
          Replay
        </Button>
      </div>
    </div>
  );
};

export default Celebration3D;