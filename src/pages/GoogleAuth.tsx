import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from '@/lib/supabaseClient';
import { takeAfterAuth } from '@/lib/replyApi';
import { applyPageMeta } from '@/lib/pageMeta';
import { toast } from "sonner";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import StarryBackground from '@/components/StarryBackground'; // ✅ Imported the background component

const GoogleAuth = () => {
  const navigate = useNavigate();
  const [isAgreed, setIsAgreed] = useState(false);

  useEffect(() => {
    applyPageMeta({ title: 'Sign in', noIndex: true });
  }, []);

  // ✅ If user is already logged in, leave this page — resuming an interrupted "Send a Greeting Back" if there is one.
  // takeAfterAuth() is shared with PostAuthRedirect, so the reply flow is resumed exactly once, never lost to a race.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        navigate(takeAfterAuth() ?? "/", { replace: true });
      }
    });
  }, [navigate]);

  const handleGoogleSignup = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin, // back to homepage
      },
    });

    if (error) {
      toast.error("Sign up failed", { description: error.message });
      return;
    }

    toast("Redirecting to Google", { description: "Please complete sign in to continue" });
  };

  return (
    // ✅ Added `relative` and `overflow-hidden`, removed `bg-background` to show the stars
    <div className="relative min-h-screen flex items-center justify-center px-4 overflow-hidden">
      
      {/* ✅ Inserted the animated background */}
      <StarryBackground />

      {/* ✅ Added `relative z-10` to keep the card above the background, plus slight transparency */}
      <Card className="relative z-10 w-full max-w-md bg-gradient-to-br from-pink-50/95 to-purple-50/95 dark:from-gray-800/95 dark:to-gray-900/95 backdrop-blur-sm shadow-xl border border-white/10 dark:border-gray-700/50">
        <CardHeader className="flex flex-col items-center text-center space-y-4">
          <img
            src="/heart.ico"
            alt="Special Wishes"
            className="w-20 h-20 object-contain drop-shadow-md"
          />

          <CardTitle className="text-2xl">
            Join Special Wishes
          </CardTitle>

          <CardDescription className="max-w-sm">
            Create meaningful greetings and experiences by signing up securely
            with Google.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          <Button
            onClick={handleGoogleSignup}
            className={`w-full flex items-center justify-center gap-3 text-base transition-all ${!isAgreed ? 'opacity-50 cursor-not-allowed' : 'hover:scale-[1.02]'}`}
            disabled={!isAgreed}
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                fill="currentColor"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="currentColor"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="currentColor"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="currentColor"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Continue with Google
          </Button>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="agreement"
              checked={isAgreed}
              onChange={() => setIsAgreed(!isAgreed)}
              className="mr-2 accent-pink-500 cursor-pointer"
            />
            <label htmlFor="agreement" className="text-sm select-none cursor-pointer">
              I agree to the 
              <a href="/terms" className="font-semibold text-pink-500 hover:text-pink-600 hover:underline ml-1">Terms & Conditions</a> 
              {' '}and 
              <a href="/privacy" className="font-semibold text-pink-500 hover:text-pink-600 hover:underline ml-1">Privacy Policy</a>.
            </label>
          </div>

          <p className="text-xs text-center text-muted-foreground">
            Secure sign up powered by Google & Supabase
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default GoogleAuth;