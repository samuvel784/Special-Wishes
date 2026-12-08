import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { GreetingData, occasions } from '@/types/greeting';
import { supabase } from '@/lib/supabaseClient';
import PasswordGate from '@/components/PasswordGate';
import MusicGate from '@/components/MusicGate';
import MusicPlayer from '@/components/MusicPlayer';
import Envelope3D from '@/components/Envelope3D';
import Countdown from '@/components/Countdown';
import ImageSlideshow from '@/components/ImageSlideshow';
import RomanticLetterCard from '@/components/RomanticLetterCard';
import FinalMessageCard from '@/components/FinalMessageCard';
import { AdRailsLayout, MobileAdBanner } from '@/components/ads/AdLayouts';
import { AnimationStage } from '@/components/animations/AnimationStage';
import { normalizeAnimationId } from '@/components/animations/animationRegistry';
import { normalizeAnimationConfig } from '@/components/animations/animationConfig';
import { fetchPublicGreeting } from '@/lib/greetingApi';
import { applyPageMeta } from '@/lib/pageMeta';
import { SendGreetingBackButton } from '@/components/reply/SendGreetingBackButton';
import { stopBackgroundAudio } from '@/lib/backgroundAudio';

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
  animation_id?: string | null;
  animation_config?: unknown;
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
  | 'animation'
  | 'celebration';

