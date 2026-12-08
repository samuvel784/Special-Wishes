import type { ThemeMeta } from './themes';

/**
 * Colour grade + vignette drawn above the scene but below the text/controls. Scenes stay
 * untouched (and cheap); the theme changes the mood of any scene.
 */
export function ThemeOverlay({ theme }: { theme: ThemeMeta }) {
  if (theme.id === 'classic') return null;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20"
      style={{ background: theme.overlay, mixBlendMode: theme.blend, opacity: theme.overlayOpacity }}
    >
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(ellipse at 50% 45%, transparent 45%, rgba(0,0,0,${0.28 + theme.vignette * 0.5}) 100%)`,
        }}
      />
    </div>
  );
}
