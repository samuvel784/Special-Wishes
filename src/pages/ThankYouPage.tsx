import { useMemo } from "react";
import { Link } from "react-router-dom";
import "./thankyou.css";

export default function ThankYouPage() {

  // Generate hearts only once
  const hearts = useMemo(() => {
    return Array.from({ length: 40 }).map((_, i) => ({
      id: i,
      left: Math.random() * 100,
      size: 18 + Math.random() * 25,
      duration: 4 + Math.random() * 4,
      delay: Math.random() * 5,
      drift: -50 + Math.random() * 100
    }));
  }, []);

  return (
    <div className="thankyou-container">

      <div className="floating-hearts">
        {hearts.map((heart) => (
          <span
            key={heart.id}
            style={{
              left: `${heart.left}%`,
              fontSize: `${heart.size}px`,
              animationDuration: `${heart.duration}s`,
              animationDelay: `${heart.delay}s`,
              transform: `translateX(${heart.drift}px)`
            }}
          >
            💗❤️
          </span>
        ))}
      </div>

      <div className="thankyou-card">
        <h1 className="thankyou-title">𝓓𝓮𝓪𝓻❤️ ${formData.recipientName}</h1>
        <p className="thankyou-sub">
          In every universe, I have never failed to love you.💕
        </p>

        {/* Replay Button */}
        <Link to="/" className="replay-btn">
          Reply💗❤️
        </Link>
      </div>

    </div>
  );
}
