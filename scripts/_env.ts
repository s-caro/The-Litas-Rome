/** Loads .env.local and returns a service-role Supabase client (scripts only, never in the browser). */
import { config } from 'dotenv';
import { createClient } from '@supabase/supabase-js';
config({ path: '.env.local' }); config();

export function admin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) { console.error('Mancano NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SECRET_KEY in .env.local'); process.exit(1); }
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
