import React, { useState, useEffect, useRef, useCallback } from "react";
import "./heartstorm.css";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";


type Heart = {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  rotationSpeed: number;
  color: string;
  size: number;
  opacity: number;
  spawning: boolean;
};

const HEART_COLORS = [
  // Classic romantic reds & pinks
  "#ff4d6d",
  "#ff99ac",
  "#ff6b8a",
  "#dc143c",
  "#ffccd5",
  "#ff1744",
  "#e91e63",

  // Luxury tones
  "#b30059",   // deep rose
  "#800020",   // burgundy
  "#a4133c",   // wine red
  "#c2185b",   // rich magenta

  // Soft dreamy tones
  "#ff85a2",
  "#ffb3c6",
  "#ffc2d1",
  "#f8c8dc",

  // Vibrant attraction colors
  "#ff0080",   // neon pink
  "#ff1493",   // deep pink
  "#ff0054",   // electric rose
  "#ff3366",

  // White glow
  "#ffffff",
];

const CONFIG = {
  MAX_HEARTS: 100,
  SPAWN_RATE: 20,
  MIN_HEART_SIZE: 20,
  MAX_HEART_SIZE: 28,
  EXPLOSION_POWER_MIN: 12,
  EXPLOSION_POWER_MAX: 20,
  GRAVITY: 0.5,
  WIND_FORCE: 0.3,
  FADE_OUT_TIME: 50000,     // increase if you want longer fade
  CLEANUP_DELAY: 6000,     // increase for longer explosion
};

export default function HeartStormWrapper() {
  const [hearts, setHearts] = useState<Heart[]>([]);
  const [isHolding, setIsHolding] = useState(false);
  const [isFull, setIsFull] = useState(false);
  const [isExploding, setIsExploding] = useState(false);
  const [showInstructions, setShowInstructions] = useState(true);
  const { shortCode: routeCode } = useParams();
  // The final card links to /heartstorm?code=<shortcode> (the /heartstorm route has no path param),
  // so the code arrives in the query string. Reading only useParams() sent everyone to /thankyou/undefined.
  const [searchParams] = useSearchParams();
  const shortCode = searchParams.get('code') || routeCode;


  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const idRef = useRef(0);
  const animationFrameRef = useRef<number | null>(null);
  const explosionStartTimeRef = useRef<number>(0);

  // ==============================
  // SPAWN HEARTS
  // ==============================
  useEffect(() => {
    if (!isHolding || isFull || isExploding) return;

    const interval = setInterval(() => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;

      setHearts((prev) => {
        if (prev.length >= CONFIG.MAX_HEARTS) {
          setIsFull(true);
          return prev;
        }

        const newHeart: Heart = {
          id: idRef.current++,
          x: Math.random() * rect.width,
          y: Math.random() * rect.height,
          vx: 0,
          vy: 0,
          rotation: Math.random() * 360,
          rotationSpeed: (Math.random() - 0.5) * 10,
          color:
            HEART_COLORS[Math.floor(Math.random() * HEART_COLORS.length)],
          size:
            CONFIG.MIN_HEART_SIZE +
            Math.random() *
              (CONFIG.MAX_HEART_SIZE - CONFIG.MIN_HEART_SIZE),
          opacity: 1,
          spawning: true,
        };

        return [...prev, newHeart];
      });
    }, CONFIG.SPAWN_RATE);

    return () => clearInterval(interval);
  }, [isHolding, isFull, isExploding]);

  // Remove spawn animation flag
  useEffect(() => {
    const timeout = setTimeout(() => {
      setHearts((prev) =>
        prev.map((h) => ({ ...h, spawning: false }))
      );
    }, 300);

    return () => clearTimeout(timeout);
  }, [hearts.length]);

  // ==============================
  // EXPLOSION PHYSICS
  // ==============================
  useEffect(() => {
    if (!isExploding) return;

    explosionStartTimeRef.current = Date.now();

    const animate = () => {
      const elapsed = Date.now() - explosionStartTimeRef.current;

      setHearts((prev) =>
        prev
          .map((h) => {
            // First frame explosion velocity
            if (h.vx === 0 && h.vy === 0) {
              const angle =
                (-30 - Math.random() * 120) * (Math.PI / 180);
              const power =
                CONFIG.EXPLOSION_POWER_MIN +
                Math.random() *
                  (CONFIG.EXPLOSION_POWER_MAX -
                    CONFIG.EXPLOSION_POWER_MIN);

              return {
                ...h,
                vx: Math.cos(angle) * power,
                vy: Math.sin(angle) * power,
              };
            }

            const newVx = h.vx - CONFIG.WIND_FORCE;
            const newVy = h.vy + CONFIG.GRAVITY;

            const fadeProgress = Math.min(
              elapsed / CONFIG.FADE_OUT_TIME,
              1
            );

            return {
              ...h,
              x: h.x + h.vx,
              y: h.y + h.vy,
              vx: newVx,
              vy: newVy,
              rotation: h.rotation + h.rotationSpeed,
              opacity: 1 - fadeProgress,
            };
          })
          .filter((h) => h.opacity > 0)
      );

      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animationFrameRef.current = requestAnimationFrame(animate);

    // 🔴 AFTER EXPLOSION → GO TO THANK YOU PAGE
    const cleanup = setTimeout(() => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      navigate(shortCode ? `/thankyou/${shortCode}` : '/');
    }, CONFIG.CLEANUP_DELAY);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      clearTimeout(cleanup);
    };
  }, [isExploding, navigate, shortCode]);

  // ==============================
  // HANDLERS
  // ==============================
  const handlePress = useCallback(() => {
    if (isExploding) return;
    setIsHolding(true);
    setShowInstructions(false);
  }, [isExploding]);

  const handleRelease = useCallback(() => {
    setIsHolding(false);
    if (isFull && !isExploding) {
      setIsExploding(true);
      setIsFull(false);
    }
  }, [isFull, isExploding]);

  return (
    <div
      ref={containerRef}
      className="heart-storm-container"
      onMouseDown={handlePress}
      onMouseUp={handleRelease}
      onMouseLeave={handleRelease}
      onTouchStart={handlePress}
      onTouchEnd={handleRelease}
      onTouchCancel={handleRelease}
    >
      {showInstructions && !isExploding && (
        <div className="heart-instruction">
          <div className="heart-title">
            TOUCH AND HOLD
          </div>
          <div className="heart-sub">
          </div>
        </div>
      )}

      {isFull && !isExploding && (
        <div className="heart-full">
          RELEASE...
        </div>
      )}

      {hearts.map((heart) => (
        <div
          key={heart.id}
          className={`heart ${heart.spawning ? "spawning" : ""}`}
          style={{
            left: heart.x,
            top: heart.y,
            width: heart.size,
            height: heart.size,
            backgroundColor: heart.color,
            transform: `rotate(${heart.rotation}deg)`,
            opacity: heart.opacity,
          }}
        />
      ))}
    </div>
  );
}
