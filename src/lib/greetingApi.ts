import { supabase } from '@/lib/supabaseClient';

/**
 * Columns an owner may read from `greetings`. `password` / `password_hash` are deliberately NOT readable
 * through the API (the database refuses `select *`), so always use this list instead of '*'.
 * `has_password` tells the owner whether a password is set without revealing it.
 *
 * `animation_config` was added after the owner grants were created, so reading it requires an explicit
 * column grant (see the grant_animation_config migration). The Dashboard does not need it, so it uses the
 * shorter list and keeps working even if that grant is missing.
 */
export const GREETING_OWNER_COLUMNS =
  'id,short_code,occasion,title,recipient_name,sender_name,messages,images,music_url,expires_at,created_at,updated_at,views_count,last_viewed_at,is_active,share_link,animation_id,has_password,user_id';

/** Edit form: adds the optional animation config column. */
export const GREETING_EDIT_COLUMNS = `${GREETING_OWNER_COLUMNS},animation_config`;

export type PublicGreetingResult =
  | { status: 'ok'; greeting: Record<string, unknown> }
  | { status: 'password_required' | 'wrong_password' | 'expired' | 'not_found' | 'error' }
  | { status: 'locked'; retryAfterSeconds: number };

/**
 * The only way a visitor reads a greeting. Protected content is returned only after the SERVER verifies
 * the password (bcrypt), and the response never contains the password or the owner's id.
 */
export async function fetchPublicGreeting(shortCode: string, password?: string): Promise<PublicGreetingResult> {
  const { data, error } = await supabase.rpc('get_public_greeting', {
    p_short_code: shortCode,
    p_password: password ?? null,
  });
  if (error || !data) return { status: 'error' };
  const d = data as { status: string; greeting?: Record<string, unknown>; retry_after_seconds?: number };
  switch (d.status) {
    case 'ok':
      return d.greeting ? { status: 'ok', greeting: d.greeting } : { status: 'error' };
    case 'locked':
      return { status: 'locked', retryAfterSeconds: d.retry_after_seconds ?? 600 };
    case 'password_required':
    case 'wrong_password':
    case 'expired':
    case 'not_found':
      return { status: d.status };
    default:
      return { status: 'error' };
  }
}

export type CreateGreetingErrorCode =
  | 'insufficient_tokens' | 'short_code_taken' | 'invalid_expiry' | 'invalid_messages' | 'invalid_images'
  | 'invalid_text_fields' | 'invalid_password' | 'not_authenticated' | 'unknown';

export class CreateGreetingError extends Error {
  constructor(public code: CreateGreetingErrorCode, message?: string) {
    super(message ?? code);
  }
}

export interface NewGreetingInput {
  short_code: string;
  occasion?: string;
  title: string;
  recipient_name: string;
  sender_name: string;
  messages: string[];
  images: string[];
  music_url: string | null;
  expires_at: string;
  share_link: string;
  animation_id?: string | null;
  /** PUBLIC share code of the greeting this one answers. Resolved and validated by the database. */
  reply_to?: string;
}

export const newIdempotencyKey = () => crypto.randomUUID();

/**
 * Atomic create: the database validates, inserts AND charges in one transaction. If anything fails
 * nothing is saved and nothing is charged. Reusing the same idempotency key never charges twice.
 */
export async function createGreeting(input: NewGreetingInput, password: string | null, idempotencyKey: string) {
  const { data, error } = await supabase.rpc('create_greeting', {
    p_greeting: input,
    p_password: password || null,
    p_idempotency_key: idempotencyKey,
  });
  if (error) {
    const known = ['insufficient_tokens', 'short_code_taken', 'invalid_expiry', 'invalid_messages', 'invalid_images',
      'invalid_text_fields', 'invalid_password', 'not_authenticated'] as const;
    const hit = known.find((k) => (error.message || '').includes(k));
    throw new CreateGreetingError(hit ?? 'unknown', error.message);
  }
  return data as { replayed: boolean; id: string; short_code: string; balance: number; source?: 'free' | 'plan' | 'tokens'; tokens_charged?: number };
}

/** Owner-only. Blank/null removes the password. Hashing happens in the database. */
export async function setGreetingPassword(greetingId: string, password: string | null) {
  const { error } = await supabase.rpc('set_greeting_password', { p_greeting_id: greetingId, p_password: password ?? '' });
  if (error) throw error;
}

/**
 * Owner-only. Stores scene + effect + theme + speed + intensity. Safe to call right after
 * createGreeting() and again whenever the owner edits the animation choices.
 */
export async function setGreetingAnimationConfig(greetingId: string, config: Record<string, unknown>) {
  const { error } = await supabase.rpc('set_greeting_animation_config', {
    p_greeting_id: greetingId,
    p_config: config,
  });
  if (error) throw error;
}
