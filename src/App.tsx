import { useEffect, useState, lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, useParams, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import "./App.css";

// UI Components
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import ErrorBoundary from "@/components/ErrorBoundary";

// Supabase
import { supabase } from "@/lib/supabaseClient";

// Loader
import HeartLoader from "./components/HeartLoader";
import { AdFreeProvider } from "./components/ads/AdFreeProvider";
import { PostAuthRedirect } from "./components/PostAuthRedirect";
import { ScrollToTop } from "./components/ScrollToTop";
import { ThemeColorSync } from "./components/ThemeToggle";

// Pages - Lazy loaded for performance
const Index = lazy(() => import("./pages/Index"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const GreetingView = lazy(() => import("./pages/GreetingView"));
const NotFound = lazy(() => import("./pages/NotFound"));
const GoogleAuth = lazy(() => import("./pages/GoogleAuth"));
const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));
const Terms = lazy(() => import("./pages/Terms"));
const Privacy = lazy(() => import("./pages/Privacy"));
const Information = lazy(() => import("./pages/Information"));
const Premium = lazy(() => import("./pages/Premium"));
const PremiumSuccess = lazy(() => import("./pages/PremiumSuccess"));
const MoreOccasions = lazy(() => import("./pages/MoreOccasions"));
const Profile = lazy(() => import("./pages/Profile"));
const LegacyViewRedirect = () => {
  const { id } = useParams<{ id: string }>();
  return <Navigate to={`/g/${id ?? ""}`} replace />;
};
const ReplyLanding = lazy(() => import("./pages/ReplyLanding"));
const Animations = lazy(() => import("./pages/Animations"));
const HeartStormWrapper = lazy(() => import("./pages/HeartStormWrapper"));
const ThankYouPage = lazy(() => import("./pages/ThankYouPage"));
const CreateGreetingForm = lazy(() => import("./components/CreateGreetingForm"));
const Create = lazy(() => import("./pages/Create"));
const ReadyToShare = lazy(() => import("./pages/library/ReadyToShare"));
const StaticGreetingView = lazy(() => import("./pages/library/StaticGreetingView"));

const queryClient = new QueryClient();

const EditGreetingRoute = () => {
  const { id } = useParams<{ id: string }>();
  if (!id) return <Navigate to="/dashboard" />;
  return <CreateGreetingForm onBack={() => window.history.back()} greetingId={id} />;
};

const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-cream to-champagne/30">
    <HeartLoader isLoading={true} />
  </div>
);

const INTRO_SEEN_KEY = "sw-intro-seen";
const shouldShowIntro = (): boolean => {
  try {
    if (sessionStorage.getItem(INTRO_SEEN_KEY)) return false;
  } catch { /* storage unavailable: fall through and show it once */ }
  if (window.location.pathname.startsWith("/g/") || window.location.pathname.startsWith("/view/")) return false;
  // Public content pages are usually opened from a shared link: go straight to the content.
  if (window.location.pathname.startsWith("/ready-to-share") || window.location.pathname.startsWith("/reply/")) return false;
  if (typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  return true;
};

const App = () => {
  // Branded intro: once per browser session. Skipped for recipients opening a shared greeting (/g/...,
  // they should reach the envelope immediately) and for visitors who prefer reduced motion.
  const [loading, setLoading] = useState(shouldShowIntro);

  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => {
      try { sessionStorage.setItem(INTRO_SEEN_KEY, "1"); } catch { /* storage unavailable */ }
      setLoading(false);
    }, 2000);
    return () => clearTimeout(timer);
  }, [loading]);

  // Supabase session
  useEffect(() => {
    // Keep auth state warm; never log tokens or email addresses.
    supabase.auth.getSession().catch(() => {});

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {});

    return () => subscription.unsubscribe();
  }, []);

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      storageKey="sw-theme"
    >
      <ThemeColorSync />
      <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Sonner position="top-center" />

        {/* Heart Loader - shows during initial load */}
        {loading && <HeartLoader isLoading={loading} />}

        {/* BrowserRouter at top level - routes available immediately */}
        <BrowserRouter>
          <ScrollToTop />
          <AdFreeProvider>
          <PostAuthRedirect />
          <ErrorBoundary>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              {/* Core Routes */}
              <Route path="/" element={<Index />} />
              <Route path="/create" element={<Create />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/dashboard/edit/:id" element={<EditGreetingRoute />} />
              <Route path="/google-auth" element={<GoogleAuth />} />

              {/* Heart Storm */}
              <Route path="/heartstorm" element={<HeartStormWrapper />} />

              {/* Thank You */}
              <Route path="/thankyou/:shortCode" element={<ThankYouPage />} />

              {/* Greeting */}
              {/* Legacy device-only route: the id is the share code, so old links resolve to the real page. */}
              <Route path="/view/:id" element={<LegacyViewRedirect />} />
              <Route path="/g/:shortCode" element={<GreetingView />} />

              {/* Info */}
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/information" element={<Information />} />

              {/* Payment */}
              <Route path="/premium" element={<Premium />} />
              <Route path="/premium-success" element={<PremiumSuccess />} />
              <Route path="/more" element={<MoreOccasions />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/animations" element={<Animations />} />
              <Route path="/reply/:code" element={<ReplyLanding />} />

              {/* Read-only Ready-to-Share library (public, no sign-in) */}
              <Route path="/ready-to-share" element={<ReadyToShare />} />
              <Route path="/ready-to-share/category/:categoryId" element={<ReadyToShare />} />
              <Route path="/ready-to-share/:slug" element={<StaticGreetingView />} />

              {/* 404 */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
          </ErrorBoundary>
          </AdFreeProvider>
        </BrowserRouter>
      </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
};

export default App;
