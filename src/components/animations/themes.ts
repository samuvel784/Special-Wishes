import type { AnimationId } from '../animationTypes';

export const THEME_IDS = [
  'classic',
  'romantic',
  'festive',
  'midnight',
  'pastel',
  'gold',
  'neon',
  'aurora',
  'monochrome',
] as const;

export type ThemeId = (typeof THEME_IDS)[number];

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  /** Swatch used in the picker. */
  swatch: string;
  /** Colours handed to the ambient effect canvas. */
  palette: { primary: string; secondary: string; accent: string };
  /** Full-frame colour grade drawn above the scene. */
  overlay: string;
  /** CSS mix-blend-mode for the grade. `normal` with low opacity is the safest. */
  blend: 'soft-light' | 'overlay' | 'color' | 'screen' | 'normal';
  overlayOpacity: number;
  /** Extra vignette strength 0-1. */
  vignette: number;
}

export const THEMES: Record<ThemeId, ThemeMeta> = {
  classic: {
    id: 'classic',
    name: 'Classic',
    swatch: 'linear-gradient(135deg,#f9a8d4,#a78bfa)',
    palette: { primary: '#fbcfe8', secondary: '#c4b5fd', accent: '#fde68a' },
    overlay: 'transparent',
    blend: 'normal',
    overlayOpacity: 0,
    vignette: 0.25,
  },
  romantic: {
    id: 'romantic',
    name: 'Romantic',
    swatch: 'linear-gradient(135deg,#fb7185,#e879f9)',
    palette: { primary: '#fda4af', secondary: '#f0abfc', accent: '#fecdd3' },
    overlay: 'linear-gradient(160deg, rgba(244,63,94,0.30), rgba(217,70,239,0.18) 55%, rgba(24,8,32,0.35))',
    blend: 'soft-light',
    overlayOpacity: 1,
    vignette: 0.35,
  },
  festive: {
    id: 'festive',
    name: 'Festive',
    swatch: 'linear-gradient(135deg,#f59e0b,#ef4444,#22c55e)',
    palette: { primary: '#fcd34d', secondary: '#f87171', accent: '#86efac' },
    overlay: 'linear-gradient(150deg, rgba(245,158,11,0.28), rgba(239,68,68,0.20) 55%, rgba(34,197,94,0.16))',
    blend: 'soft-light',
    overlayOpacity: 1,
    vignette: 0.2,
  },
  midnight: {
    id: 'midnight',
    name: 'Midnight',
    swatch: 'linear-gradient(135deg,#0f172a,#1e3a8a)',
    palette: { primary: '#bfdbfe', secondary: '#a5b4fc', accent: '#e0e7ff' },
    overlay: 'linear-gradient(180deg, rgba(8,15,40,0.55), rgba(2,6,23,0.35))',
    blend: 'normal',
    overlayOpacity: 1,
    vignette: 0.5,
  },
  pastel: {
    id: 'pastel',
    name: 'Pastel',
    swatch: 'linear-gradient(135deg,#fde68a,#bfdbfe,#fbcfe8)',
    palette: { primary: '#fbcfe8', secondary: '#bfdbfe', accent: '#fde68a' },
    overlay: 'linear-gradient(160deg, rgba(255,251,235,0.28), rgba(219,234,254,0.22), rgba(252,231,243,0.28))',
    blend: 'soft-light',
    overlayOpacity: 1,
    vignette: 0.12,
  },
  gold: {
    id: 'gold',
    name: 'Gold Foil',
    swatch: 'linear-gradient(135deg,#fde68a,#b45309,#fef3c7)',
    palette: { primary: '#fde68a', secondary: '#fbbf24', accent: '#fffbeb' },
    overlay: 'linear-gradient(150deg, rgba(253,230,138,0.30), rgba(180,83,9,0.22), rgba(254,243,199,0.18))',
    blend: 'soft-light',
    overlayOpacity: 1,
    vignette: 0.3,
  },
  neon: {
    id: 'neon',
    name: 'Neon',
    swatch: 'linear-gradient(135deg,#22d3ee,#a855f7,#ec4899)',
    palette: { primary: '#67e8f9', secondary: '#c084fc', accent: '#f9a8d4' },
    overlay: 'linear-gradient(150deg, rgba(34,211,238,0.22), rgba(168,85,247,0.24), rgba(236,72,153,0.20))',
    blend: 'screen',
    overlayOpacity: 0.85,
    vignette: 0.35,
  },
  aurora: {
    id: 'aurora',
    name: 'Aurora',
    swatch: 'linear-gradient(135deg,#34d399,#22d3ee,#6366f1)',
    palette: { primary: '#6ee7b7', secondary: '#67e8f9', accent: '#a5b4fc' },
    overlay: 'linear-gradient(140deg, rgba(52,211,153,0.26), rgba(34,211,238,0.20) 45%, rgba(99,102,241,0.24))',
    blend: 'soft-light',
    overlayOpacity: 1,
    vignette: 0.3,
  },
  monochrome: {
    id: 'monochrome',
    name: 'Mono',
    swatch: 'linear-gradient(135deg,#f8fafc,#94a3b8,#1e293b)',
    palette: { primary: '#e2e8f0', secondary: '#cbd5e1', accent: '#f8fafc' },
    overlay: 'linear-gradient(150deg, rgba(241,245,249,0.10), rgba(15,23,42,0.35))',
    blend: 'color',
    overlayOpacity: 0.9,
    vignette: 0.45,
  },
};

export const THEME_LIST: ThemeMeta[] = THEME_IDS.map((id) => THEMES[id]);
