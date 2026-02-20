import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Loader2, CheckCircle2, XCircle, Heart } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";

export default function PremiumSuccess() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<"verifying" | "success" | "error">("verifying");
  const [message, setMessage] = useState("Your premium activation is being processed...");
  const [debugInfo, setDebugInfo] = useState<string>("");

  const orderId = params.get("order_id");

  useEffect(() => {
    const verifyPayment = async () => {
      console.log("🔍 Starting payment verification...");
      console.log("📋 Order ID:", orderId);

      // 1. Get the current session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError) {
        console.error("❌ Session error:", sessionError);
        setStatus("error");
        setMessage("Authentication error. Please log in again.");
        setDebugInfo(`Session Error: ${sessionError.message}`);
        return;
      }

      if (!session?.user) {
        console.error("❌ No user session found");
        setStatus("error");
        setMessage("User session not found. Please log in again.");
        setDebugInfo("No active session");
        return;
      }

      console.log("✅ User authenticated:", session.user.id);

      if (!orderId) {
        console.error("❌ No order ID in URL");
        setStatus("error");
        setMessage("No order ID found. Redirecting to home...");
        setDebugInfo("Missing order_id parameter");
        setTimeout(() => navigate("/"), 3000);
        return;
      }

      try {
        const backendUrl = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";
        const verifyUrl = `${backendUrl}/api/payment/verify`;
        
        console.log("🌐 Backend URL:", backendUrl);
        console.log("📡 Verify URL:", verifyUrl);
        console.log("📤 Sending verification request...");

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

        console.log("📥 Response status:", response.status);

        if (!response.ok) {
          const errorText = await response.text();
          console.error("❌ Response not OK:", response.status, errorText);
          throw new Error(`Server error: ${response.status}`);
        }

        const data = await response.json();
        console.log("📊 Response data:", data);

        if (data.success) {
          console.log("✅ Payment verified successfully!");
          console.log("💰 Tokens added:", data.tokensAdded || data.tokens);
          
          setStatus("success");
          setMessage("Payment Successful! Your tokens have been added.");
          
          // Refresh the page to update token balance
          setTimeout(() => {
            window.location.href = "/";
          }, 3000);
        } else {
          console.error("❌ Verification failed:", data.message);
          setStatus("error");
          setMessage(data.message || "Payment verification failed.");
          setDebugInfo(`Backend message: ${data.message}`);
        }
      } catch (error: any) {
        console.error("💥 Verification error:", error);
        setStatus("error");
        setMessage("Failed to credit tokens. Contact support.");
        setDebugInfo(`Error: ${error.message || "Unknown error"}`);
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
          {[...Array(20)].map((_, i) => (
            <div
              key={i}
              className="absolute bottom-0 animate-heart-rise text-primary/40"
              style={{
                left: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 5}s`,
                // @ts-ignore
                '--heart-x': `${(Math.random() - 0.5) * 200}px`
              } as React.CSSProperties}
            >
              <Heart fill="currentColor" size={Math.random() * 20 + 10} />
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
            
            {/* Debug info for troubleshooting */}
            {debugInfo && (
              <div className="bg-gray-100 p-3 rounded-lg text-left mb-4">
                <p className="text-xs font-mono text-gray-700">{debugInfo}</p>
                <p className="text-xs font-mono text-gray-700 mt-1">Order: {orderId}</p>
              </div>
            )}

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

      {/* Console instruction */}
      <div className="mt-4 text-center">
        <p className="text-xs text-muted-foreground">
          Having issues? copy Order ID check the Console for details
        </p>
      </div>
    </div>
  );
}
