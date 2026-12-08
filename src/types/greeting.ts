export type OccasionType =
  | 'new-year'
  | 'valentines-day'
  | 'mothers-day'
  | 'fathers-day'
  | 'brothers-day'
  | 'sisters-day'
  | 'teachers-day'
  | 'friendship-day'
  | 'graduation-day'
  | 'anniversary'
  | 'pregnancy'
  | 'birthday'
  | 'christmas'
  | 'diwali'
  | 'easter'
  | 'halloween'
  | 'thanksgiving'
  | 'baby-shower'
  | 'wedding'
  | 'retirement'
  | 'get-well'
  | 'welcome-baby'
  | 'good-luck'
  | 'general';

export interface Occasion {
  id: OccasionType;
  name: string;
  icon: string;
  gradient: string;
  description: string;
}

export interface GreetingData {
  id: string;
  occasion: OccasionType;
  title: string;
  recipientName: string;
  senderName: string;
  message?: string; // Legacy single message
  messages: string[]; // Multiple message boxes (max 5) - for letters only
  finalMessage?: string; // NEW: Final message for card back (max 100 chars)
  images: string[];
  musicUrl?: string;
  /** Selected celebration animation id. null/undefined = legacy greeting (previous design). */
  animationId?: string | null;
  /** Scene + ambient effect + theme + speed + intensity. Unknown/legacy values are normalised. */
  animationConfig?: unknown;
  createdAt: Date;
}

export const mainOccasions: Occasion[] = [
  { id: 'birthday', name: 'Birthday Wishes', icon: '🎂', gradient: 'from-primary to-coral', description: 'Celebrate their day' },
  { id: 'valentines-day', name: "Valentine's Day", icon: '💝', gradient: 'from-rose-500 to-pink-600', description: 'Express your love' },
  { id: 'anniversary', name: 'Anniversary', icon: '💍', gradient: 'from-rose-gold to-gold', description: 'Celebrate togetherness' },
  { id: 'new-year', name: 'New Year', icon: '🎆', gradient: 'from-amber-500 to-orange-600', description: 'Celebrate new beginnings' },
  { id: 'christmas', name: 'Christmas', icon: '🎄', gradient: 'from-green-500 to-red-600', description: 'Celebrate the festive season' },
  { id: 'diwali', name: 'Diwali', icon: '🪔', gradient: 'from-orange-500 to-yellow-400', description: 'Festival of lights' },
  { id: 'mothers-day', name: "Mother's Day", icon: '🌸', gradient: 'from-pink-400 to-rose-500', description: 'Honor your mother' },
  { id: 'fathers-day', name: "Father's Day", icon: '👔', gradient: 'from-blue-500 to-indigo-600', description: 'Appreciate your father' },
  { id: 'wedding', name: 'Wedding', icon: '💒', gradient: 'from-rose-400 to-pink-500', description: 'Congratulations to the couple' },
  { id: 'friendship-day', name: 'Friendship Day', icon: '🤝', gradient: 'from-yellow-500 to-amber-600', description: 'Celebrate friendship' },
  { id: 'graduation-day', name: 'Graduation Day', icon: '🎓', gradient: 'from-indigo-500 to-purple-600', description: 'Celebrate achievement' },
  { id: 'teachers-day', name: "Teacher's Day", icon: '📚', gradient: 'from-emerald-500 to-teal-600', description: 'Thank your teachers' },
  { id: 'thanksgiving', name: 'Thanksgiving', icon: '🦃', gradient: 'from-amber-600 to-orange-700', description: 'Give thanks' },
  { id: 'baby-shower', name: 'Baby Shower', icon: '🍼', gradient: 'from-rose-300 to-pink-400', description: 'Celebrate upcoming arrival' },
  { id: 'retirement', name: 'Retirement', icon: '🏖️', gradient: 'from-teal-500 to-blue-600', description: 'New chapter begins' },
];

export const moreOccasions: Occasion[] = [
  { id: 'easter', name: 'Easter', icon: '🥚', gradient: 'from-green-400 to-pink-300', description: 'Spring celebration' },
  { id: 'halloween', name: 'Halloween', icon: '🎃', gradient: 'from-orange-700 to-purple-800', description: 'Spooky celebrations' },
  { id: 'pregnancy', name: 'Pregnancy Wishes', icon: '👶', gradient: 'from-pink-300 to-purple-400', description: 'Welcome new life' },
  { id: 'brothers-day', name: "Brother's Day", icon: '👦', gradient: 'from-cyan-500 to-blue-600', description: 'Celebrate brotherhood' },
  { id: 'sisters-day', name: "Sister's Day", icon: '👧', gradient: 'from-purple-500 to-pink-500', description: 'Cherish sisterhood' },
  { id: 'good-luck', name: 'Good Luck', icon: '🍀', gradient: 'from-green-500 to-emerald-600', description: 'Best wishes for success' },
  { id: 'welcome-baby', name: 'Welcome Baby', icon: '🐣', gradient: 'from-yellow-300 to-amber-400', description: 'Welcome new bundle of joy' },
  { id: 'get-well', name: 'Get Well Soon', icon: '💊', gradient: 'from-blue-400 to-cyan-500', description: 'Wishing you recovery' },
  { id: 'general', name: 'General Wishes', icon: '✨', gradient: 'from-purple-500 to-pink-500', description: 'Any special occasion' },
];

