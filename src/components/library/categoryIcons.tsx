import type { LucideIcon } from 'lucide-react';
import {
  Baby,
  BookOpen,
  Briefcase,
  Cake,
  Clover,
  CloudRain,
  Flame,
  Flower2,
  Gem,
  Ghost,
  GraduationCap,
  Heart,
  HeartHandshake,
  Home,
  Mail,
  MessageCircle,
  Moon,
  PartyPopper,
  Plane,
  Sparkles,
  Sprout,
  Star,
  Stethoscope,
  Sunrise,
  TreePine,
  Users,
  Wheat,
  Gift,
} from 'lucide-react';

/**
 * Crisp SVG icons for library categories.
 *
 * The JSON content keeps an emoji `icon` for quick editing, but the UI renders these instead: emoji
 * glyphs differ per operating system and some render as boxes or blobs inside coloured panels.
 */
const ICONS: Record<string, LucideIcon> = {
  birthday: Cake,
  anniversary: HeartHandshake,
  wedding: Gem,
  engagement: Heart,
  'new-baby': Baby,
  graduation: GraduationCap,
  'new-job': Briefcase,
  'new-home': Home,
  retirement: Sunrise,
  farewell: Plane,
  friendship: Users,
  'thank-you': HeartHandshake,
  'thinking-of-you': MessageCircle,
  love: Heart,
  sorry: CloudRain,
  encouragement: Sprout,
  'good-luck': Clover,
  'get-well': Stethoscope,
  sympathy: Moon,
  congratulations: PartyPopper,
  'new-year': Sparkles,
  christmas: TreePine,
  diwali: Flame,
  pongal: Wheat,
  'valentines-day': Mail,
  'mothers-day': Flower2,
  'fathers-day': Star,
  'teachers-day': BookOpen,
  halloween: Ghost,
};

export function getCategoryIcon(categoryId: string): LucideIcon {
  return ICONS[categoryId] ?? Gift;
}

/** Convenience wrapper for JSX. */
export function CategoryIcon({ id, className, strokeWidth }: { id: string; className?: string; strokeWidth?: number }) {
  const Icon = getCategoryIcon(id);
  return <Icon className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
}
