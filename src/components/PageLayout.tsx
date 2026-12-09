import { ReactNode } from "react";
import { Heart, ChevronLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AdRailsLayout, MobileAdBanner } from "@/components/ads/AdLayouts";

type PageLayoutProps = {
  children: ReactNode;
  /** Public informational pages opt in. Premium and any payment screen must leave this off. */
  withAds?: boolean;
};

const PageLayout = ({ children, withAds = false }: PageLayoutProps) => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-cream to-champagne/30 overflow-x-clip">
      {/* Decorative background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-20 left-10 text-6xl opacity-10 animate-float">💌</div>
        <div className="absolute top-40 right-20 text-5xl opacity-10 animate-float-delayed">✨</div>
        <div className="absolute bottom-40 left-20 text-5xl opacity-10 animate-float">💖</div>
        <div className="absolute bottom-20 right-10 text-6xl opacity-10 animate-float-delayed">🎁</div>

        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-gradient-to-bl from-primary/20 to-transparent rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-gradient-to-tr from-gold/20 to-transparent rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-r from-coral/10 to-rose-gold/10 rounded-full blur-3xl" />
      </div>

      {/* Back to Home + theme picker */}
      <div className="relative z-20 flex items-center justify-between gap-3 pt-4 px-4 sm:px-6">
        <Link 
          to="/" 
          className="inline-flex items-center gap-2 text-primary hover:text-primary/80 transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
          <span className="font-medium">Back to Home</span>
        </Link>
        <ThemeToggle />
      </div>

      {/* Page Content */}
      <main className="relative z-10">
        {withAds ? (
          <AdRailsLayout>
            <MobileAdBanner />
            {children}
          </AdRailsLayout>
        ) : children}
      </main>

      {/* Website Footer */}
      <footer className="relative z-10 bg-background/80 backdrop-blur border-t border-border px-4 py-10">
        <div className="max-w-5xl mx-auto">

          {/* Footer Links */}
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-3 text-sm text-muted-foreground">
              
            <Link to="/" className="font-semibold text-primary hover:underline">
              Home
            </Link>
            <Link to="/about" className="font-semibold text-primary hover:underline">
              About Us
            </Link>
            <Link to="/ready-to-share" className="font-semibold text-primary hover:underline">
              Ready to Share
            </Link>
            <Link to="/contact" className="font-semibold text-primary hover:underline">
              Contact Us
            </Link>
            <Link to="/terms" className="font-semibold text-primary hover:underline">
              Terms & Conditions
            </Link>
            <Link to="/privacy" className="font-semibold text-primary hover:underline">
              Privacy Policy
            </Link>
            <Link to="/information" className="font-semibold text-primary hover:underline">
              Information
            </Link>            
            <Link to="/premium" className="font-semibold text-primary hover:underline">
              Premium Plan
            </Link>
          </div>

          <div className="my-6 border-t border-border" />

          {/* Copyright */}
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

export default PageLayout;