export const occasions: Occasion[] = [...mainOccasions, ...moreOccasions];

export type GreetingTheme = 'default' | 'hearts' | 'stars' | 'particles' | 'confetti' | 'flowers' | 'snow' | 'butterflies' | 'rain' | 'fireworks';

export const greetingThemes: { id: GreetingTheme; name: string; icon: string; className: string }[] = [
  { id: 'default', name: 'Default', icon: '✨', className: '' },
  { id: 'hearts', name: 'Hearts', icon: '💕', className: 'theme-hearts' },
  { id: 'stars', name: 'Stars', icon: '⭐', className: 'theme-stars' },
  { id: 'particles', name: 'Particles', icon: '💫', className: 'theme-particles' },
  { id: 'confetti', name: 'Confetti', icon: '🎊', className: 'theme-confetti' },
  { id: 'flowers', name: 'Flowers', icon: '🌸', className: 'theme-flowers' },
  { id: 'snow', name: 'Snow', icon: '❄️', className: 'theme-snow' },
  { id: 'butterflies', name: 'Butterflies', icon: '🦋', className: 'theme-butterflies' },
  { id: 'rain', name: 'Rain', icon: '🌧️', className: 'theme-rain' },
  { id: 'fireworks', name: 'Fireworks', icon: '🎆', className: 'theme-fireworks' },
];

export type FontStyle = 'default' | 'dancing-script' | 'pacifico' | 'great-vibes' | 'satisfy' | 'caveat';

export const fontStyles: { id: FontStyle; name: string; fontFamily: string }[] = [
  { id: 'default', name: 'Default', fontFamily: 'inherit' },
  { id: 'dancing-script', name: 'Dancing Script', fontFamily: '"Dancing Script", cursive' },
  { id: 'pacifico', name: 'Pacifico', fontFamily: '"Pacifico", cursive' },
  { id: 'great-vibes', name: 'Great Vibes', fontFamily: '"Great Vibes", cursive' },
  { id: 'satisfy', name: 'Satisfy', fontFamily: '"Satisfy", cursive' },
  { id: 'caveat', name: 'Caveat', fontFamily: '"Caveat", cursive' },
];

export type AnimationSpeed = 'slow' | 'normal' | 'fast';

export const animationSpeeds: { id: AnimationSpeed; name: string; duration: number }[] = [
  { id: 'slow', name: 'Slow', duration: 2000 },
  { id: 'normal', name: 'Normal', duration: 1000 },
  { id: 'fast', name: 'Fast', duration: 500 },
];

export type LetterStyle = 'classic' | 'modern' | 'polaroid' | 'folded';

export const letterStyles: { id: LetterStyle; name: string; icon: string }[] = [
  { id: 'classic', name: 'Classic', icon: '📝' },
  { id: 'modern', name: 'Modern', icon: '📋' },
  { id: 'polaroid', name: 'Polaroid', icon: '🖼️' },
  { id: 'folded', name: 'Folded', icon: '📜' },
];

export type MusicTrack = 'none' | 'peaceful' | 'upbeat' | 'romantic' | 'celebration' | 'peaceful-piano';

/**
 * Tracks are hosted in our own Supabase bucket (greeting-music/tracks) instead of hot-linking a
 * third-party CDN: three of the original Pixabay URLs started returning 403, which silently broke
 * music for new greetings. Audionautix tracks are CC BY 3.0 and credited in the music picker.
 */
const MUSIC_BASE = `${import.meta.env.VITE_SUPABASE_URL ?? ''}/storage/v1/object/public/greeting-music/tracks`;

export const musicTracks: { id: MusicTrack; name: string; artist?: string; url?: string }[] = [
  { id: 'none', name: 'No Music' },
  { id: 'peaceful', name: 'Peaceful Morning', artist: 'Ambient', url: `${MUSIC_BASE}/peaceful.mp3` },
  { id: 'upbeat', name: 'Happy Ukulele', artist: 'Audionautix', url: `${MUSIC_BASE}/happy-ukulele.mp3` },
  { id: 'romantic', name: "Landra's Dream", artist: 'Audionautix', url: `${MUSIC_BASE}/landras-dream.mp3` },
  { id: 'celebration', name: "Happy Strummin'", artist: 'Audionautix', url: `${MUSIC_BASE}/happy-strummin.mp3` },
  { id: 'peaceful-piano', name: 'Majestic Piano', artist: 'Audionautix', url: `${MUSIC_BASE}/majestic-piano.mp3` },
];
