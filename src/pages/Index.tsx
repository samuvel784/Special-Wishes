import { REPLY_CODE_RE } from "@/lib/replyApi";
import { useEffect, useState, useRef } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { useAuth, useTokens } from "@/hooks";
import { Heart, Sparkles, Gift, ArrowRight, Coins, LayoutDashboard, Mail, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import OccasionCard from "@/components/OccasionCard";
import CreateGreetingForm from "@/components/CreateGreetingForm";
import { AdRailsLayout, MobileAdBanner } from "@/components/ads/AdLayouts";
import { ThemeToggle } from "@/components/ThemeToggle";
import { mainOccasions, moreOccasions, occasions, Occasion } from "@/types/greeting";
import { applyPageMeta } from "@/lib/pageMeta";

const Index = () => {
  const [selectedOccasion, setSelectedOccasion] = useState<Occasion | null>(null);
  const [replyTo, setReplyTo] = useState<{ code: string } | null>(null);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { tokens: userTokens } = useTokens(user?.id ?? null);
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [showAuthPopup, setShowAuthPopup] = useState(false);

  // Restore the site-wide title/description when coming back from a greeting page.
  useEffect(() => {
    applyPageMeta();
  }, []);

  // Check for occasion parameter in URL
  useEffect(() => {
    const occasionParam = searchParams.get('occasion');
    if (occasionParam) {
      const foundOccasion = occasions.find(o => o.id === occasionParam);
      if (foundOccasion) {
        setSelectedOccasion(foundOccasion);
        const replyParam = searchParams.get('reply');
        setReplyTo(replyParam && REPLY_CODE_RE.test(replyParam) ? { code: replyParam } : null);
        // Clear the URL parameter after setting the occasion
        navigate('/', { replace: true });
      }
    }
  }, [searchParams, navigate]);

  // =========================
  // CLICK OUTSIDE MENU
  // =========================
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    if (open) document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, [open]);

   // =========================
   // CREATE GREETING FLOW
   // =========================
  if (selectedOccasion) {
    return (
      <CreateGreetingForm
        occasion={selectedOccasion}
        replyTo={replyTo ?? undefined}
        onBack={() => { setSelectedOccasion(null); setReplyTo(null); }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-cream to-champagne/30 overflow-x-clip">
      
      {/* Decorative background elements */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-20 left-10 text-6xl opacity-10 animate-float">💌</div>
        <div className="absolute top-40 right-20 text-5xl opacity-10 animate-float-delayed">✨</div>
        <div className="absolute bottom-40 left-20 text-5xl opacity-10 animate-float">💖</div>
        <div className="absolute bottom-20 right-10 text-6xl opacity-10 animate-float-delayed">🎁</div>
      </div>

      {/* Glass Morphism Navbar */}
      <div className="fixed top-0 left-0 right-0 z-50 bg-white/70 dark:bg-slate-950/70 backdrop-blur-xl border-b border-white/20 dark:border-white/10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div 
              className="flex items-center gap-2 cursor-pointer group"
              onClick={() => navigate("/")}
            >
              <img 
                src="/heart.ico" 
                alt="Heart" 
                className="w-10 h-10 object-contain group-hover:scale-110 transition-transform"
              />
              <span className="font-display font-bold text-lg text-foreground group-hover:text-primary transition-colors">
                Special Wishes
              </span>
            </div>

            {/* Auth Section */}
            <div className="flex items-center gap-2 md:gap-4">
              {/* Nav Links - Right aligned */}
              <div className="hidden md:flex items-center gap-1">
                <Button
                  variant="ghost"
                  onClick={() => navigate("/ready-to-share")}
                  className="text-sm font-medium text-foreground/80 hover:text-foreground hover:bg-primary/10"
                >
                  Ready to Share
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => navigate("/animations")}
                  className="text-sm font-medium text-foreground/80 hover:text-foreground hover:bg-primary/10"
                >
                  Animations
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => navigate("/about")}
                  className="text-sm font-medium text-foreground/80 hover:text-foreground hover:bg-primary/10"
                >
                  About
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => navigate("/contact")}
                  className="text-sm font-medium text-foreground/80 hover:text-foreground hover:bg-primary/10"
                >
                  Contact
                </Button>
              </div>

              {/* Mobile: the text links above are hidden, so keep the library and gallery one tap away */}
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden text-foreground/80"
                onClick={() => navigate("/ready-to-share")}
                aria-label="Ready to Share greetings"
              >
                <Gift className="w-4 h-4" aria-hidden="true" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="md:hidden gap-1.5 text-foreground/80"
                onClick={() => navigate("/animations")}
                aria-label="Animation Gallery"
              >
                <Wand2 className="w-4 h-4" aria-hidden="true" />
                <span className="text-sm">Animations</span>
              </Button>

              <ThemeToggle />

              {!user ? (
                <button
                  onClick={() => navigate("/google-auth")}
                  className="px-5 py-2 rounded-full bg-gradient-to-r from-primary to-coral hover:from-primary/90 hover:to-coral/90 text-white text-sm font-semibold shadow-md hover:shadow-lg transition-all hover:scale-105 active:scale-95"
                >
                 Sign Up
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <div 
                    onClick={() => navigate("/premium")}
                    className="flex items-center gap-2 bg-amber-50/80 dark:bg-amber-400/10 backdrop-blur-sm border border-amber-200/50 dark:border-amber-400/20 px-3 py-1.5 rounded-full cursor-pointer hover:bg-amber-100/50 dark:hover:bg-amber-400/20 transition-colors"
                  >
                    <Coins className="w-4 h-4 text-amber-500" fill="currentColor" />
                    <span className="text-sm font-semibold text-amber-700 dark:text-amber-300">{userTokens}</span>
                  </div>

                  <div className="relative" ref={menuRef}>
                    <img
                      src={user?.user_metadata?.avatar_url || "https://ui-avatars.com/api/?name=User&background=random"}
                      alt="Profile"
                      referrerPolicy="no-referrer"
                      onClick={() => setOpen((v) => !v)}
                      className="w-9 h-9 rounded-full cursor-pointer border-2 border-white shadow-md hover:ring-4 ring-primary/20 transition-all"
                    />

                    {open && (
                      <div className="absolute right-0 mt-3 w-56 bg-white/90 dark:bg-slate-900/95 backdrop-blur-xl rounded-xl shadow-xl border border-gray-100/50 dark:border-white/10 overflow-hidden animate-in fade-in zoom-in duration-200">
                        <div className="px-4 py-3 border-b border-gray-100/50 dark:border-white/10 bg-gray-50/50 dark:bg-white/5">
                          <p className="text-sm font-semibold text-foreground">{user.user_metadata?.name || "User"}</p>
                          <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                        </div>
                        <div className="py-1">
                          <button
                            onClick={() => { navigate("/dashboard"); setOpen(false); }}
                            className="w-full px-4 py-2.5 text-sm text-foreground hover:bg-rose-50 dark:hover:bg-white/5 text-left flex items-center gap-3"
                          >
                            <LayoutDashboard className="w-4 h-4 text-rose-500" /> Dashboard
                          </button>
                          <button
                            onClick={() => { navigate("/animations"); setOpen(false); }}
                            className="w-full px-4 py-2.5 text-sm text-foreground hover:bg-rose-50 dark:hover:bg-white/5 text-left flex items-center gap-3"
                          >
                            <Wand2 className="w-4 h-4 text-rose-500" /> Animation Gallery
                          </button>
                          <button
                            onClick={() => { navigate("/ready-to-share"); setOpen(false); }}
                            className="w-full px-4 py-2.5 text-sm text-foreground hover:bg-rose-50 dark:hover:bg-white/5 text-left flex items-center gap-3"
                          >
                            <Gift className="w-4 h-4 text-rose-500" /> Ready to Share
                          </button>
                          <button
                            onClick={() => { navigate("/premium"); setOpen(false); }}
                            className="w-full px-4 py-2.5 text-sm text-foreground hover:bg-rose-50 dark:hover:bg-white/5 text-left flex items-center gap-3"
                          >
                            <Sparkles className="w-4 h-4 text-rose-500" /> Buy Tokens
                          </button>
                          <div className="border-t border-gray-100 dark:border-white/10 my-1" />
                          <button
                            onClick={logout}
                            className="w-full px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 text-left flex items-center gap-3"
                          >
                            <span className="transform scale-90">🚪</span> Logout
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <AdRailsLayout stickyTopClass="top-24">

      {/* Hero Section */}
      <section className="relative pt-24 sm:pt-28 pb-8 sm:pb-10 px-3 sm:px-4">
        <MobileAdBanner className="mb-4" />
        <div className="max-w-4xl mx-auto text-center">
          <div className="flex justify-center mb-6 sm:mb-8 animate-scale-in">
            <div className="relative">
              <div className="w-20 h-20 sm:w-28 sm:h-28 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-primary via-coral to-rose-gold flex items-center justify-center shadow-2xl animate-float overflow-hidden">
                <Mail className="w-14 h-14 sm:w-20 sm:h-20 text-white" />
              </div>
              <div className="absolute -top-3 -right-2 sm:-top-3 sm:-right-3 w-7 h-7 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-gold to-amber-500 flex items-center justify-center shadow-lg animate-sparkle">
                <Sparkles className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-white" fill="white" />
              </div>
              <div className="absolute -bottom-1 -left-1 sm:-bottom-2 sm:-left-2 w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-gradient-to-br from-rose-gold to-primary flex items-center justify-center shadow-lg animate-heart-beat">
                <Heart className="w-3 h-3 sm:w-4 sm:h-4 text-white" fill="white" />
              </div>
            </div>
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-7xl font-display font-bold mb-3 sm:mb-4 animate-fade-up">
            <span className="text-gradient">Special</span>
            <span className="text-foreground"> Wishes</span>
          </h1>

          <p className="text-lg sm:text-xl md:text-2xl text-muted-foreground max-w-2xl mx-auto mb-4 sm:mb-6 animate-fade-up font-display px-2" style={{ animationDelay: '100ms' }}>
            Express emotions through <span className="text-primary">music</span>& <span className="text-coral">animation</span> & <span className="text-gold">storytelling</span>
          </p>

          <p className="text-sm sm:text-base md:text-lg text-muted-foreground/80 max-w-xl mx-auto mb-8 sm:mb-10 animate-fade-up px-4" style={{ animationDelay: '150ms' }}>
            Create magical interactive greetings with 2D envelope animations, 
            beautiful photo slideshows, and heartfelt messages for your loved ones
          </p>

          <div className="flex items-center justify-center gap-2 sm:gap-3 text-primary animate-fade-up" style={{ animationDelay: '200ms' }}>
            <Heart className="w-4 h-4 sm:w-5 sm:h-5 animate-heart-beat" />
            <span className="font-medium text-base sm:text-lg">Choose an occasion to begin</span>
            <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 animate-bounce-x" />
          </div>
        </div>
      </section>

      {/*Notification popup for unauthenticated users when they try to create a greeting*/}
      {showAuthPopup && (
  <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm">
    <div className="bg-card text-card-foreground rounded-2xl shadow-2xl p-8 w-[90%] max-w-sm text-center border border-border">
      
      <h2 className="text-xl font-bold mb-3 text-foreground">
        Sign Up Required
      </h2>

      <p className="text-sm text-muted-foreground mb-6">
        Please sign up to create greetings.
      </p>

      <div className="flex flex-col gap-3">
        <button
          onClick={() => {
            setShowAuthPopup(false);
            navigate("/google-auth");
          }}
          className="w-full py-2 rounded-full bg-rose-500 hover:bg-rose-600 text-white font-semibold transition-all"
        >
          Sign Up with Google
        </button>

        <button
          onClick={() => setShowAuthPopup(false)}
          className="text-sm text-muted-foreground hover:underline"
        >
          Cancel
        </button>
      </div>
    </div>
  </div>
)}

     
      {/* Occasions Grid */}
<section className="relative px-3 sm:px-4 pb-12 sm:pb-16">
  <div className="max-w-6xl mx-auto">
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-6">
      {mainOccasions.map((occasion, index) => (
        <OccasionCard
          key={occasion.id}
          occasion={occasion}
          index={index}
          onClick={() => {
            if (!user) {
              setShowAuthPopup(true);
              return;
            }

            setSelectedOccasion(occasion);
          }}
        />
      ))}
      
      {/* More Button Card */}
      <button
        onClick={() => navigate("/more")}
        className="group relative flex flex-col items-center justify-center p-6 sm:p-8 rounded-2xl border-2 border-dashed border-primary/30 bg-white/50 dark:bg-white/5 hover:bg-primary/5 dark:hover:bg-primary/10 hover:border-primary transition-all duration-300 min-h-[160px] sm:min-h-[180px] card-hover"
      >
        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-gradient-to-br from-primary to-coral flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
          <Sparkles className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
        </div>
        <span className="text-sm sm:text-base font-semibold text-foreground">More</span>
        <span className="text-xs text-muted-foreground mt-1">+{moreOccasions.length} occasions</span>
      </button>
    </div>
  </div>
</section>

      {/* Features Section */}
      <section className="relative px-3 sm:px-4 pb-12 sm:pb-16">
        <div className="max-w-5xl mx-auto">
          <div className="glass-card rounded-2xl sm:rounded-3xl p-6 sm:p-8 md:p-12">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-display font-bold text-center text-foreground mb-6 sm:mb-10">
              Create <span className="text-gradient">Magical</span> Moments
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 md:gap-8">
              {[
                { icon: '✉️', title: '3D Envelope', description: 'Interactive envelope with stunning open animation' },
                { icon: '🎵', title: 'Background Music', description: 'Auto-plays with smooth fade effects' },
                { icon: '🖼️', title: 'Ken Burns Slideshow', description: 'Cinematic photo transitions with zoom' },
                { icon: '💌', title: 'Animated Letters', description: 'Messages that slide and glow beautifully' }
              ].map((feature, index) => (
                <div key={index} className="text-center group animate-fade-up" style={{ animationDelay: `${Math.min(index, 3) * 100}ms` }}>
                  <div className="text-3xl sm:text-4xl md:text-5xl mb-2 sm:mb-4 group-hover:scale-125 transition-transform duration-300 group-hover:animate-float">{feature.icon}</div>
                  <h3 className="text-sm sm:text-base md:text-lg font-display font-semibold text-foreground mb-1 sm:mb-2">{feature.title}</h3>
                  <p className="text-muted-foreground text-xs sm:text-sm hidden sm:block">{feature.description}</p>
                </div>
              ))}

            </div>
          </div>
        </div>
      </section>

      </AdRailsLayout>

      {/* Footer */}
      <footer className="bg-background border-t border-border px-4 py-10">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-3 text-sm text-muted-foreground">
           <Link to="/about" className="font-semibold text-primary hover:underline">About</Link>
           <Link to="/ready-to-share" className="font-semibold text-primary hover:underline">Ready to Share</Link>
           <Link to="/contact" className="font-semibold text-primary hover:underline">Contact</Link>
            <Link to="/terms" className="font-semibold text-primary hover:underline">Terms & Conditions</Link>
            <Link to="/privacy" className="font-semibold text-primary hover:underline">Privacy Policy</Link>
            <Link to="/information" className="font-semibold text-primary hover:underline">Information</Link>
            <Link to="/premium" className="font-semibold text-primary hover:underline">Premium Plan</Link>
          </div>
          <div className="my-6 border-t border-border" />
          <div className="text-center">
            <p className="text-xs sm:text-sm text-muted-foreground">
              <Heart className="inline w-4 h-4 text-primary animate-heart-beat" fill="currentColor" />{" "}
              Built by Samuvel to Express Feelings
            </p>
            <p className="mt-1 text-[10px] sm:text-xs text-muted-foreground/60">
              © {new Date().getFullYear()} Special Wishes. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;