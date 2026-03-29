import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { GreetingData, occasions } from '@/types/greeting';
import { supabase } from '@/lib/supabaseClient';
import PasswordGate from '@/components/PasswordGate';
import MusicGate from '@/components/MusicGate';
import Envelope3D from '@/components/Envelope3D';
import Countdown from '@/components/Countdown';
import ImageSlideshow from '@/components/ImageSlideshow';
import RomanticLetterCard from '@/components/RomanticLetterCard';
import FinalMessageCard from '@/components/FinalMessageCard';

interface GreetingRow {
  id: string;
  occasion: string;
  title: string;
  recipient_name: string;
  sender_name: string;
  messages: string[];
  final_message?: string;
  images?: string[];
  music_url?: string;
  password?: string;
  created_at: string;
  expires_at?: string;
  short_code?: string;
}

// Global image cache
const imageCache = new Map<string, HTMLImageElement>();

const preloadImages = (images: string[]): Promise<void[]> => {
  return Promise.all(
    images.map((src) => {
      return new Promise<void>((resolve) => {
        if (imageCache.has(src)) {
          resolve();
          return;
        }
        const img = new Image();
        img.onload = () => {
          imageCache.set(src, img);
          resolve();
        };
        img.onerror = () => resolve();
        img.src = src;
      });
    })
  );
};

type Stage =
  | 'envelope'
  | 'password'
  | 'music'
  | 'countdown'
  | 'slideshow'
  | 'letter'
  | 'celebration';

const GreetingView = () => {
  const { shortCode } = useParams<{ shortCode: string }>();
  const [greeting, setGreeting] = useState<GreetingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [expired, setExpired] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [stage, setStage] = useState<Stage>('envelope');
  const [needsPassword, setNeedsPassword] = useState(false);
  const [imagesPreloaded, setImagesPreloaded] = useState(false);

  // Fetch greeting from Supabase
  useEffect(() => {
    const fetchGreeting = async () => {
      if (!shortCode) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('greetings')
        .select('*')
        .eq('short_code', shortCode)
        .maybeSingle() as { data: GreetingRow | null; error: Error | null };

      if (error || !data) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      // Check expiry
      if (data.expires_at && new Date(data.expires_at) < new Date()) {
        setExpired(true);
        setLoading(false);
        return;
      }

      // Track view
      try {
        await supabase.rpc('increment_greeting_views', { p_greeting_id: data.id });
        
        // Also insert into greeting_views for analytics
        await supabase.from('greeting_views').insert({
          greeting_id: data.id,
          viewer_user_agent: navigator.userAgent
        });
      } catch (viewError) {
        console.error('Error tracking view:', viewError);
      }

      // Map data to GreetingData type
      const greetingData: GreetingData = {
        id: data.id,
        occasion: data.occasion as GreetingData['occasion'],
        title: data.title,
        recipientName: data.recipient_name,
        senderName: data.sender_name,
        messages: data.messages || [],
        finalMessage: data.final_message || undefined,
        images: data.images || [],
        musicUrl: data.music_url || undefined,
        password: data.password || undefined,
        createdAt: new Date(data.created_at),
      };

      setGreeting(greetingData);
      if (greetingData.password) setNeedsPassword(true);
      setLoading(false);
    };

    fetchGreeting();
  }, [shortCode]);

  // Preload images
  useEffect(() => {
    if (greeting?.images && greeting.images.length > 0 && !imagesPreloaded) {
      preloadImages(greeting.images).then(() => setImagesPreloaded(true));
    } else if (!greeting?.images || greeting.images.length === 0) {
      setImagesPreloaded(true);
    }
  }, [greeting?.images, imagesPreloaded]);

  // Stage handlers
  const handleEnvelopeOpen = () => {
    if (needsPassword && greeting?.password) setStage('password');
    else setStage('music');
  };
  const handlePasswordCorrect = () => setStage('music');
  const handleMusicEnabled = () => setStage('countdown');
  const handleCountdownComplete = () => {
    if (greeting && greeting.images.length > 0) setStage('slideshow');
    else setStage('letter');
  };
  const handleSlideshowComplete = () => setStage('letter');
  const handleLetterComplete = () => setStage('celebration');
  const handleReplay = () => setStage('envelope');

  // Loading screen
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-cream to-champagne/30">
        <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  // Expired greeting
  if (expired) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-cream to-champagne/30 p-4">
        <div className="text-center glass-card rounded-2xl p-8 max-w-md">
          <h1 className="text-2xl font-display font-bold mb-2">Greeting Expired</h1>
          <p className="text-muted-foreground">This greeting link has expired.</p>
        </div>
      </div>
    );
  }

  // Not found
  if (notFound || !greeting) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-cream to-champagne/30 p-4">
        <div className="text-center glass-card rounded-2xl p-8 max-w-md">
          <h1 className="text-2xl font-display font-bold mb-2">Greeting Not Found</h1>
          <p className="text-muted-foreground">
            This greeting doesn't exist or may have been removed.
          </p>
        </div>
      </div>
    );
  }

  const occasion = occasions.find((o) => o.id === greeting.occasion);

  // Password stage
  if (stage === 'password' && greeting.password) {
    return <PasswordGate correctPassword={greeting.password} onCorrectPassword={handlePasswordCorrect} />;
  }

  // Music stage
  if (stage === 'music') {
    return (
      <MusicGate
        musicUrl={greeting.musicUrl}
        onMusicEnabled={handleMusicEnabled}
        recipientName={greeting.recipientName}
        senderName={greeting.senderName}
      />
    );
  }

  // Main stages
  return (
    <div className="min-h-screen relative overflow-hidden">
      {stage === 'envelope' && <Envelope3D onOpen={handleEnvelopeOpen} occasionGradient={occasion?.gradient} />}
      {stage === 'countdown' && <Countdown onComplete={handleCountdownComplete} />}
      {stage === 'slideshow' && <ImageSlideshow images={greeting.images} onComplete={handleSlideshowComplete} />}
      {stage === 'letter' && (
        <RomanticLetterCard
          title={greeting.title}
          messages={greeting.messages}
          senderName={greeting.senderName}
          recipientName={greeting.recipientName}
          onComplete={handleLetterComplete}
        />
      )}
      {stage === 'celebration' && (
        <FinalMessageCard
          title={greeting.title}
          senderName={greeting.senderName}
          recipientName={greeting.recipientName}
          message={greeting.finalMessage}
          onReplay={handleReplay}
          greetingCode={shortCode}
        />
      )}
    </div>
  );
};

export default GreetingView;
