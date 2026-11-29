/**
 * Service-role client: bypasses Row Level Security. SERVER ONLY.
 * Used only for: creating signed photo URLs, uploading processed photos,
 * sending notifications, deleting an account and the setup scripts.
 * Every caller checks permissions first.
 */
import 'server-only';
import { createClient } from '@supabase/supabase-js';

export function supabaseAdmin() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error('SUPABASE_SERVICE_ROLE_KEY mancante');
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
