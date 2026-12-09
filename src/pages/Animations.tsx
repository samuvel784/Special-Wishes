import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { AnimationGallery } from '@/components/animations/AnimationGallery';
import { ANIMATIONS, getPreferredAnimation, setPreferredAnimation } from '@/components/animations/animationRegistry';
import type { AnimationId } from '@/components/animations/animationTypes';
import { applyPageMeta } from '@/lib/pageMeta';
import { AdRailsLayout, MobileAdBanner } from '@/components/ads/AdLayouts';

/** Permanent Animation Gallery. Previews are display-only; "Select" just remembers a default for your next greeting. */
const Animations = () => {
  const navigate = useNavigate();
  const [selected, setSelected] = useState<AnimationId | null>(getPreferredAnimation());
  const choose = (id: AnimationId) => { setSelected(id); setPreferredAnimation(id); };

  useEffect(() => {
    applyPageMeta({
      title: 'Animation Gallery',
      description: 'Preview every celebration animation Special Wishes offers and pick a default for your next greeting.',
      url: `${window.location.origin}/animations`,
    });
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-cream to-champagne/30">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <button
            type="button"
            onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm font-medium text-primary hover:bg-primary/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back
          </button>
          <h1 className="font-display text-xl font-bold sm:text-2xl">Animation Gallery</h1>
        </div>
      </header>
      <AdRailsLayout stickyTopClass="top-20">
      <main className="mx-auto max-w-6xl px-4 py-8">
        <MobileAdBanner className="mb-4" />
        <div className="mb-6 max-w-2xl">
          <p className="text-muted-foreground">
            Pick the celebration your recipient will see. Preview any animation with sample content; previews are free and never save anything.
          </p>
          <p className="mt-2 flex items-center gap-2 text-sm" aria-live="polite">
            <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
            {selected ? <>Selected for your next greeting: <strong>{ANIMATIONS[selected].title}</strong></> : 'No animation selected yet.'}
          </p>
        </div>
        <h2 className="sr-only">Available animations</h2>
        <AnimationGallery selectedId={selected} onSelect={choose} />
        <div className="mt-8 text-center">
          <Link to="/" className="inline-flex h-10 items-center rounded-lg bg-gradient-to-r from-primary to-coral px-5 text-sm font-medium text-primary-foreground shadow hover:opacity-95">
            Create a greeting
          </Link>
        </div>
      </main>
      </AdRailsLayout>
    </div>
  );
};
export default Animations;
