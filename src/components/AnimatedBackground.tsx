import { useMemo } from 'react';

type BackgroundType = 'nebula' | 'party' | 'moon' | 'nature' | 'snow';

interface AnimatedBackgroundProps {
  type?: BackgroundType;
}

// Opening page color palette
const OPENING_COLORS = [
  'hsl(0, 70%, 35%)',      // Red
  'hsl(280, 60%, 25%)',    // Dark Purple
  'hsl(220, 70%, 25%)',    // Dark Blue
  'hsl(330, 60%, 30%)',    // Dark Pink
  'hsl(20, 70%, 30%)',     // Dark Orange
  'hsl(350, 65%, 35%)',    // Ruby Red
  'hsl(215, 75%, 30%)',    // Sapphire
  'hsl(270, 60%, 35%)',    // Violet
  'hsl(0, 80%, 25%)',      // Blood Red
  'hsl(240, 60%, 30%)',    // Indigo
  'hsl(300, 60%, 35%)',    // Magenta
  'hsl(350, 50%, 35%)',    // Light Maroon
];

export const getRandomOpeningColor = () => {
  return OPENING_COLORS[Math.floor(Math.random() * OPENING_COLORS.length)];
};

const AnimatedBackground = ({ type = 'nebula' }: AnimatedBackgroundProps) => {
  const stars = useMemo(() => 
    [...Array(80)].map((_, i) => ({
      left: `${Math.random() * 100}%`,
      top: `${Math.random() * 100}%`,
      size: 1 + Math.random() * 2,
      delay: Math.random() * 3,
      duration: 2 + Math.random() * 3,
    })), []
  );

  const partyLights = useMemo(() => 
    [...Array(20)].map((_, i) => ({
      left: `${Math.random() * 100}%`,
      color: ['#ff6b6b', '#feca57', '#48dbfb', '#ff9ff3', '#54a0ff', '#5f27cd'][Math.floor(Math.random() * 6)],
      delay: Math.random() * 2,
      duration: 1 + Math.random() * 2,
    })), []
  );

  const snowflakes = useMemo(() => 
    [...Array(50)].map((_, i) => ({
      left: `${Math.random() * 100}%`,
      size: 4 + Math.random() * 8,
      delay: Math.random() * 5,
      duration: 5 + Math.random() * 10,
      sway: 20 + Math.random() * 40,
    })), []
  );

  if (type === 'nebula') {
    return (
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Deep space background */}
        <div 
          className="absolute inset-0"
          style={{
            background: 'radial-gradient(ellipse at 30% 20%, hsl(280 80% 15% / 0.8) 0%, transparent 50%), radial-gradient(ellipse at 70% 80%, hsl(220 80% 20% / 0.6) 0%, transparent 50%), radial-gradient(ellipse at 50% 50%, hsl(260 70% 10%) 0%, hsl(240 80% 5%) 100%)',
          }}
        />
        
        {/* Nebula clouds */}
        <div 
          className="absolute w-[600px] h-[400px] rounded-full opacity-30 blur-3xl animate-nebula-drift"
          style={{
            background: 'radial-gradient(circle, hsl(280 70% 50% / 0.4) 0%, hsl(320 60% 40% / 0.2) 50%, transparent 70%)',
            top: '10%',
            left: '20%',
          }}
        />
        <div 
          className="absolute w-[500px] h-[350px] rounded-full opacity-25 blur-3xl animate-nebula-drift-reverse"
          style={{
            background: 'radial-gradient(circle, hsl(200 70% 50% / 0.3) 0%, hsl(240 60% 40% / 0.2) 50%, transparent 70%)',
            bottom: '20%',
            right: '15%',
            animationDelay: '2s',
          }}
        />
        <div 
          className="absolute w-[400px] h-[300px] rounded-full opacity-20 blur-3xl animate-nebula-pulse"
          style={{
            background: 'radial-gradient(circle, hsl(350 60% 50% / 0.3) 0%, transparent 60%)',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
          }}
        />
        
        {/* Stars */}
        {stars.map((star, i) => (
          <div
            key={i}
            className="absolute rounded-full bg-white animate-twinkle"
            style={{
              left: star.left,
              top: star.top,
              width: star.size,
              height: star.size,
              animationDelay: `${star.delay}s`,
              animationDuration: `${star.duration}s`,
              boxShadow: `0 0 ${star.size * 2}px ${star.size}px rgba(255,255,255,0.3)`,
            }}
          />
        ))}
      </div>
    );
  }

  if (type === 'party') {
    return (
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div 
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(135deg, hsl(260 50% 15%) 0%, hsl(280 60% 10%) 50%, hsl(300 50% 8%) 100%)',
          }}
        />
        
        {/* Party lights */}
        {partyLights.map((light, i) => (
          <div
            key={i}
            className="absolute w-4 h-32 opacity-60 animate-party-light"
            style={{
              left: light.left,
              top: 0,
              background: `linear-gradient(to bottom, ${light.color}, transparent)`,
              animationDelay: `${light.delay}s`,
              animationDuration: `${light.duration}s`,
              filter: 'blur(2px)',
            }}
          />
        ))}
        
        {/* Disco ball effect */}
        <div 
          className="absolute top-10 left-1/2 -translate-x-1/2 w-20 h-20 rounded-full animate-disco"
          style={{
            background: 'radial-gradient(circle, rgba(255,255,255,0.8) 0%, rgba(200,200,200,0.4) 50%, transparent 70%)',
            boxShadow: '0 0 60px 20px rgba(255,255,255,0.2)',
          }}
        />
      </div>
    );
  }

  if (type === 'moon') {
    return (
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Night sky */}
        <div 
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(to bottom, hsl(220 60% 8%) 0%, hsl(230 50% 15%) 50%, hsl(220 40% 20%) 100%)',
          }}
        />
        
        {/* Moon */}
        <div 
          className="absolute top-[10%] right-[15%] w-24 h-24 sm:w-32 sm:h-32 rounded-full animate-moon-glow"
          style={{
            background: 'radial-gradient(circle at 30% 30%, hsl(50 20% 95%) 0%, hsl(45 15% 85%) 50%, hsl(40 10% 75%) 100%)',
            boxShadow: '0 0 80px 30px hsla(45, 80%, 70%, 0.3), 0 0 120px 60px hsla(45, 70%, 60%, 0.15)',
          }}
        />
        
        {/* Clouds drifting */}
        <div 
          className="absolute bottom-[20%] w-[200%] h-40 animate-clouds"
          style={{
            background: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 1000 100\'%3E%3Cellipse cx=\'100\' cy=\'50\' rx=\'80\' ry=\'40\' fill=\'rgba(255,255,255,0.1)\'/%3E%3Cellipse cx=\'300\' cy=\'60\' rx=\'100\' ry=\'50\' fill=\'rgba(255,255,255,0.08)\'/%3E%3Cellipse cx=\'550\' cy=\'45\' rx=\'90\' ry=\'45\' fill=\'rgba(255,255,255,0.1)\'/%3E%3Cellipse cx=\'800\' cy=\'55\' rx=\'110\' ry=\'55\' fill=\'rgba(255,255,255,0.07)\'/%3E%3C/svg%3E") repeat-x',
          }}
        />
        
        {/* Stars */}
        {stars.slice(0, 40).map((star, i) => (
          <div
            key={i}
            className="absolute rounded-full bg-white animate-twinkle"
            style={{
              left: star.left,
              top: star.top,
              width: star.size,
              height: star.size,
              animationDelay: `${star.delay}s`,
              animationDuration: `${star.duration}s`,
            }}
          />
        ))}
      </div>
    );
  }

  if (type === 'nature') {
    return (
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Sky gradient */}
        <div 
          className="absolute inset-0 animate-sky-cycle"
          style={{
            background: 'linear-gradient(to bottom, hsl(200 70% 60%) 0%, hsl(45 80% 75%) 70%, hsl(35 90% 70%) 100%)',
          }}
        />
        
        {/* Sun */}
        <div 
          className="absolute top-[15%] right-[20%] w-20 h-20 sm:w-28 sm:h-28 rounded-full animate-sun-pulse"
          style={{
            background: 'radial-gradient(circle, hsl(45 100% 60%) 0%, hsl(35 100% 55%) 50%, hsl(25 100% 50%) 100%)',
            boxShadow: '0 0 80px 40px hsla(45, 100%, 50%, 0.4)',
          }}
        />
        
        {/* Green hills/land */}
        <div 
          className="absolute bottom-0 left-0 right-0 h-[30%]"
          style={{
            background: 'linear-gradient(to bottom, hsl(120 40% 35%) 0%, hsl(120 50% 25%) 100%)',
            borderRadius: '100% 100% 0 0 / 50% 50% 0 0',
          }}
        />
        
        {/* Grass texture */}
        <div 
          className="absolute bottom-0 left-0 right-0 h-[15%]"
          style={{
            background: 'linear-gradient(to bottom, transparent, hsl(120 45% 20%))',
          }}
        />
      </div>
    );
  }

  if (type === 'snow') {
    return (
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Winter sky */}
        <div 
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(to bottom, hsl(210 30% 25%) 0%, hsl(200 25% 40%) 50%, hsl(195 20% 55%) 100%)',
          }}
        />
        
        {/* Snowflakes */}
        {snowflakes.map((flake, i) => (
          <div
            key={i}
            className="absolute text-white animate-snowfall"
            style={{
              left: flake.left,
              top: '-5%',
              fontSize: flake.size,
              animationDelay: `${flake.delay}s`,
              animationDuration: `${flake.duration}s`,
              opacity: 0.8,
              '--sway': `${flake.sway}px`,
            } as React.CSSProperties}
          >
            ❄
          </div>
        ))}
        
        {/* Snow ground */}
        <div 
          className="absolute bottom-0 left-0 right-0 h-[20%]"
          style={{
            background: 'linear-gradient(to bottom, hsl(0 0% 95%) 0%, hsl(0 0% 90%) 100%)',
            borderRadius: '100% 100% 0 0 / 30% 30% 0 0',
          }}
        />
        
        {/* Snowman */}
        <div className="absolute bottom-[15%] left-[20%] flex flex-col items-center">
          <div className="w-8 h-8 rounded-full bg-white shadow-lg" />
          <div className="w-12 h-12 rounded-full bg-white shadow-lg -mt-2" />
          <div className="w-16 h-14 rounded-full bg-white shadow-lg -mt-3" />
        </div>
      </div>
    );
  }

  return null;
};

export default AnimatedBackground;