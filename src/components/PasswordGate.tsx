// src/components/PasswordGate.tsx
// Ultra-modern password gate with animated glassmorphism
// Converted to work with GreetingView stage system

import { useState, useEffect } from 'react';
import StarryBackground from '@/components/StarryBackground';
import { Lock, Eye, EyeOff, Sparkles, Shield, ArrowRight } from 'lucide-react';

export type PasswordVerifyResult = 'ok' | 'wrong' | 'locked' | 'error';

interface PasswordGateProps {
  /** Server-side verification (bcrypt in the database). The password is never compared in the browser. */
  onVerify: (password: string) => Promise<PasswordVerifyResult>;
}

export default function PasswordGate({ onVerify }: PasswordGateProps) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [shaking, setShaking] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => setTick(t => t + 1), 40);
    return () => clearInterval(interval);
  }, []);

  const pulse = Math.sin((tick * Math.PI) / 30);

  const fail = (message: string) => {
    setAttempts(prev => prev + 1);
    setError(message);
    setShaking(true);
    setTimeout(() => setShaking(false), 500);
    setPassword('');
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedPassword = password.trim();

    if (!trimmedPassword) {
      setError('Please enter the password.');
      return;
    }

    setLoading(true);
    setError('');

    // Server decides. On success the parent loads the greeting and replaces this screen.
    const result = await onVerify(trimmedPassword);
    if (result === 'ok') return;
    if (result === 'wrong') return fail('Incorrect password.');
    if (result === 'locked') return fail('Too many incorrect attempts. Please try again in a few minutes.');
    return fail('Something went wrong. Please try again.');
  };

  return (
    <div
      style={{
        position: 'relative',
        minHeight: '100vh',
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        background: '#06040f',
        fontFamily: "'DM Sans', sans-serif",
        padding: '20px',
      }}
    >
      <StarryBackground
        starCount={90}
        centreBlob
        pinkBlob
        purpleBlob
        bgColor="#06040f"
      />

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:wght@400;500;600;700&display=swap');

        @keyframes fade-in {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          10%, 30%, 50%, 70%, 90% { transform: translateX(-6px); }
          20%, 40%, 60%, 80% { transform: translateX(6px); }
        }
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(200%); }
        }
        @keyframes pulse-ring {
          0% { transform: scale(1); opacity: 0.5; }
          100% { transform: scale(1.8); opacity: 0; }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-12px); }
        }
        @keyframes spin-slow {
          to { transform: rotate(360deg); }
        }

        .input-field {
          width: 100%;
          padding: 16px 20px 16px 50px;
          background: rgba(255,255,255,0.05);
          border: 1.5px solid rgba(255,255,255,0.12);
          border-radius: 14px;
          color: #fff;
          font-size: 1rem;
          font-family: 'DM Sans', sans-serif;
          outline: none;
          transition: transform 0.3s ease, opacity 0.3s ease, box-shadow 0.3s ease, background-color 0.3s ease, border-color 0.3s ease;
          box-sizing: border-box;
        }
        .input-field:focus {
          background: rgba(255,255,255,0.08);
          border-color: rgba(244,63,94,0.6);
          box-shadow: 0 0 0 4px rgba(244,63,94,0.15);
        }
        .input-field::placeholder {
          color: rgba(255,255,255,0.25);
        }

        .submit-btn {
          width: 100%;
          padding: 16px;
          background: linear-gradient(135deg, #e11d48, #f43f5e);
          border: none;
          border-radius: 14px;
          color: #fff;
          font-size: 1rem;
          font-weight: 700;
          font-family: 'DM Sans', sans-serif;
          cursor: pointer;
          position: relative;
          overflow: hidden;
          transition: transform 0.3s ease, opacity 0.3s ease, box-shadow 0.3s ease, background-color 0.3s ease, border-color 0.3s ease;
          box-shadow: 0 8px 28px rgba(244,63,94,0.4);
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }
        .submit-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .toggle-eye {
          position: absolute;
          right: 16px;
          top: 50%;
          transform: translateY(-50%);
          background: none;
          border: none;
          color: rgba(255,255,255,0.4);
          cursor: pointer;
          padding: 4px;
        }

        .loader {
          width: 18px;
          height: 18px;
          border: 2.5px solid rgba(255,255,255,0.25);
          border-top-color: #fff;
          border-radius: 50%;
          animation: spin-slow 0.7s linear infinite;
        }
      `}</style>

      {/* UI BELOW IS 100% YOUR ORIGINAL DESIGN */}

      <div style={{
        position: 'absolute',
        width: `${320 + pulse * 35}px`,
        height: `${320 + pulse * 35}px`,
        borderRadius: '50%',
        background: `radial-gradient(circle, rgba(244,63,94,${0.18 + pulse * 0.06}) 0%, transparent 70%)`,
        filter: 'blur(50px)',
        pointerEvents: 'none',
        zIndex: 1,
        transition: 'all 0.3s ease',
      }}/>

      {/* Pulse rings */}
      {[0,1,2].map(i => (
        <div key={i} style={{
          position: 'absolute',
          width: '420px',
          height: '500px',
          border: '1px solid rgba(244,63,94,0.15)',
          borderRadius: '28px',
          pointerEvents: 'none',
          zIndex: 1,
          animation: 'pulse-ring 3s ease-out infinite',
          animationDelay: `${i * 1}s`,
        }}/>
      ))}

      {/* Main card */}
      <div style={{
        position: 'relative',
        zIndex: 10,
        width: '100%',
        maxWidth: 'min(440px, 90vw)',
        animation: 'fade-in 0.7s cubic-bezier(0.16,1,0.3,1) forwards',
      }}>

        {/* Lock icon with rotating ring */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          marginBottom: '32px',
          animation: 'float 4s ease-in-out infinite',
        }}>
          <div style={{
            position: 'relative',
            width: '90px',
            height: '90px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '16px',
          }}>
            {/* Rotating decorative ring */}
            <div style={{
              position: 'absolute',
              inset: '-8px',
              border: '2px solid rgba(244,63,94,0.2)',
              borderTopColor: 'rgba(244,63,94,0.6)',
              borderRadius: '50%',
              animation: 'spin-slow 3s linear infinite',
            }}/>
            
            {/* Lock shield background */}
            <div style={{
              width: '70px',
              height: '70px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, rgba(244,63,94,0.2) 0%, rgba(192,132,252,0.15) 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 8px 32px rgba(244,63,94,0.25)',
              border: '1px solid rgba(255,255,255,0.1)',
            }}>
              <Shield style={{ width: 36, height: 36, color: '#f43f5e' }}/>
            </div>
          </div>

          <h1 style={{
            fontFamily: "'DM Serif Display', serif",
            fontSize: 'clamp(1.6rem, 4vw, 2.2rem)',
            color: '#fff',
            margin: '0 0 8px',
            fontWeight: 400,
          }}>
            Protected Message
          </h1>

          <p style={{
            color: 'rgba(255,255,255,0.45)',
            fontSize: '0.9rem',
            margin: 0,
            textAlign: 'center',
          }}>
            Enter the password to unlock your special greeting
          </p>
        </div>

        {/* Glass card */}
        <div style={{
          background: 'rgba(255,255,255,0.05)',
          border: '1.5px solid rgba(255,255,255,0.1)',
          borderRadius: '24px',
          padding: '32px 28px',
          backdropFilter: 'blur(24px)',
          boxShadow: '0 24px 64px rgba(0,0,0,0.4)',
          position: 'relative',
          overflow: 'hidden',
          ...(shaking && { animation: 'shake 0.5s ease' }),
        }}>
          {/* Card top accent line */}
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '3px',
            background: 'linear-gradient(90deg, #e11d48, #f43f5e, #fb7185)',
          }}/>

          {/* Security badge */}
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '99px',
            padding: '6px 14px',
            marginBottom: '24px',
          }}>
            <Lock style={{ width: 13, height: 13, color: '#f43f5e' }}/>
            <span style={{
              color: 'rgba(255,255,255,0.55)',
              fontSize: '0.75rem',
              fontWeight: 600,
              letterSpacing: '0.05em',
            }}>
              SECURE ACCESS
            </span>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit}>
            {/* Password input */}
            <div style={{ position: 'relative', marginBottom: '20px' }}>
              <div style={{
                position: 'absolute',
                left: '18px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'rgba(255,255,255,0.3)',
                pointerEvents: 'none',
              }}>
                <Lock style={{ width: 18, height: 18 }}/>
              </div>

              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={e => { setPassword(e.target.value); setError(''); }}
                placeholder="Enter password"
                className="input-field"
                autoFocus
                disabled={loading}
              />

              <button
                type="button"
                className="toggle-eye"
                onClick={() => setShowPassword(s => !s)}
                disabled={loading}
              >
                {showPassword
                  ? <EyeOff style={{ width: 18, height: 18 }}/>
                  : <Eye style={{ width: 18, height: 18 }}/>
                }
              </button>
            </div>

            {/* Error message */}
            {error && (
              <div style={{
                background: 'rgba(244,63,94,0.12)',
                border: '1px solid rgba(244,63,94,0.3)',
                borderRadius: '12px',
                padding: '12px 14px',
                color: '#fb7185',
                fontSize: '0.85rem',
                marginBottom: '20px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                animation: 'fade-in 0.3s ease forwards',
              }}>
                <span>⚠️</span>
                <span>{error}</span>
              </div>
            )}

            {/* Attempts counter */}
            {attempts > 0 && (
              <div style={{
                color: 'rgba(255,255,255,0.3)',
                fontSize: '0.78rem',
                textAlign: 'center',
                marginBottom: '16px',
              }}>
                {attempts === 1 ? '1 attempt' : `${attempts} attempts`}
              </div>
            )}

            {/* Submit button */}
            <button
              type="submit"
              className="submit-btn"
              disabled={loading || !password.trim()}
            >
              <div className="btn-shimmer"/>
              {loading ? (
                <>
                  <div className="loader"/>
                  <span style={{ position: 'relative', zIndex: 1 }}>Verifying…</span>
                </>
              ) : (
                <>
                  <span style={{ position: 'relative', zIndex: 1 }}>Unlock Message</span>
                  <ArrowRight style={{ width: 18, height: 18, position: 'relative', zIndex: 1 }}/>
                </>
              )}
            </button>
          </form>

          {/* Hint section */}
          <div style={{
            marginTop: '24px',
            padding: '16px',
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,255,255,0.06)',
            borderRadius: '12px',
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '8px',
            }}>
              <Sparkles style={{ width: 14, height: 14, color: '#fbbf24' }}/>
              <span style={{
                color: 'rgba(255,255,255,0.65)',
                fontSize: '0.82rem',
                fontWeight: 600,
              }}>
                Hint
              </span>
            </div>
            <p style={{
              color: 'rgba(255,255,255,0.4)',
              fontSize: '0.8rem',
              margin: 0,
              lineHeight: 1.6,
            }}>
              The password was shared with you when this greeting was created. Check your messages or email.
            </p>
          </div>
        </div>

        {/* Footer note */}
        <p style={{
          textAlign: 'center',
          color: 'rgba(255,255,255,0.2)',
          fontSize: '0.75rem',
          marginTop: '20px',
        }}>
          Secure greeting powered by Special Wishes
        </p>
      </div>
    </div>
  );
}