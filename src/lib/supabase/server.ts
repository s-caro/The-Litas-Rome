/** Supabase client for Server Components, Server Actions and Route Handlers (uses the member's session cookie). */
import { supabaseUrl, publicKey } from '@/lib/supabase/keys';
import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function supabaseServer() {
  const store = await cookies();
  return createServerClient(supabaseUrl(), publicKey(), {
    cookies: {
      getAll: () => store.getAll(),
      setAll: list => {
        try { list.forEach(({ name, value, options }) => store.set(name, value, { ...options, httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' })); }
        catch { /* called from a Server Component: the proxy refreshes the session instead */ }
      },
    },
  });
}
