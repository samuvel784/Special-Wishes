// src/components/MusicGate.tsx
// ✅ ADVANCED UI (MusicSelector style)
// ✅ Background music works properly
// ✅ Safe fade-in
// ✅ Safe redirect
// ✅ No memory leaks
// ✅ Supabase-safe
// ✅ Uses StarryBackground

import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { Music, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";
import StarryBackground from "./StarryBackground";
import { getBackgroundAudio, markStarted } from "@/lib/backgroundAudio";

interface MusicGateProps {
  musicUrl?: string;
  onMusicEnabled: () => void;
  recipientName: string;
  senderName: string;
}

export default function MusicGate({
  musicUrl,
  onMusicEnabled,
  recipientName,
  senderName,
}: MusicGateProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [fadeOut, setFadeOut] = useState(false);
  const [tick, setTick] = useState(0);

  const volumeIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const redirectRef = useRef<NodeJS.Timeout | null>(null);
  const triggeredRef = useRef(false);

  /* ---------------- Pulse Animation ---------------- */
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 50);
    return () => clearInterval(id);
  }, []);

  const pulse = Math.sin((tick * Math.PI) / 20);

  /* ---------------- Cleanup ---------------- */
  useEffect(() => {
    return () => {
      if (volumeIntervalRef.current) clearInterval(volumeIntervalRef.current);
      if (redirectRef.current) clearTimeout(redirectRef.current);
    };
  }, []);

  /* ---------------- Safe Redirect ---------------- */
  const safeRedirect = useCallback(
    (delay: number) => {
      if (triggeredRef.current) return;
      triggeredRef.current = true;

      setFadeOut(true);

      redirectRef.current = setTimeout(() => {
        onMusicEnabled();
      }, delay);
    },
    [onMusicEnabled]
  );

  /* ---------------- Enable Music ---------------- */
  const handleEnableMusic = useCallback(async () => {
    if (isLoading) return;
    setIsLoading(true);

    if (musicUrl) {
      try {
        // The track is owned by a module-level singleton so it keeps playing after this gate
        // unmounts, and the floating MusicPlayer can mute/stop the very same element.
        const audio = getBackgroundAudio(musicUrl);
        audio.volume = 0;

        await audio.play();
        markStarted(true);

        let vol = 0;
        volumeIntervalRef.current = setInterval(() => {
          vol = Math.min(vol + 0.05, 0.6);
          audio.volume = vol;

          if (vol >= 0.6 && volumeIntervalRef.current) {
            clearInterval(volumeIntervalRef.current);
          }
        }, 50);
      } catch {
        // Autoplay blocked - user will need to interact
        markStarted(false);
      }
    }

    safeRedirect(900);
  }, [musicUrl, safeRedirect, isLoading]);

  /* ---------------- Skip ---------------- */
  const handleSkip = useCallback(() => {
    safeRedirect(700);
  }, [safeRedirect]);

  /* ---------------- Wave Bars ---------------- */
  const waveBars = useMemo(() => {
    return Array.from({ length: 20 }).map((_, i) => ({
      id: i,
      delay: i * 0.08,
    }));
  }, []);

  return (
    <div
      className={cn(
        "fixed inset-0 z-50 transition-opacity duration-700",
        fadeOut && "opacity-0 pointer-events-none"
      )}
      style={{
        background: "#06040f",
        fontFamily: "'DM Sans', sans-serif",
      }}
    >
      <StarryBackground starCount={100} centreBlob pinkBlob purpleBlob bgColor="#06040f" />

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=DM+Sans:wght@400;500;600;700&display=swap');

        @keyframes fade-up {
          from { opacity: 0; transform: translateY(24px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes wave {
          0%,100% { transform: scaleY(0.4); }
          50% { transform: scaleY(1); }
        }

        @keyframes shimmer {
          from { transform: translateX(-100%); }
          to { transform: translateX(200%); }
        }

        @keyframes pulse-ring {
          0% { transform: scale(1); opacity: 0.6; }
          100% { transform: scale(1.5); opacity: 0; }
        }
      `}</style>

      <div
        style={{
          position: "relative",
          zIndex: 10,
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          padding: "40px 20px",
          textAlign: "center",
          animation: "fade-up 0.8s ease forwards",
        }}
      >
        {/* Icon */}
        <div style={{ position: "relative", marginBottom: 30 }}>
          <div
            style={{
              position: "absolute",
              inset: "-14px",
              borderRadius: "50%",
              border: "2px solid rgba(244,63,94,0.3)",
              animation: "pulse-ring 2s ease-out infinite",
            }}
          />
          <div
            style={{
              width: 90,
              height: 90,
              borderRadius: "50%",
              background:
                "linear-gradient(135deg, rgba(244,63,94,0.25), rgba(192,132,252,0.2))",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 10px 40px rgba(244,63,94,0.3)",
              transform: `scale(${1 + pulse * 0.05})`,
              transition: "transform 0.3s ease",
            }}
          >
            <Music size={38} color="#f43f5e" />
          </div>
        </div>

        {/* Title */}
        <h1
          style={{
            fontFamily: "'DM Serif Display', serif",
            fontSize: "clamp(2rem, 5vw, 3rem)",
            color: "#fff",
            marginBottom: 10,
          }}
        >
          A Special Message for{" "}
          <span
            style={{
              fontStyle: "italic",
              background:
                "linear-gradient(135deg, #fb7185, #c084fc, #818cf8)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            {recipientName}🥂
          </span>
        </h1>

        <p style={{ color: "rgba(255,255,255,0.45)", marginBottom: 40 }}>
          from {senderName}
        </p>

        {/* Waveform */}
        {musicUrl && (
          <div style={{ display: "flex", gap: 3, marginBottom: 30 }}>
            {waveBars.map((bar) => (
              <div
                key={bar.id}
                style={{
                  width: 4,
                  height: 20,
                  background: "#f43f5e",
                  borderRadius: 99,
                  animation: `wave 0.8s ease-in-out ${bar.delay}s infinite`,
                }}
              />
            ))}
          </div>
        )}

       {/* Buttons */}
{musicUrl ? (
  <>
    {/* Play with Music Button */}
    <button
      onClick={handleEnableMusic}
      disabled={isLoading}
      style={{
        padding: "14px 36px",
        borderRadius: 16,
        background: "linear-gradient(135deg, #e11d48, #f43f5e)",
        border: "none",
        color: "#fff",
        fontWeight: 700,
        fontSize: 16,
        cursor: "pointer",
        position: "relative",
        overflow: "hidden",
        boxShadow: "0 8px 28px rgba(244,63,94,0.4)",
        marginBottom: 16,
        transition: "all 0.3s ease",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-4px) scale(1.05)";
        e.currentTarget.style.boxShadow =
          "0 14px 38px rgba(244,63,94,0.6)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translateY(0) scale(1)";
        e.currentTarget.style.boxShadow =
          "0 8px 28px rgba(244,63,94,0.4)";
      }}
    >
      <span style={{ position: "relative", zIndex: 2 }}>
        {isLoading ? "Starting Music..." : "Play with Music"}
      </span>

      {/* Shine animation */}
      <span
        style={{
          position: "absolute",
          top: 0,
          left: "-100%",
          width: "50%",
          height: "100%",
          background:
            "linear-gradient(120deg, transparent, rgba(255,255,255,0.4), transparent)",
          transform: "skewX(-20deg)",
          animation: "shimmer 2.5s infinite",
        }}
      />
    </button>

    {/* Continue Without Music Button */}
    <button
      onClick={handleSkip}
      disabled={isLoading}
      style={{
        padding: "12px 30px",
        borderRadius: 16,
        background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
        border: "none",
        color: "#ffffff",
        fontWeight: 600,
        fontSize: 14,
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        position: "relative",
        overflow: "hidden",
        boxShadow: "0 6px 22px rgba(139,92,246,0.35)",
        transition: "all 0.3s ease",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-3px) scale(1.04)";
        e.currentTarget.style.boxShadow =
          "0 12px 30px rgba(139,92,246,0.55)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translateY(0) scale(1)";
        e.currentTarget.style.boxShadow =
          "0 6px 22px rgba(139,92,246,0.35)";
      }}
    >
      <VolumeX size={16} />
      Skip Music

      {/* Shine animation */}
      <span
        style={{
          position: "absolute",
          top: 0,
          left: "-100%",
          width: "50%",
          height: "100%",
          background:
            "linear-gradient(120deg, transparent, rgba(255,255,255,0.4), transparent)",
          transform: "skewX(-20deg)",
          animation: "shimmer 2.5s infinite",
        }}
      />
    </button>
  </>
) : (
  <button
    onClick={handleSkip}
    style={{
      padding: "14px 36px",
      borderRadius: 16,
      background: "linear-gradient(135deg, #e11d48, #f43f5e)",
      border: "none",
      color: "#fff",
      fontWeight: 700,
      fontSize: 16,
      cursor: "pointer",
      boxShadow: "0 8px 28px rgba(244,63,94,0.4)",
      transition: "all 0.3s ease",
    }}
    onMouseEnter={(e) => {
      e.currentTarget.style.transform = "translateY(-4px) scale(1.05)";
      e.currentTarget.style.boxShadow =
        "0 14px 38px rgba(244,63,94,0.6)";
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.transform = "translateY(0) scale(1)";
      e.currentTarget.style.boxShadow =
        "0 8px 28px rgba(244,63,94,0.4)";
    }}
  >
    View Greeting
  </button>
)}

        
      </div>
    </div>
  );
}
