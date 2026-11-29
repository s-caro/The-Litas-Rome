/**
 * Runs before every page: refreshes the Supabase session cookie and sends
 * logged-out visitors to the login page. (Next.js 16 calls this file "proxy".)
 * Real permission checks happen again on the server for every page and action.
 */
import { supabaseUrl, publicKey } from '@/lib/supabase/keys';
import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';

const PUBLIC = ['/accedi', '/registrati', '/password', '/auth', '/privacy', '/in-attesa', '/offline', '/api/cron'];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const sb = createServerClient(supabaseUrl(), publicKey(), {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: list => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, { ...options, httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' }));
      },
    },
  });
  const { data: { user } } = await sb.auth.getUser();
  const path = request.nextUrl.pathname;
  if (!user && !PUBLIC.some(p => path === p || path.startsWith(p + '/'))) {
    const url = request.nextUrl.clone();
    url.pathname = '/accedi';
    url.search = path !== '/' ? `?da=${encodeURIComponent(path)}` : '';
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icons|brand|sw.js|manifest.webmanifest|offline.html|.*\\.(?:png|jpg|svg|webp|ico|txt)$).*)'],
};
