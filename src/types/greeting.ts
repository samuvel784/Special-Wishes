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
  | 'birthday';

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
  password?: string;
  createdAt: Date;
}

export const occasions: Occasion[] = [
  { id: 'new-year', name: 'New Year', icon: '🎆', gradient: 'from-amber-500 to-orange-600', description: 'Celebrate new beginnings' },
  { id: 'valentines-day', name: "Valentine's Day", icon: '💝', gradient: 'from-rose-500 to-pink-600', description: 'Express your love' },
  { id: 'mothers-day', name: "Mother's Day", icon: '🌸', gradient: 'from-pink-400 to-rose-500', description: 'Honor your mother' },
  { id: 'fathers-day', name: "Father's Day", icon: '👔', gradient: 'from-blue-500 to-indigo-600', description: 'Appreciate your father' },
  { id: 'brothers-day', name: "Brother's Day", icon: '👦', gradient: 'from-cyan-500 to-blue-600', description: 'Celebrate brotherhood' },
  { id: 'sisters-day', name: "Sister's Day", icon: '👧', gradient: 'from-purple-500 to-pink-500', description: 'Cherish sisterhood' },
  { id: 'teachers-day', name: "Teacher's Day", icon: '📚', gradient: 'from-emerald-500 to-teal-600', description: 'Thank your teachers' },
  { id: 'friendship-day', name: 'Friendship Day', icon: '🤝', gradient: 'from-yellow-500 to-amber-600', description: 'Celebrate friendship' },
  { id: 'graduation-day', name: 'Graduation Day', icon: '🎓', gradient: 'from-indigo-500 to-purple-600', description: 'Celebrate achievement' },
  { id: 'anniversary', name: 'Anniversary', icon: '💍', gradient: 'from-rose-gold to-gold', description: 'Celebrate togetherness' },
  { id: 'pregnancy', name: 'Pregnancy Wishes', icon: '👶', gradient: 'from-pink-300 to-purple-400', description: 'Welcome new life' },
  { id: 'birthday', name: 'Birthday Wishes', icon: '🎂', gradient: 'from-primary to-coral', description: 'Celebrate their day' },
];