const GreetingView = () => {
  const { shortCode } = useParams<{ shortCode: string }>();
  const [greeting, setGreeting] = useState<GreetingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [expired, setExpired] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [stage, setStage] = useState<Stage>('envelope');
  const [locked, setLocked] = useState(false);
  const [imagesPreloaded, setImagesPreloaded] = useState(false);

  // Give each shared link its own title/description/image so messaging apps and browser tabs
  // show the recipient and the sender instead of the generic site title.
  useEffect(() => {
    if (!greeting) return;
    applyPageMeta({
      title: `${greeting.title || 'A special message'} for ${greeting.recipientName}`,
      description:
        greeting.messages?.[0]?.slice(0, 160) ||
        `${greeting.senderName} sent you a Special Wishes greeting.`,
      image: greeting.images?.[0] || undefined,
      type: 'article',
    });
  }, [greeting]);

  useEffect(() => {
    if (notFound) applyPageMeta({ title: 'Greeting not found', noIndex: true });
  }, [notFound]);

  useEffect(() => {
    if (expired) applyPageMeta({ title: 'Greeting expired', noIndex: true });
  }, [expired]);

  useEffect(() => {
    if (locked) applyPageMeta({ title: 'Protected greeting', noIndex: true });
  }, [locked]);

  // Map the (already password-verified) server payload to the viewer's data shape.
  const applyGreeting = (data: GreetingRow) => {
    // Track the view only once the content is delivered. Fire-and-forget and in parallel: the greeting
    // must not wait on analytics round-trips before it renders.
    void Promise.allSettled([
      supabase.rpc('increment_greeting_views', { p_greeting_id: data.id }),
      supabase.from('greeting_views').insert({ greeting_id: data.id, viewer_user_agent: navigator.userAgent }),
    ]);

    setGreeting({
      id: data.id,
      occasion: data.occasion as GreetingData['occasion'],
      title: data.title,
      recipientName: data.recipient_name,
      senderName: data.sender_name,
      messages: data.messages || [],
      finalMessage: data.final_message || undefined,
      images: data.images || [],
      musicUrl: data.music_url || undefined,
      // Allow-listed id or null: legacy greetings (no id) and tampered values fall back to the previous design.
      animationId: normalizeAnimationId(data.animation_id),
      animationConfig: data.animation_config ?? null,
      createdAt: new Date(data.created_at),
    });
    setLocked(false);
    setLoading(false);
  };

  // Fetch greeting through the server. Protected greetings return NO content until the password verifies.
  useEffect(() => {
    let live = true;
    const fetchGreeting = async () => {
      // Opening a different greeting reuses this component, so clear every stage of the previous
      // one and stop its music before the new content arrives.
      setGreeting(null);
      setExpired(false);
      setNotFound(false);
      setLocked(false);
      setStage('envelope');
      setImagesPreloaded(false);
      setLoading(true);
      stopBackgroundAudio();

      if (!shortCode) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      const result = await fetchPublicGreeting(shortCode);
      // The visitor may have navigated to another greeting while this request was in flight.
      if (!live) return;
      switch (result.status) {
        case 'ok':
          applyGreeting(result.greeting as unknown as GreetingRow);
          return;
        case 'password_required':
          setLocked(true);
          setLoading(false);
          return;
        case 'expired':
          setExpired(true);
          setLoading(false);
          return;
        default:
          setNotFound(true);
          setLoading(false);
      }
    };

    void fetchGreeting();
    return () => { live = false; };
  }, [shortCode]);

  // Leaving the greeting must stop its music; otherwise the track would follow the visitor
  // to the dashboard or another page with no control to stop it.
  useEffect(() => () => stopBackgroundAudio(), []);

  // Server-side password check (bcrypt in the database). Never compares anything in the browser.
  const verifyPassword = async (password: string): Promise<'ok' | 'wrong' | 'locked' | 'error'> => {
    if (!shortCode) return 'error';
    const result = await fetchPublicGreeting(shortCode, password);
    if (result.status === 'ok') {
      applyGreeting(result.greeting as unknown as GreetingRow);
      return 'ok';
    }
    if (result.status === 'wrong_password') return 'wrong';
    if (result.status === 'locked') return 'locked';
    if (result.status === 'expired') { setExpired(true); return 'ok'; }
    return 'error';
  };

  // Preload images
  useEffect(() => {
    if (greeting?.images && greeting.images.length > 0 && !imagesPreloaded) {
      preloadImages(greeting.images).then(() => setImagesPreloaded(true));
    } else if (!greeting?.images || greeting.images.length === 0) {
      setImagesPreloaded(true);
    }
  }, [greeting?.images, imagesPreloaded]);

  // Stage handlers
  const handleEnvelopeOpen = () => setStage('music');
  const handleMusicEnabled = () => setStage('countdown');
  const handleCountdownComplete = () => {
    if (greeting && greeting.images.length > 0) setStage('slideshow');
    else setStage('letter');
  };
  const handleSlideshowComplete = () => setStage('letter');
  const handleLetterComplete = () => {
    const scene = greeting ? normalizeAnimationConfig(greeting.animationConfig, greeting.animationId).scene : null;
    setStage(scene ? 'animation' : 'celebration');
  };
  const handleAnimationDone = () => setStage('celebration');
  const handleReplay = () => {
    stopBackgroundAudio();
    setStage('envelope');
  };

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
  // Protected greeting: nothing but the password screen until the server verifies the password.
  if (locked) {
    return (
      <AdRailsLayout>
        <div className="greeting-light">
          <MobileAdBanner />
          <PasswordGate onVerify={verifyPassword} />
        </div>
      </AdRailsLayout>
    );
  }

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

  // Music stage
  if (stage === 'music') {
    return (
      <AdRailsLayout>
        <div className="greeting-light">
          <MobileAdBanner />
          <MusicGate
            musicUrl={greeting.musicUrl}
            onMusicEnabled={handleMusicEnabled}
            recipientName={greeting.recipientName}
            senderName={greeting.senderName}
          />
        </div>
      </AdRailsLayout>
    );
  }

  // Main stages
  return (
    <AdRailsLayout>
    <div className="min-h-screen relative overflow-hidden greeting-light">
      <MobileAdBanner />
      {greeting.musicUrl && stage !== 'envelope' && stage !== 'music' && (
        <MusicPlayer musicUrl={greeting.musicUrl} />
      )}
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
      {stage === 'animation' && (
        <AnimationStage
          animationId={greeting.animationId}
          config={normalizeAnimationConfig(greeting.animationConfig, greeting.animationId)}
          recipientName={greeting.recipientName}
          senderName={greeting.senderName}
          title={greeting.title}
          message={greeting.finalMessage || greeting.messages[0] || ''}
          onContinue={handleAnimationDone}
          continueLabel="Open final card"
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
          extra={shortCode ? <SendGreetingBackButton code={shortCode} occasion={greeting.occasion} senderName={greeting.senderName} placement="celebration" /> : null}
        />
      )}
    </div>
    </AdRailsLayout>
  );
};

export default GreetingView;
