'use server';
/** Profile: edit own data, avatar, consents; GDPR export and account deletion. */
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { assertMember } from '@/lib/auth';
import { supabaseServer } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { processPhoto } from '@/lib/server/image';
import { t } from '@messages/it';

type State = { ok?: string; error?: string } | undefined;

export async function updateProfile(_: State, fd: FormData): Promise<State> {
  const me = await assertMember();
  const p = z.object({
    full_name: z.string().trim().min(2).max(80), nickname: z.string().trim().max(40), bike_model: z.string().trim().max(80),
    phone: z.string().trim().regex(/^[+0-9 ]{6,20}$/).or(z.literal('')), photo_consent: z.literal('on').optional(), email_notifications: z.literal('on').optional(),
  }).safeParse(Object.fromEntries([...fd].filter(([k]) => k !== 'avatar')));
  if (!p.success) return { error: t.common.error };
  const sb = await supabaseServer();
  let avatar_path: string | undefined;
  const file = fd.get('avatar');
  if (file instanceof Blob && file.size > 0) {
    try {
      const out = await processPhoto(Buffer.from(await file.arrayBuffer()));
      avatar_path = `avatars/${me.userId}.jpg`;
      const { error } = await sb.storage.from('photos').upload(avatar_path, out.thumb, { contentType: 'image/jpeg', upsert: true });
      if (error) return { error: t.photos.errors.upload };
    } catch { return { error: t.photos.errors.bad_type }; }
  }
  const { error } = await sb.from('profiles').update({
    full_name: p.data.full_name, nickname: p.data.nickname, bike_model: p.data.bike_model, phone: p.data.phone || null,
    photo_consent: !!p.data.photo_consent, email_notifications: !!p.data.email_notifications, ...(avatar_path ? { avatar_path } : {}),
  }).eq('id', me.userId);
  if (error) return { error: t.common.error };
  revalidatePath('/', 'layout');
  return { ok: t.common.saved };
}

export async function deleteAccount(_: State, fd: FormData): Promise<State> {
  const me = await assertMember();
  if (fd.get('confirm') !== 'ELIMINA') return { error: t.profile.deleteConfirm };
  const admin = supabaseAdmin();
  // her photos and avatar files, then the auth user (cascades to profile, signups, photo rows)
  const { data: photos } = await admin.from('photos').select('path,thumb_path,event_id').eq('user_id', me.userId);
  const files = (photos ?? []).flatMap(p => [p.path, p.thumb_path]);
  if (me.profile.avatar_path) files.push(me.profile.avatar_path);
  if (files.length) await admin.storage.from('photos').remove(files);
  // free her seats first so the waiting list moves up
  const { data: active } = await admin.from('signups').select('event_id').eq('user_id', me.userId).eq('status', 'confirmed');
  await admin.from('signups').update({ status: 'cancelled' }).eq('user_id', me.userId);
  for (const s of active ?? []) await admin.rpc('promote_waitlist', { p_event: s.event_id });
  await admin.auth.admin.deleteUser(me.userId);
  const sb = await supabaseServer(); await sb.auth.signOut();
  redirect('/accedi');
}
