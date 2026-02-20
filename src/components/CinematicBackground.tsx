import { useMemo, useEffect, useState } from 'react';
import "./cinematic-background.css";

type BackgroundType = 'romantic' | 'nebula' | 'party' | 'moon' | 'nature' | 'snow';

interface AnimatedBackgroundProps {
  type?: BackgroundType;
}

// Beautiful gradient colors that change smoothly
const GRADIENT_COLORS = [
  { from: '#1e3a8a', via: '#7c3aed', to: '#db2777' },     // Blue → Purple → Pink
  { from: '#0f172a', via: '#1e40af', to: '#7c2d12' },     // Dark Blue → Blue → Brown
  { from: '#1e1b4b', via: '#7e22ce', to: '#be123c' },     // Indigo → Purple → Red
  { from: '#164e63', via: '#0e7490', to: '#0891b2' },     // Teal shades
  { from: '#312e81', via: '#6d28d9', to: '#a21caf' },     // Purple shades
  { from: '#0c4a6e', via: '#075985', to: '#0369a1' },     // Ocean blues
];

const AnimatedBackground = ({ type = 'romantic' }: AnimatedBackgroundProps) => {
  const [gradientIndex, setGradientIndex] = useState(0);

  // Auto-change gradient colors every 8 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setGradientIndex((prev) => (prev + 1) % GRADIENT_COLORS.length);
    }, 8000);
    return () => clearInterval(interval);
  }, []);

  // Generate falling stars (up-right to down-left)
  const fallingStars = useMemo(() => 
    [...Array(30)].map((_, i) => ({
      id: i,
      startX: 60 + Math.random() * 40, // Start from right side (60-100%)
      startY: -10 - Math.random() * 20, // Start above screen
      endX: -20 - Math.random() * 30,   // End at left side
      endY: 110 + Math.random() * 20,   // End below screen
      size: 2 + Math.random() * 4,
      delay: Math.random() * 10,
      duration: 3 + Math.random() * 4,
      brightness: 0.6 + Math.random() * 0.4,
    })), []
  );

  // Generate floating hearts
  const floatingHearts = useMemo(() => 
    [...Array(25)].map((_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: 8 + Math.random() * 16,
      delay: Math.random() * 5,
      duration: 8 + Math.random() * 8,
      color: ['#ff6b9d', '#ff1744', '#ff69b4', '#ff85a2', '#ffffff'][Math.floor(Math.random() * 5)],
      opacity: 0.3 + Math.random() * 0.4,
      floatDistance: 30 + Math.random() * 50,
      rotationSpeed: 3 + Math.random() * 5,
    })), []
  );

  // Generate twinkling stars (stationary)
  const twinklingStars = useMemo(() => 
    [...Array(80)].map((_, i) => ({
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: 1 + Math.random() * 3,
      delay: Math.random() * 4,
      duration: 2 + Math.random() * 3,
    })), []
  );

  // Generate particles (small dots)
  const particles = useMemo(() => 
    [...Array(40)].map((_, i) => ({
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: 1 + Math.random() * 2,
      delay: Math.random() * 5,
      duration: 5 + Math.random() * 5,
      color: ['#ffffff', '#ffd700', '#ff69b4', '#87ceeb'][Math.floor(Math.random() * 4)],
    })), []
  );

  if (type === 'romantic') {
    const currentGradient = GRADIENT_COLORS[gradientIndex];
    
    return (
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Animated gradient background */}
        <div 
          className="absolute inset-0 transition-all duration-[8000ms] ease-in-out"
          style={{
            background: `linear-gradient(135deg, ${currentGradient.from} 0%, ${currentGradient.via} 50%, ${currentGradient.to} 100%)`,
          }}
        />

        {/* Overlay gradient for depth */}
        <div 
          className="absolute inset-0"
          style={{
            background: 'radial-gradient(ellipse at top, rgba(255,255,255,0.05) 0%, transparent 50%)',
          }}
        />

        {/* Ambient glow clouds */}
        <div 
          className="absolute w-[600px] h-[600px] rounded-full opacity-20 blur-3xl animate-cloud-drift"
          style={{
            background: 'radial-gradient(circle, rgba(255, 105, 180, 0.4) 0%, transparent 70%)',
            top: '10%',
            left: '15%',
          }}
        />
        <div 
          className="absolute w-[500px] h-[500px] rounded-full opacity-15 blur-3xl animate-cloud-drift-reverse"
          style={{
            background: 'radial-gradient(circle, rgba(138, 43, 226, 0.3) 0%, transparent 70%)',
            bottom: '10%',
            right: '10%',
          }}
        />

        {/* Twinkling stars (stationary) */}
        {twinklingStars.map((star, i) => (
          <div
            key={`twinkle-${i}`}
            className="absolute rounded-full bg-white animate-star-twinkle"
            style={{
              left: `${star.x}%`,
              top: `${star.y}%`,
              width: `${star.size}px`,
              height: `${star.size}px`,
              animationDelay: `${star.delay}s`,
              animationDuration: `${star.duration}s`,
              boxShadow: `0 0 ${star.size * 2}px rgba(255, 255, 255, 0.8)`,
            }}
          />
        ))}

        {/* Falling stars (diagonal up-right to down-left) */}
        {fallingStars.map((star) => (
          <div
            key={`falling-${star.id}`}
            className="absolute animate-star-fall"
            style={{
              left: `${star.startX}%`,
              top: `${star.startY}%`,
              width: `${star.size}px`,
              height: `${star.size}px`,
              animationDelay: `${star.delay}s`,
              animationDuration: `${star.duration}s`,
              '--end-x': `${star.endX}%`,
              '--end-y': `${star.endY}%`,
              opacity: star.brightness,
            } as React.CSSProperties}
          >
            {/* Star with trail */}
            <div className="relative w-full h-full">
              {/* Main star dot */}
              <div 
                className="absolute w-full h-full rounded-full bg-white"
                style={{
                  boxShadow: `0 0 ${star.size * 3}px ${star.size}px rgba(255, 255, 255, 0.6)`,
                }}
              />
              {/* Star trail */}
              <div 
                className="absolute top-0 -right-full w-[400%] h-full bg-gradient-to-r from-white to-transparent opacity-50"
                style={{
                  filter: 'blur(1px)',
                }}
              />
            </div>
          </div>
        ))}

        {/* Floating hearts (CSS hearts, not emoji) */}
        {floatingHearts.map((heart) => (
          <div
            key={`heart-${heart.id}`}
            className="absolute animate-heart-float"
            style={{
              left: `${heart.x}%`,
              top: `${heart.y}%`,
              width: `${heart.size}px`,
              height: `${heart.size}px`,
              animationDelay: `${heart.delay}s`,
              animationDuration: `${heart.duration}s`,
              opacity: heart.opacity,
              '--float-distance': `${heart.floatDistance}px`,
              '--rotation-speed': `${heart.rotationSpeed}s`,
            } as React.CSSProperties}
          >
            {/* CSS Heart Shape */}
            <div 
              className="w-full h-full relative"
              style={{
                background: heart.color,
                transform: 'rotate(-45deg)',
                filter: `drop-shadow(0 0 ${heart.size / 2}px ${heart.color})`,
              }}
            >
              <div 
                className="absolute w-full h-full rounded-full"
                style={{ 
                  background: 'inherit',
                  top: '-50%',
                  left: '0',
                }}
              />
              <div 
                className="absolute w-full h-full rounded-full"
                style={{ 
                  background: 'inherit',
                  left: '-50%',
                  top: '0',
                }}
              />
            </div>
          </div>
        ))}

        {/* Floating particles */}
        {particles.map((particle, i) => (
          <div
            key={`particle-${i}`}
            className="absolute rounded-full animate-particle-drift"
            style={{
              left: `${particle.x}%`,
              top: `${particle.y}%`,
              width: `${particle.size}px`,
              height: `${particle.size}px`,
              backgroundColor: particle.color,
              animationDelay: `${particle.delay}s`,
              animationDuration: `${particle.duration}s`,
              boxShadow: `0 0 ${particle.size * 4}px ${particle.color}`,
            }}
          />
        ))}

        {/* Sparkle bursts (random positions) */}
        {[...Array(15)].map((_, i) => (
          <div
            key={`sparkle-${i}`}
            className="absolute animate-sparkle-burst"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 8}s`,
              animationDuration: '4s',
            }}
          >
            <div className="relative w-4 h-4">
              {/* Cross sparkle */}
              <div className="absolute w-full h-[1px] top-1/2 left-0 bg-white blur-[1px]" 
                   style={{ boxShadow: '0 0 8px rgba(255, 255, 255, 0.8)' }} />
              <div className="absolute h-full w-[1px] left-1/2 top-0 bg-white blur-[1px]" 
                   style={{ boxShadow: '0 0 8px rgba(255, 255, 255, 0.8)' }} />
              {/* Diagonal lines */}
              <div className="absolute w-full h-[1px] top-1/2 left-0 bg-white blur-[1px] rotate-45" 
                   style={{ boxShadow: '0 0 6px rgba(255, 255, 255, 0.6)' }} />
              <div className="absolute w-full h-[1px] top-1/2 left-0 bg-white blur-[1px] -rotate-45" 
                   style={{ boxShadow: '0 0 6px rgba(255, 255, 255, 0.6)' }} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Keep other background types as fallback
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <div 
        className="absolute inset-0"
        style={{
          background: 'radial-gradient(ellipse at top, #1e3a5f 0%, #0a1628 50%, #000000 100%)',
        }}
      />
    </div>
  );
};

export default AnimatedBackground;
