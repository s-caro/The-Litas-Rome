/** Photo upload: one photo per request (the phone sends them one by one). */
import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { assertMember } from '@/lib/auth';
import { supabaseServer } from '@/lib/supabase/server';
import { processPhoto } from '@/lib/server/image';
import { sameOrigin } from '@/lib/server/csrf';
import { rateLimit } from '@/lib/server/rate-limit';
import { site } from '../../../../config/site';

export const runtime = 'nodejs';
export const maxDuration = 30;

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'csrf' }, { status: 403 });
  let me;
  try { me = await assertMember(); } catch { return NextResponse.json({ error: 'not_allowed' }, { status: 403 }); }
  if (!me.profile.photo_consent) return NextResponse.json({ error: 'consent' }, { status: 403 });
  if (!(await rateLimit(`upload:${me.userId}`, 120, 3600))) return NextResponse.json({ error: 'rate' }, { status: 429 });

  const fd = await req.formData();
  const eventId = z.uuid().safeParse(fd.get('event_id'));
  const file = fd.get('file');
  if (!eventId.success || !(file instanceof Blob)) return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  if (file.size > site.photos.maxUploadBytes) return NextResponse.json({ error: 'too_big' }, { status: 413 });

  let out;
  try { out = await processPhoto(Buffer.from(await file.arrayBuffer())); }
  catch (e) { return NextResponse.json({ error: (e as Error).message === 'too_big' ? 'too_big' : 'bad_type' }, { status: 415 }); }

  const sb = await supabaseServer();
  const id = randomUUID();
  const base = `${eventId.data}/${me.userId}/${id}`;
  // insert the row first: Row Level Security refuses it if she did not take part in the event
  const { error: rowErr } = await sb.from('photos').insert({ id, event_id: eventId.data, user_id: me.userId, path: `${base}.jpg`, thumb_path: `${base}_t.jpg`, width: out.width, height: out.height, bytes: out.full.length });
  if (rowErr) return NextResponse.json({ error: 'not_participant' }, { status: 403 });
  const up = (path: string, body: Buffer) => sb.storage.from('photos').upload(path, body, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false });
  const [a, b] = await Promise.all([up(`${base}.jpg`, out.full), up(`${base}_t.jpg`, out.thumb)]);
  if (a.error || b.error) {
    await sb.from('photos').delete().eq('id', id);
    return NextResponse.json({ error: 'storage' }, { status: 500 });
  }
  return NextResponse.json({ id });
}
