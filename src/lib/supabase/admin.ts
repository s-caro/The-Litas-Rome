/**
 * Service-role client: bypasses Row Level Security. SERVER ONLY.
 * Used only for: creating signed photo URLs, uploading processed photos,
 * sending notifications, deleting an account and the setup scripts.
 * Every caller checks permissions first.
 */
import { secretKey } from './keys';
import 'server-only';
import { createClient } from '@supabase/supabase-js';

export function supabaseAdmin() {
  const key = secretKey();
  if (!key) throw new Error('SUPABASE_SECRET_KEY mancante');
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
