export type FilterType = "all" | "active" | "expired";
export type SortType = "newest" | "oldest";

export interface Greeting {
  id: string;
  short_code: string;
  occasion: string;
  title: string;
  recipient_name: string;
  sender_name: string;
  messages: string[] | null;
  images: string[] | null;
  music_url: string | null;
  has_password?: boolean;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
  user_id: string | null;
  views_count: number;
  last_viewed_at: string | null;
  is_active: boolean;
  share_link: string | null;
}

export interface Stats {
  total: number;
  active: number;
  expired: number;
  views: number;
}

