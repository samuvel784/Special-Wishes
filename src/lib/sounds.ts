// Sound effects utility using Web Audio API
// Creates sounds without external audio files

type SoundType = 'envelope' | 'celebration' | 'tick';

let audioContext: AudioContext | null = null;

const getAudioContext = () => {
  if (!audioContext) {
    audioContext = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
  }
  return audioContext;
};

// Create envelope seal break sound
const createEnvelopeSound = (ctx: AudioContext) => {
  const oscillator = ctx.createOscillator();
  const gainNode = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  
  oscillator.type = 'sawtooth';
  oscillator.frequency.setValueAtTime(150, ctx.currentTime);
  oscillator.frequency.exponentialRampToValueAtTime(50, ctx.currentTime + 0.3);
  
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1000, ctx.currentTime);
  filter.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.2);
  
  gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
  
  oscillator.connect(filter);
  filter.connect(gainNode);
  gainNode.connect(ctx.destination);
  
  oscillator.start(ctx.currentTime);
  oscillator.stop(ctx.currentTime + 0.4);
  
  // Add a pop/click sound
  const popOsc = ctx.createOscillator();
  const popGain = ctx.createGain();
  
  popOsc.type = 'sine';
  popOsc.frequency.setValueAtTime(800, ctx.currentTime);
  popOsc.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.1);
  
  popGain.gain.setValueAtTime(0.4, ctx.currentTime);
  popGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
  
  popOsc.connect(popGain);
  popGain.connect(ctx.destination);
  
  popOsc.start(ctx.currentTime);
  popOsc.stop(ctx.currentTime + 0.15);
};

// Create celebration/completion sound
const createCelebrationSound = (ctx: AudioContext) => {
  // Play a triumphant chord progression
  const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
  
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.15);
    
    gain.gain.setValueAtTime(0, ctx.currentTime + i * 0.15);
    gain.gain.linearRampToValueAtTime(0.15, ctx.currentTime + i * 0.15 + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.15 + 1);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start(ctx.currentTime + i * 0.15);
    osc.stop(ctx.currentTime + i * 0.15 + 1);
  });
  
  // Add shimmer effect
  const shimmerOsc = ctx.createOscillator();
  const shimmerGain = ctx.createGain();
  
  shimmerOsc.type = 'triangle';
  shimmerOsc.frequency.setValueAtTime(2000, ctx.currentTime);
  shimmerOsc.frequency.setValueAtTime(2500, ctx.currentTime + 0.5);
  shimmerOsc.frequency.setValueAtTime(3000, ctx.currentTime + 1);
  
  shimmerGain.gain.setValueAtTime(0, ctx.currentTime);
  shimmerGain.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 0.3);
  shimmerGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.5);
  
  shimmerOsc.connect(shimmerGain);
  shimmerGain.connect(ctx.destination);
  
  shimmerOsc.start(ctx.currentTime);
  shimmerOsc.stop(ctx.currentTime + 1.5);
};

export const playSound = (type: SoundType) => {
  try {
    const ctx = getAudioContext();
    
    // Resume audio context if suspended (browser autoplay policy)
    if (ctx.state === 'suspended') {
      ctx.resume();
    }
    
    switch (type) {
      case 'envelope':
        createEnvelopeSound(ctx);
        break;
      case 'celebration':
        createCelebrationSound(ctx);
        break;
      default:
        break;
    }
  } catch (error) {
    console.warn('Sound playback failed:', error);
  }
};

// Hook for using sounds in React components
import { useState, useCallback, useEffect } from 'react';

export const useSound = () => {
  const [isMuted, setIsMuted] = useState(false);
  
  const play = useCallback((type: SoundType) => {
    if (!isMuted) {
      playSound(type);
    }
  }, [isMuted]);
  
  const toggleMute = useCallback(() => {
    setIsMuted(prev => !prev);
  }, []);
  
  return { play, isMuted, toggleMute };
};
