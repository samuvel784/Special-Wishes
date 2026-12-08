import { useEffect, useState, useMemo } from 'react';
import { OccasionType } from '@/types/greeting';

interface CelebrationEffectProps {
  occasion: OccasionType;
}

const occasionEmojis: Partial<Record<OccasionType, string[]>> = {
  'new-year': ['🎆', '🎇', '✨', '🥂', '🎉'],
  'valentines-day': ['❤️', '💕', '💖', '💝', '🌹'],
  'mothers-day': ['🌸', '💐', '🌷', '💮', '🌺'],
  'fathers-day': ['⭐', '🎖️', '🏆', '💪', '👔'],
  'brothers-day': ['🌟', '⭐', '💫', '🤜', '🎮'],
  'sisters-day': ['💜', '🦋', '🌸', '💖', '✨'],
  'teachers-day': ['📚', '🍎', '✏️', '🎓', '⭐'],
  'friendship-day': ['🤝', '💛', '🌟', '🎈', '🎉'],
  'graduation-day': ['🎓', '📜', '🎉', '⭐', '🏆'],
  'anniversary': ['💍', '💖', '🥂', '✨', '💕'],
  'pregnancy': ['👶', '🍼', '💕', '🌸', '⭐'],
  'birthday': ['🎂', '🎈', '🎁', '🎉', '✨'],
};

const CelebrationEffect = ({ occasion }: CelebrationEffectProps) => {
  const [particles, setParticles] = useState<Array<{
    id: number;
    x: number;
    emoji: string;
    delay: number;
    duration: number;
    size: number;
  }>>([]);

  const emojis = useMemo(() => occasionEmojis[occasion] || occasionEmojis.birthday!, [occasion]);

  useEffect(() => {
    // Generate initial particles
    const initialParticles = Array.from({ length: 30 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      emoji: emojis[Math.floor(Math.random() * emojis.length)],
      delay: Math.random() * 2,
      duration: 3 + Math.random() * 2,
      size: 1 + Math.random() * 1.5,
    }));
    setParticles(initialParticles);

    // Continuously add new particles
    const interval = setInterval(() => {
      setParticles(prev => {
        const newParticle = {
          id: Date.now() + Math.random(),
          x: Math.random() * 100,
          emoji: emojis[Math.floor(Math.random() * emojis.length)],
          delay: 0,
          duration: 3 + Math.random() * 2,
          size: 1 + Math.random() * 1.5,
        };
        return [...prev.slice(-40), newParticle];
      });
    }, 300);

    return () => clearInterval(interval);
  }, [emojis]);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-50">
      {/* Radial glow effect */}
      <div className="absolute inset-0 bg-gradient-radial from-primary/10 via-transparent to-transparent animate-pulse" />
      
      {/* Falling particles */}
      {particles.map((particle) => (
        <div
          key={particle.id}
          className="absolute animate-confetti"
          style={{
            left: `${particle.x}%`,
            top: '-5%',
            fontSize: `${particle.size}rem`,
            animationDelay: `${particle.delay}s`,
            animationDuration: `${particle.duration}s`,
          }}
        >
          {particle.emoji}
        </div>
      ))}

      {/* Side sparkles */}
      <div className="absolute top-1/4 left-8 text-4xl animate-sparkle">✨</div>
      <div className="absolute top-1/3 right-12 text-3xl animate-sparkle" style={{ animationDelay: '0.5s' }}>✨</div>
      <div className="absolute top-2/3 left-16 text-3xl animate-sparkle" style={{ animationDelay: '1s' }}>✨</div>
      <div className="absolute top-3/4 right-8 text-4xl animate-sparkle" style={{ animationDelay: '1.5s' }}>✨</div>

      {/* Corner bursts */}
      <div className="absolute top-0 left-0 w-48 h-48 bg-gradient-to-br from-gold/20 to-transparent rounded-full blur-3xl" />
      <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-bl from-primary/20 to-transparent rounded-full blur-3xl" />
      <div className="absolute bottom-0 left-0 w-48 h-48 bg-gradient-to-tr from-coral/20 to-transparent rounded-full blur-3xl" />
      <div className="absolute bottom-0 right-0 w-48 h-48 bg-gradient-to-tl from-rose-gold/20 to-transparent rounded-full blur-3xl" />
    </div>
  );
};

export default CelebrationEffect;
