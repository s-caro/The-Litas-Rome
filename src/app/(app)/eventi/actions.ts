'use server';
/** Member actions on events: sign up (+1, lunch), change, cancel, delete own photo. */
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { assertMember } from '@/lib/auth';
import { supabaseServer } from '@/lib/supabase/server';
import { notifyUsers } from '@/lib/server/notify';
import { t } from '@messages/it';

type State = { ok?: string; error?: string } | undefined;
const errText = (msg: string) => {
  const key = Object.keys(t.signup.errors).find(k => msg.includes(k)) as keyof typeof t.signup.errors | undefined;
  return key ? t.signup.errors[key] : t.common.error;
};

export async function signup(_: State, fd: FormData): Promise<State> {
  let me;
  try { me = await assertMember(); } catch { return { error: t.signup.errors.not_allowed }; }
  const p = z.object({
    event_id: z.uuid(), plus_one: z.literal('on').optional(), guest_name: z.string().trim().max(80).optional(),
    lunch: z.literal('on').optional(), guest_lunch: z.literal('on').optional(), notes: z.string().trim().max(300).optional(),
  }).safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: t.common.error };
  const d = p.data;
  const guest = d.plus_one ? (d.guest_name || 'Ospite') : null;
  const sb = await supabaseServer();
  const before = await waitlistIds(d.event_id);
  const { data, error } = await sb.rpc('upsert_signup', { p_event: d.event_id, p_guest_name: guest, p_lunch: !!d.lunch, p_guest_lunch: !!d.guest_lunch, p_notes: d.notes ?? '' });
  if (error) return { error: errText(error.message) };
  // removing a guest may have promoted someone: notify
  const after = new Set(await waitlistIds(d.event_id));
  const promoted = before.filter(u => !after.has(u) && u !== me.userId);
  if (promoted.length) {
    const { data: ev } = await sb.from('events').select('id,title,starts_at').eq('id', d.event_id).single();
    if (ev) await notifyUsers('promoted', promoted, ev);
  }
  revalidatePath(`/eventi/${d.event_id}`); revalidatePath('/');
  return { ok: data === 'waitlist' ? t.signup.waitlisted : t.signup.confirmed };
}

export async function cancelSignup(_: State, fd: FormData): Promise<State> {
  try { await assertMember(); } catch { return { error: t.signup.errors.not_allowed }; }
  const id = z.uuid().safeParse(fd.get('event_id'));
  if (!id.success) return { error: t.common.error };
  const sb = await supabaseServer();
  const { data: promoted, error } = await sb.rpc('cancel_signup', { p_event: id.data });
  if (error) return { error: errText(error.message) };
  if (Array.isArray(promoted) && promoted.length) {
    const { data: ev } = await sb.from('events').select('id,title,starts_at').eq('id', id.data).single();
    if (ev) await notifyUsers('promoted', promoted as string[], ev);
  }
  revalidatePath(`/eventi/${id.data}`); revalidatePath('/');
  return { ok: t.signup.cancelled };
}

/** Who is on the waiting list (via the participants view, readable by members). */
async function waitlistIds(eventId: string): Promise<string[]> {
  const sb = await supabaseServer();
  const { data } = await sb.from('participants').select('user_id').eq('event_id', eventId).eq('status', 'waitlist');
  return (data ?? []).map(r => r.user_id as string);
}

export async function deletePhoto(photoId: string) {
  await assertMember();
  const sb = await supabaseServer();
  // RLS: a member can only see+delete her own photos; founders any
  const { data } = await sb.from('photos').delete().eq('id', z.uuid().parse(photoId)).select('event_id,path,thumb_path').maybeSingle();
  if (!data) return { error: t.signup.errors.not_allowed };
  await sb.storage.from('photos').remove([data.path, data.thumb_path]);
  revalidatePath(`/eventi/${data.event_id}`); revalidatePath('/foto');
  return { ok: true };
}
