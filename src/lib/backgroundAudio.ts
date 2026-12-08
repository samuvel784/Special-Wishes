/**
 * One background track per page, shared by the music gate and the floating music control.
 *
 * Previously MusicGate created its own <audio> element and then unmounted, so the music kept playing
 * with no way to mute or stop it (and MusicPlayer, if ever mounted, would have started a second copy).
 * Module state lives for as long as the SPA tab; GreetingView stops and clears it when leaving the page.
 */

let audio: HTMLAudioElement | null = null;
let started = false;
let muted = false;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

export function getBackgroundAudio(url: string): HTMLAudioElement {
  if (!audio) {
    audio = new Audio(url);
    audio.loop = true;
    audio.volume = 0;
  } else if (audio.src !== url) {
    // A different greeting: never keep the previous track's sound or state.
    audio.pause();
    audio = new Audio(url);
    audio.loop = true;
    audio.volume = 0;
    started = false;
    muted = false;
  }
  audio.muted = muted;
  return audio;
}

export function markStarted(value = true) {
  started = value;
  emit();
}

export function isStarted() {
  return started;
}

export function isMuted() {
  return muted;
}

export function toggleMuted(): boolean {
  muted = !muted;
  if (audio) audio.muted = muted;
  emit();
  return muted;
}

export function subscribeAudio(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Stop and forget the track (leaving the greeting, or a different greeting needs its own audio). */
export function stopBackgroundAudio() {
  if (audio) {
    audio.pause();
    try { audio.currentTime = 0; } catch { /* not seekable yet */ }
  }
  audio = null;
  started = false;
  muted = false;
  emit();
}
