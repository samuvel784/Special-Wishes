import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import "./heartstorm.css";
import { useNavigate } from "react-router-dom";
import { useParams } from "react-router-dom";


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
  "#ff4d6d",
  "#ff99ac",
  "#ff6b8a",
  "#dc143c",
  "#ffccd5",
  "#ff1744",
  "#e91e63",
  "#b30059",
  "#800020",
  "#a4133c",
  "#c2185b",
  "#ff85a2",
  "#ffb3c6",
  "#ffc2d1",
  "#f8c8dc",
  "#ff0080",
  "#ff1493",
  "#ff0054",
  "#ff3366",
  "#ffffff",
];

const getDeviceConfig = () => {
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  const isLowEnd = navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4;
  
  if (isMobile || isLowEnd) {
    return {
      MAX_HEARTS: 60,
      SPAWN_RATE: 15,
      MIN_HEART_SIZE: 18,
      MAX_HEART_SIZE: 26,
      EXPLOSION_POWER_MIN: 10,
      EXPLOSION_POWER_MAX: 18,
      GRAVITY: 0.4,
      WIND_FORCE: 0.25,
      FADE_OUT_TIME: 4000,
      CLEANUP_DELAY: 5000,
    };
  }
  
  return {
    MAX_HEARTS: 120,
    SPAWN_RATE: 8,
    MIN_HEART_SIZE: 20,
    MAX_HEART_SIZE: 32,
    EXPLOSION_POWER_MIN: 12,
    EXPLOSION_POWER_MAX: 22,
    GRAVITY: 0.5,
    WIND_FORCE: 0.3,
    FADE_OUT_TIME: 5000,
    CLEANUP_DELAY: 6000,
  };
};

export default function HeartStormWrapper() {
  const [hearts, setHearts] = useState<Heart[]>([]);
  const [isHolding, setIsHolding] = useState(false);
  const [isFull, setIsFull] = useState(false);
  const [isExploding, setIsExploding] = useState(false);
  const [showInstructions, setShowInstructions] = useState(true);
  const { shortCode } = useParams();
  const navigate = useNavigate();
  
  const containerRef = useRef<HTMLDivElement>(null);
  const idRef = useRef(0);
  const animationFrameRef = useRef<number | null>(null);
  const explosionStartTimeRef = useRef<number>(0);
  const heartsRef = useRef<Heart[]>([]);
  const configRef = useRef(getDeviceConfig());
  
  const config = useMemo(() => getDeviceConfig(), []);

  // Sync heartsRef with state for animation
  useEffect(() => {
    heartsRef.current = hearts;
  }, [hearts]);

  // Update config on resize
  useEffect(() => {
    const handleResize = () => {
      configRef.current = getDeviceConfig();
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // ==============================
  // SPAWN HEARTS
  // ==============================
  useEffect(() => {
    if (!isHolding || isFull || isExploding) return;

    const interval = setInterval(() => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;

      const cfg = configRef.current;
      
      setHearts((prev) => {
        if (prev.length >= cfg.MAX_HEARTS) {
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
          rotationSpeed: (Math.random() - 0.5) * 8,
          color: HEART_COLORS[Math.floor(Math.random() * HEART_COLORS.length)],
          size: cfg.MIN_HEART_SIZE + Math.random() * (cfg.MAX_HEART_SIZE - cfg.MIN_HEART_SIZE),
          opacity: 1,
          spawning: true,
        };

        return [...prev, newHeart];
      });
    }, config.SPAWN_RATE);

    return () => clearInterval(interval);
  }, [isHolding, isFull, isExploding, config.SPAWN_RATE]);

  // Remove spawn animation flag
  useEffect(() => {
    const timeout = setTimeout(() => {
      setHearts((prev) =>
        prev.map((h) => ({ ...h, spawning: false }))
      );
    }, 250);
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
      const cfg = configRef.current;

      setHearts((prev) =>
        prev
          .map((h) => {
            if (h.vx === 0 && h.vy === 0) {
              const angle = (-30 - Math.random() * 120) * (Math.PI / 180);
              const power = cfg.EXPLOSION_POWER_MIN + Math.random() * (cfg.EXPLOSION_POWER_MAX - cfg.EXPLOSION_POWER_MIN);

              return {
                ...h,
                vx: Math.cos(angle) * power,
                vy: Math.sin(angle) * power,
              };
            }

            const newVx = h.vx - cfg.WIND_FORCE;
            const newVy = h.vy + cfg.GRAVITY;
            const fadeProgress = Math.min(elapsed / cfg.FADE_OUT_TIME, 1);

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
          .filter((h) => h.opacity > 0.01)
      );

      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animationFrameRef.current = requestAnimationFrame(animate);

    const cleanup = setTimeout(() => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      navigate(`/thankyou/${shortCode}`);
    }, config.CLEANUP_DELAY);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      clearTimeout(cleanup);
    };
  }, [isExploding, navigate, config.CLEANUP_DELAY, shortCode]);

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

  // Prevent default touch behaviors
  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
  }, []);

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
      onTouchMove={handleTouchMove}
    >
      {showInstructions && !isExploding && (
        <div className="heart-instruction">
          <div className="heart-title">
            TOUCH AND HOLD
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
            left: `${heart.x}px`,
            top: `${heart.y}px`,
            width: `${heart.size}px`,
            height: `${heart.size}px`,
            opacity: heart.opacity,
          }}
        >
          <div
            className="heart-inner"
            style={{
              transform: `rotate(${heart.rotation}deg)`,
            }}
          >
            <div
              className="heart-shape"
              style={{
                backgroundColor: heart.color,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
