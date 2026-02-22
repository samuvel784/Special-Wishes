import { useEffect, useState } from "react";
import "./heartLoader.css";

interface HeartLoaderProps {
  isLoading: boolean;
}

export default function HeartLoader({ isLoading }: HeartLoaderProps) {
  const [visible, setVisible] = useState(isLoading);

  useEffect(() => {
    if (!isLoading) {
      const timer = setTimeout(() => setVisible(false), 500);
      return () => clearTimeout(timer);
    } else {
      setVisible(true);
    }
  }, [isLoading]);

  if (!visible) return null;

  return (
    <div className={`heart-loader-overlay ${!isLoading ? "fade-out" : ""}`}>
      <div className="heart-loader-container">
        <div className="main-heart">❤️</div>

        <div className="floating-hearts">
          <span>💖</span>
          <span>💘</span>
          <span>💗</span>
          <span>💕</span>
        </div>

        <p className="loading-text">Loading with love...</p>
      </div>
    </div>
  );
}