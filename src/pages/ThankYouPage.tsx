import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { SendGreetingBackButton } from "@/components/reply/SendGreetingBackButton";
import { loadReplyContext } from "@/lib/replyApi";
import "./thankyou.css";

export default function ThankYouPage() {
  const { shortCode: code } = useParams<{ shortCode: string }>();
  // What the viewer saw on the greeting page (set there); without it the old homepage link is kept as a fallback.
  const replyCtx = code ? loadReplyContext(code) ?? { code } : null;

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
        <h1 className="thankyou-title">Thank You</h1>
        <p className="thankyou-sub">
          Thank you for taking a moment to open this greeting. 💕
        </p>

        {/* Reply: starts a brand-new greeting for the sender (this link used to just open the homepage) */}
        {replyCtx && code ? (
          <SendGreetingBackButton code={code} occasion={replyCtx.occasion} senderName={replyCtx.senderName} placement="thankyou" />
        ) : (
          <Link to="/" className="replay-btn">
            Reply💗❤️
          </Link>
        )}
      </div>

    </div>
  );
}
