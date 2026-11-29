import { NextResponse } from 'next/server';
import { getMe } from '@/lib/auth';
import { supabaseServer } from '@/lib/supabase/server';
import { signPhotos } from '@/lib/data';

/** GDPR: everything we store about the member, as JSON, with 7-day links to download her photos. */
export async function GET() {
  const me = await getMe();
  if (!me) return new NextResponse('Forbidden', { status: 403 });
  const sb = await supabaseServer();
  const [{ data: signups }, { data: photos }] = await Promise.all([
    sb.from('signups').select('event_id,status,guest_name,lunch,guest_lunch,notes,created_at,updated_at,events(title,starts_at)').eq('user_id', me.userId),
    sb.from('photos').select('*').eq('user_id', me.userId),
  ]);
  const body = {
    exported_at: new Date().toISOString(), profile: me.profile, signups,
    photos: (await signPhotos(photos ?? [], 7 * 24 * 3600)).map(p => ({ id: p.id, event_id: p.event_id, created_at: p.created_at, download_url: p.url })),
  };
  return new NextResponse(JSON.stringify(body, null, 2), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Content-Disposition': 'attachment; filename="i-miei-dati-litas.json"', 'Cache-Control': 'no-store' } });
}
