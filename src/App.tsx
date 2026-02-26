// src/App.jsx
import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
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
import HeartStormWrapper from "./pages/HeartStormWrapper";
import ThankYouPage from "./pages/ThankYouPage";

// Example CreateOrderButton component
import CreateOrderButton from "./components/CreateOrderButton";

const queryClient = new QueryClient();

const BACKEND_URL = "https://specialwishes-backend.vercel.app"; // Replace with your deployed backend URL

// Reusable function to create order
export const createOrder = async (amount) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/payment/create-order`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount }),
    });

    if (!response.ok) {
      throw new Error(`Error: ${response.status}`);
    }

    const data = await response.json();
    console.log("Order created:", data);
    return data;
  } catch (error) {
    console.error("Create Order Failed:", error);
    return null;
  }
};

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

        {/* ❤️ Heart Loader */}
        <HeartLoader isLoading={loading} />

        {!loading && (
          <BrowserRouter>
            {/* Example: Place CreateOrderButton anywhere */}
            <div style={{ position: "fixed", bottom: 20, right: 20, zIndex: 1000 }}>
              <CreateOrderButton createOrder={createOrder} />
            </div>

            <Routes>
              {/* Core Routes */}
              <Route path="/" element={<Index />} />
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

              {/* 404 */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        )}
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;