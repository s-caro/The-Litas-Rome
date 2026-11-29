import 'server-only';
import { headers } from 'next/headers';
import { supabaseAdmin } from '../supabase/admin';

/** True if allowed. Counts per key in the database (works across serverless instances). */
export async function rateLimit(key: string, max: number, windowSeconds: number): Promise<boolean> {
  const { data, error } = await supabaseAdmin().rpc('hit_rate_limit', { p_key: key, p_max: max, p_window_seconds: windowSeconds });
  if (error) { console.error('rate limit', error.message); return true; } // never lock everyone out on a DB hiccup
  return data === true;
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get('x-forwarded-for') ?? '').split(',')[0].trim() || h.get('x-real-ip') || 'unknown';
}
