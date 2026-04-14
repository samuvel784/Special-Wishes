import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import Envelope3D from '@/components/Envelope3D';
import Countdown from '@/components/Countdown';
import ImageSlideshow from '@/components/ImageSlideshow';
import RomanticLetterCard from '@/components/RomanticLetterCard';
import CelebrationEffect from '@/components/CelebrationEffect';
import MusicPlayer from '@/components/MusicPlayer';
import PasswordGate from '@/components/PasswordGate';
import Celebration3D from '@/components/Celebration3D';
import { GreetingData, occasions } from '@/types/greeting';
import { cn } from '@/lib/utils';

type ViewStage = 'password' | 'envelope' | 'countdown' | 'slideshow' | 'letter' | 'celebration';

const ViewGreeting = () => {
  const { id } = useParams<{ id: string }>();
  const [greeting, setGreeting] = useState<GreetingData | null>(null);
  const [stage, setStage] = useState<ViewStage>('envelope');
  const [isLoading, setIsLoading] = useState(true);
  const [musicStarted, setMusicStarted] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const fadeInIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Load greeting from localStorage
    const storedGreeting = localStorage.getItem(`greeting-${id}`);
    
    if (storedGreeting) {
      const parsed = JSON.parse(storedGreeting);
      // Handle legacy single message format
      if (typeof parsed.message === 'string' && !parsed.messages) {
        parsed.messages = [parsed.message];
      }
      setGreeting(parsed);
      
      // Check if password protection is enabled
      if (parsed.password) {
        setStage('password');
      }
    }
    
    setIsLoading(false);
  }, [id]);

  // Start music when envelope opens
  const startMusic = () => {
    if (greeting?.musicUrl && audioRef.current && !musicStarted) {
      audioRef.current.volume = 0;
      audioRef.current.play().then(() => {
        // Fade in
        let vol = 0;
        fadeInIntervalRef.current = setInterval(() => {
          vol = Math.min(vol + 0.05, 0.7);
          if (audioRef.current) audioRef.current.volume = vol;
          if (vol >= 0.7) {
            if (fadeInIntervalRef.current) clearInterval(fadeInIntervalRef.current);
          }
        }, 100);
        setMusicStarted(true);
      }).catch(() => {
        // Autoplay blocked, will show play button
      });
    }
  };

  // Cleanup fadeIn interval on unmount
  useEffect(() => {
    return () => {
      if (fadeInIntervalRef.current) {
        clearInterval(fadeInIntervalRef.current);
      }
    };
  }, []);

  const handlePasswordCorrect = () => {
    setStage('envelope');
  };

  const handleEnvelopeOpen = () => {
    startMusic();
    setStage('countdown');
  };

  const handleCountdownComplete = () => {
    // Skip slideshow if no images
    if (greeting && greeting.images.length > 0) {
      setStage('slideshow');
    } else {
      setStage('letter');
    }
  };

  const handleSlideshowComplete = () => {
    setStage('letter');
  };

  const handleLetterComplete = () => {
    playSound('celebration'); // Play celebration sound effect
    setStage('celebration');
  };

  const handleReplay = () => {
    setStage('envelope');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-cream to-champagne/30 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground font-display">Preparing your greeting...</p>
        </div>
      </div>
    );
  }

  if (!greeting) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-cream to-champagne/30 flex items-center justify-center p-4">
        <div className="text-center glass-card rounded-3xl p-8">
          <span className="text-6xl mb-4 block">😢</span>
          <h1 className="text-2xl font-display font-bold text-foreground mb-2">
            Greeting Not Found
          </h1>
          <p className="text-muted-foreground mb-6">
            This greeting may have been removed or the link is incorrect.
          </p>
        </div>
      </div>
    );
  }

  const occasion = occasions.find(o => o.id === greeting.occasion);
  const messages = greeting.messages || [greeting.message];

  // Password protection stage
  if (stage === 'password' && greeting.password) {
    return (
      <PasswordGate
        correctPassword={greeting.password}
        onCorrectPassword={handlePasswordCorrect}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-cream to-champagne/30 relative overflow-hidden">
      {/* Hidden audio element for music */}
      {greeting.musicUrl && (
        <audio ref={audioRef} src={greeting.musicUrl} loop />
      )}

      {/* Background gradient based on occasion */}
      <div className={cn(
        "absolute inset-0 opacity-20 bg-gradient-to-br transition-opacity duration-1000",
        occasion?.gradient || 'from-primary to-coral'
      )} />

      {/* Music Player (visible after envelope opens) */}
      {musicStarted && stage !== 'envelope' && stage !== 'countdown' && (
        <MusicPlayer musicUrl={greeting.musicUrl} autoPlay={false} />
      )}

      {/* Celebration Effects */}
      {stage === 'celebration' && <CelebrationEffect occasion={greeting.occasion} />}

      {/* Main Content */}
      <div className="relative min-h-screen flex flex-col">
        {/* Content Area */}
        <div className="flex-1 flex items-center justify-center p-4">
          {stage === 'envelope' && (
            <Envelope3D
              onOpen={handleEnvelopeOpen}
              occasionGradient={occasion?.gradient}
            />
          )}

          {stage === 'countdown' && (
            <Countdown onComplete={handleCountdownComplete} />
          )}

          {stage === 'slideshow' && (
            <ImageSlideshow
              images={greeting.images}
              onComplete={handleSlideshowComplete}
            />
          )}

          {stage === 'letter' && (
            <RomanticLetterCard
              title={greeting.title}
              recipientName={greeting.recipientName}
              senderName={greeting.senderName}
              messages={messages}
              onComplete={handleLetterComplete}
            />
          )}

          {stage === 'celebration' && occasion && (
            <Celebration3D
              title={greeting.title}
              senderName={greeting.senderName}
              recipientName={greeting.recipientName}
              occasion={greeting.occasion}
              occasionIcon={occasion.icon}
              message={messages[0]}
              onReplay={handleReplay}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default ViewGreeting;
