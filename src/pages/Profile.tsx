import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabaseClient";
import { User as SupabaseUser } from "@supabase/supabase-js";
import { ArrowLeft, User, LogOut, Coins, Sparkles, Gift } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdFreeSection } from "@/components/ads/AdFreeSection";
import { AdRailsLayout, MobileAdBanner } from "@/components/ads/AdLayouts";

const Profile = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [tokens, setTokens] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      
      if (!currentUser) {
        navigate("/google-auth");
        return;
      }

      setUser(currentUser);

      // Fetch tokens
      const { data } = await supabase
        .from("profiles")
        .select("tokens")
        .eq("id", currentUser.id)
        .maybeSingle();

      setTokens(data?.tokens || 0);
      setLoading(false);
    };

    fetchProfile();
  }, [navigate]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-cream to-champagne/30 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-cream to-champagne/30">
      {/* Header */}
      <div className="bg-white/80 dark:bg-slate-950/70 backdrop-blur-xl border-b border-rose-100 dark:border-white/10 sticky top-0 z-50">
        <div className="max-w-md mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate("/dashboard")}
              className="hover:bg-rose-100 dark:hover:bg-white/10"
              aria-label="Back to dashboard"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </Button>
            <h1 className="text-xl font-display font-bold text-foreground">
              My Profile
            </h1>
          </div>
        </div>
      </div>

      {/* Content */}
      <AdRailsLayout stickyTopClass="top-20">
      <div className="mx-auto max-w-md px-4 py-8">
        <MobileAdBanner className="mb-4" />
        {/* Profile Card */}
        <div className="bg-white/80 dark:bg-slate-900/70 backdrop-blur-xl rounded-2xl p-6 border border-rose-100 dark:border-white/10 shadow-lg">
          {/* Avatar */}
          <div className="flex flex-col items-center mb-6">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden border-4 border-primary/20 mb-4">
              <img
                src={user?.user_metadata?.avatar_url || "https://ui-avatars.com/api/?name=User&background=random&size=128"}
                alt="Profile"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <h2 className="text-2xl font-display font-bold text-foreground">
              {user?.user_metadata?.name || "User"}
            </h2>
            <p className="text-muted-foreground">
              {user?.email}
            </p>
          </div>

          {/* Divider */}
          <div className="border-t border-rose-100 dark:border-white/10 my-4" />

          {/* Subscription Section */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-muted-foreground flex items-center gap-2">
              <Coins className="w-4 h-4" />
              Subscription
            </h3>
            
            <div className="bg-gradient-to-r from-primary/10 to-coral/10 rounded-xl p-4 border border-primary/20">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Token Balance</p>
                  <p className="text-3xl font-bold text-primary">{tokens}</p>
                </div>
                <Button
                  variant="gradient"
                  size="sm"
                  onClick={() => navigate("/premium")}
                  className="gap-1"
                >
                  <Sparkles className="w-4 h-4" />
                  Buy Tokens
                </Button>
              </div>
            </div>
          </div>

          {/* Divider */}
          <div className="border-t border-rose-100 dark:border-white/10 my-4" />

          {/* Ad-Free access (spend existing tokens) */}
          <AdFreeSection tokens={tokens} onTokensChange={setTokens} />

          {/* Divider */}
          <div className="border-t border-rose-100 dark:border-white/10 my-4" />

          {/* Logout Button */}
          <Button
            variant="outline"
            className="w-full gap-2 text-red-500 hover:text-red-600 hover:bg-red-50"
            onClick={handleLogout}
          >
            <LogOut className="w-4 h-4" />
            Logout
          </Button>
        </div>

        {/* Back to Dashboard */}
        <div className="mt-6 text-center">
          <Button
            variant="ghost"
            onClick={() => navigate("/dashboard")}
            className="gap-2"
          >
            <Gift className="w-4 h-4" />
            Back to Dashboard
          </Button>
        </div>
      </div>
      </AdRailsLayout>
    </div>
  );
};

export default Profile;