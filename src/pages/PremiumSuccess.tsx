import React, { useEffect, useState, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Loader2, CheckCircle2, XCircle, Heart } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";

export default function PremiumSuccess() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<"verifying" | "success" | "error">("verifying");
  const [message, setMessage] = useState("Your premium activation is being processed...");

  const orderId = params.get("order_id");

  const floatingHearts = useMemo(() => (
    Array.from({ length: 20 }).map((_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * 5,
      drift: (Math.random() - 0.5) * 200,
      size: Math.random() * 20 + 10
    }))
  ), []);

  useEffect(() => {
    const verifyPayment = async () => {
      // 1. Get the current session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError) {
        setStatus("error");
        setMessage("Authentication error. Please log in again.");
        return;
      }

      if (!session?.user) {
        setStatus("error");
        setMessage("User session not found. Please log in again.");
        return;
      }

      if (!orderId) {
        setStatus("error");
        setMessage("No order ID found. Redirecting to home...");
        setTimeout(() => navigate("/"), 3000);
        return;
      }

      try {
        const backendUrl = import.meta.env.VITE_API_BASE;
        const verifyUrl = `${backendUrl}/api/payment/verify`;

        // 2. Send verification request
        const response = await fetch(verifyUrl, {
          method: "POST",
          headers: { 
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ 
            orderId: orderId,
            userId: session.user.id 
          }),
        });

        if (!response.ok) {
          throw new Error(`Server error: ${response.status}`);
        }

        const data = await response.json();

        if (data.success) {
          setStatus("success");
          setMessage("Payment Successful! Your tokens have been added.");
          
          setTimeout(() => {
            window.location.href = "/";
          }, 3000);
        } else {
          setStatus("error");
          setMessage(data.message || "Payment verification failed.");
        }
      } catch (error) {
        setStatus("error");
        setMessage("Failed to credit tokens. Contact support.");
      }
    };

    // Add a small delay to ensure Cashfree has time to process
    setTimeout(() => {
      verifyPayment();
    }, 2000);
  }, [orderId, navigate]);

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center bg-background px-4 overflow-hidden">
      
      {/* FLOATING HEARTS */}
      {status === "success" && (
        <div className="fixed inset-0 pointer-events-none z-0">
          {floatingHearts.map((heart) => (
            <div
              key={heart.id}
              className="absolute bottom-0 animate-heart-rise text-primary/40"
              style={{
                left: `${heart.left}%`,
                animationDelay: `${heart.delay}s`,
                '--heart-x': `${heart.drift}px`
              } as React.CSSProperties}
            >
              <Heart fill="currentColor" size={heart.size} />
            </div>
          ))}
        </div>
      )}

      <div className="glass-card p-10 rounded-3xl shadow-2xl max-w-md w-full text-center border border-white/20 backdrop-blur-xl z-10 animate-fade-up">
        {status === "verifying" && (
          <>
            <Loader2 className="w-16 h-16 text-primary animate-spin mx-auto mb-6" />
            <h1 className="text-2xl font-bold mb-2">Verifying Payment</h1>
            <p className="text-muted-foreground">{message}</p>
            <p className="text-xs text-muted-foreground mt-4">Order: {orderId}</p>
          </>
        )}

        {status === "success" && (
          <>
            <div className="bg-primary/10 p-4 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-12 h-12 text-primary" />
            </div>
            <h1 className="text-3xl font-bold mb-2 text-primary">Success! 🎉</h1>
            <p className="text-muted-foreground font-medium">{message}</p>
            <p className="text-sm text-primary mt-4 animate-pulse">Redirecting to Home...</p>
          </>
        )}

        {status === "error" && (
          <>
            <div className="bg-red-100 p-4 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-6">
              <XCircle className="w-12 h-12 text-red-600" />
            </div>
            <h1 className="text-2xl font-bold mb-2 text-red-600">Payment Failed</h1>
            <p className="text-muted-foreground mb-4">{message}</p>
            
            <div className="space-y-2">
              <button 
                onClick={() => navigate("/premium")} 
                className="btn-gradient px-8 py-3 rounded-full text-white font-bold w-full"
              >
                Go back to Premium Page
              </button>
              <button 
                onClick={() => window.location.reload()} 
                className="px-8 py-3 rounded-full text-primary border border-primary font-bold w-full hover:bg-primary/10"
              >
                Retry Verification
              </button>
            </div>
            
            <p className="text-xs text-muted-foreground mt-4">
              If payment was deducted, contact support with order ID
            </p>
          </>
        )}
      </div>
    </div>
  );
}
