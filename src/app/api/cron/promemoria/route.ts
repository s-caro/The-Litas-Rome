/**
 * Daily job (vercel.json, 17:00 UTC): email reminder to confirmed members for events starting
 * in the next 24-48 h, and marks rides that ended yesterday as "completed" (shows the thank-you
 * and the invitation to upload photos). Protected by CRON_SECRET.
 */
import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { notifyUsers } from '@/lib/server/notify';

export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) return new NextResponse('Unauthorized', { status: 401 });
  const admin = supabaseAdmin();
  const now = Date.now();
  const { data: soon } = await admin.from('events').select('id,title,starts_at').eq('status', 'published')
    .gte('starts_at', new Date(now + 12 * 3600e3).toISOString()).lt('starts_at', new Date(now + 36 * 3600e3).toISOString());
  for (const e of soon ?? []) {
    const { data: s } = await admin.from('signups').select('user_id').eq('event_id', e.id).eq('status', 'confirmed');
    await notifyUsers('reminder', (s ?? []).map(x => x.user_id), e);
  }
  const { data: done } = await admin.from('events').update({ status: 'completed' }).eq('status', 'published').lt('starts_at', new Date(now - 12 * 3600e3).toISOString()).select('id');
  return NextResponse.json({ reminders: soon?.length ?? 0, completed: done?.length ?? 0 });
}
