import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabaseClient";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import OccasionCard from "@/components/OccasionCard";
import { AdRailsLayout, MobileAdBanner } from "@/components/ads/AdLayouts";
import { mainOccasions, moreOccasions, Occasion } from "@/types/greeting";
import type { User } from "@supabase/supabase-js";
import { applyPageMeta } from "@/lib/pageMeta";

const MoreOccasions = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [showAuthPopup, setShowAuthPopup] = useState(false);

  // Combine all occasions (excluding main page ones)
  const allOccasions = [...mainOccasions, ...moreOccasions];

  useEffect(() => {
    applyPageMeta({
      title: "All Occasions",
      description: "Browse every occasion Special Wishes supports, from birthdays to festivals and everyday kindness.",
      url: `${window.location.origin}/more`,
    });
  }, []);

  // Check auth on mount
  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      setUser(data?.user ?? null);
      setAuthChecked(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleOccasionClick = async (occasion: Occasion) => {
    // `user` is null both while the session loads and when nobody is signed in. Waiting for the
    // first check avoids showing "Login Required" to a signed-in visitor who clicked quickly.
    let current = user;
    if (!authChecked) {
      const { data } = await supabase.auth.getUser();
      current = data?.user ?? null;
      setUser(current);
      setAuthChecked(true);
    }
    if (!current) {
      setShowAuthPopup(true);
      return;
    }
    navigate(`/?occasion=${occasion.id}`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-cream to-champagne/30">
      {/* Header */}
      <div className="bg-white/80 dark:bg-slate-950/70 backdrop-blur-xl border-b border-rose-100 dark:border-white/10 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate("/")}
                className="hover:bg-rose-100 dark:hover:bg-white/10"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div>
                <h1 className="text-xl sm:text-2xl font-display font-bold text-foreground">
                  All Occasions
                </h1>
                <p className="text-sm text-muted-foreground">
                  Choose from {allOccasions.length} occasions
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <AdRailsLayout stickyTopClass="top-20">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <MobileAdBanner className="mb-4" />
        {/* All Occasions Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {allOccasions.map((occasion, index) => (
            <OccasionCard
              key={occasion.id}
              occasion={occasion}
              index={index}
              onClick={() => handleOccasionClick(occasion)}
            />
          ))}
        </div>

        {/* Back to Home */}
        <div className="mt-12 text-center">
          <Button
            variant="outline"
            size="lg"
            onClick={() => navigate("/")}
            className="gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Main Occasions
          </Button>
        </div>
      </div>
      </AdRailsLayout>

      {/* Auth Popup */}
      {showAuthPopup && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card text-card-foreground rounded-2xl p-6 max-w-sm w-full shadow-xl border border-border">
            <h3 className="text-xl font-display font-bold text-foreground mb-2">
              Login Required
            </h3>
            <p className="text-muted-foreground mb-4">
              Please login to create a greeting card for this occasion.
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setShowAuthPopup(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                variant="gradient"
                onClick={() => {
                  setShowAuthPopup(false);
                  navigate("/google-auth");
                }}
                className="flex-1"
              >
                Login
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MoreOccasions;