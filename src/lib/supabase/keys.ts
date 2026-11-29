/**
 * Supabase keys. New projects show "publishable" and "secret" keys (sb_publishable_…, sb_secret_…);
 * the legacy anon / service_role keys still work until Supabase retires them (early 2027). Either pair is accepted.
 */
export const supabaseUrl = () => process.env.NEXT_PUBLIC_SUPABASE_URL!;
export const publicKey = () => (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)!;
/** Server only: never import this value into client components. */
export const secretKey = () => process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
