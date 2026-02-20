import { useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// UI Components
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

// Supabase
import { supabase } from "@/lib/supabaseClient";

// Pages
import Index from "./pages/Index";
import ViewGreeting from "./pages/ViewGreeting";
import GreetingView from "./pages/GreetingView";
import NotFound from "./pages/NotFound";
import GoogleAuth from "./pages/GoogleAuth";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Terms from "./pages/Terms";
import Privacy from "./pages/Privacy";
import Information from "./pages/Information";
import Premium from "./pages/Premium";
import PremiumSuccess from "./pages/PremiumSuccess";
import { DiagnosticPage } from "./components/DiagnosticPage";

// 🎉 Heart Storm Page
import HeartStormWrapper from "./pages/HeartStormWrapper";

// ❤️ Thank You Page (NEW)
import ThankYouPage from "./pages/ThankYouPage";

const queryClient = new QueryClient();

const App = () => {
  useEffect(() => {
    // Initialize session
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        console.log("Active Session found:", data.session.user.email);
      }
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      console.log("AUTH CHANGE EVENT:", _event, session?.user?.email);
    });

    return () => subscription.unsubscribe();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner position="top-center" />

        <BrowserRouter>
          <Routes>
            {/* Core Routes */}
            <Route path="/" element={<Index />} />
            <Route path="/google-auth" element={<GoogleAuth />} />
            <Route path="/diagnostic" element={<DiagnosticPage />} />

            {/* 🎉 Heart Storm Route */}
            <Route path="/heartstorm" element={<HeartStormWrapper />} />

            {/* ❤️ Thank You Route */}
            <Route path="/thankyou/:shortCode" element={<ThankYouPage />} />

            {/* Greeting Routes */}
            <Route path="/view/:id" element={<ViewGreeting />} />
            <Route path="/g/:shortCode" element={<GreetingView />} />

            {/* Information & Legal */}
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/information" element={<Information />} />

            {/* Payment */}
            <Route path="/premium" element={<Premium />} />
            <Route path="/premium-success" element={<PremiumSuccess />} />

            {/* 404 */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
