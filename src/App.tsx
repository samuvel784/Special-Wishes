import { useEffect, useState, lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, useParams, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "./App.css";

// UI Components
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

// Supabase
import { supabase } from "@/lib/supabaseClient";

// Loader
import HeartLoader from "./components/HeartLoader";

// Pages - Lazy loaded for performance
const Index = lazy(() => import("./pages/Index"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const ViewGreeting = lazy(() => import("./pages/ViewGreeting"));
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
const HeartStormWrapper = lazy(() => import("./pages/HeartStormWrapper"));
const ThankYouPage = lazy(() => import("./pages/ThankYouPage"));
const DiagnosticPage = lazy(() => import("./components/DiagnosticPage").then(m => ({ default: m.DiagnosticPage })));
const CreateGreetingForm = lazy(() => import("./components/CreateGreetingForm"));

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

const App = () => {
  const [loading, setLoading] = useState(true);

  // Initial loader (2 seconds)
  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 2000);
    return () => clearTimeout(timer);
  }, []);

  // Supabase session
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        console.log("Active Session:", data.session.user.email);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      console.log("AUTH EVENT:", _event, session?.user?.email);
    });

    return () => subscription.unsubscribe();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner position="top-center" />

        {/* Heart Loader - shows during initial load */}
        {loading && <HeartLoader isLoading={loading} />}

        {/* BrowserRouter at top level - routes available immediately */}
        <BrowserRouter>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              {/* Core Routes */}
              <Route path="/" element={<Index />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/dashboard/edit/:id" element={<EditGreetingRoute />} />
              <Route path="/google-auth" element={<GoogleAuth />} />
              <Route path="/diagnostic" element={<DiagnosticPage />} />

              {/* Heart Storm */}
              <Route path="/heartstorm" element={<HeartStormWrapper />} />

              {/* Thank You */}
              <Route path="/thankyou/:shortCode" element={<ThankYouPage />} />

              {/* Greeting */}
              <Route path="/view/:id" element={<ViewGreeting />} />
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

              {/* 404 */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
