'use server';
/**
 * Founder actions. EVERY action re-checks the role on the server (assertFounder),
 * validates input with zod, and the database RLS enforces the same rules again.
 */
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { randomBytes } from 'node:crypto';
import { assertFounder, ForbiddenError } from '@/lib/auth';
import { supabaseServer } from '@/lib/supabase/server';
import { notifyUsers } from '@/lib/server/notify';
import { zonedToUtc } from '@/lib/dates';
import { site } from '../../../../config/site';
import { t } from '@messages/it';

const placeSchema = z.object({
  name: z.string().trim().min(1).max(160), address: z.string().trim().max(300).optional().default(''),
  lat: z.number().min(-90).max(90).nullable().optional(), lng: z.number().min(-180).max(180).nullable().optional(), placeId: z.string().max(300).nullable().optional(),
});
const stopSchema = placeSchema.extend({
  position: z.number().int().min(0).max(40), kind: z.enum(['start', 'pass', 'coffee', 'photo', 'lunch', 'finish']),
  time: z.string().regex(/^[0-2]\d:[0-5]\d$/).nullable().optional(), note: z.string().trim().max(300).optional().default(''),
});
const eventSchema = z.object({
  type: z.enum(['ride', 'aperilitas']), status: z.enum(['draft', 'published']),
  title: z.string().trim().min(2, t.form.errors.title).max(120),
  description: z.string().trim().max(4000).default(''),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, t.form.errors.date), time: z.string().regex(/^[0-2]\d:[0-5]\d$/, t.form.errors.date),
  place: placeSchema.nullable().optional(), meeting_point: z.string().trim().max(160).default(''),
  difficulty: z.enum(site.difficulties).nullable().optional(),
  max_participants: z.number().int().min(1).max(500).nullable().optional(),
  deadline_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  avoid_highways: z.boolean().default(false),
  distance_m: z.number().int().min(0).max(5_000_000).nullable().optional(), duration_s: z.number().int().min(0).max(1_000_000).nullable().optional(),
  route_path: z.array(z.tuple([z.number(), z.number()])).max(1000).nullable().optional(),
  stops: z.array(stopSchema).max(27).default([]), // Routes API: max 25 intermediates
});
export type EventInput = z.input<typeof eventSchema> & { date: string; time: string; status: 'draft' | 'published'; title: string; description: string; meeting_point: string; avoid_highways: boolean; type: 'ride' | 'aperilitas' };

type Result = { id?: string; error?: string; field?: string };

export async function saveEvent(id: string | null, input: EventInput): Promise<Result> {
  try { await assertFounder(); } catch { return { error: t.signup.errors.not_allowed }; }
  const p = eventSchema.safeParse(input);
  if (!p.success) { const i = p.error.issues[0]; return { error: i?.message ?? t.common.error, field: String(i?.path[0] ?? '') }; }
  const d = p.data;
  if (d.type === 'aperilitas' && d.status === 'published' && !d.place?.name) return { error: t.form.errors.place, field: 'place' };
  if (d.type === 'ride' && d.status === 'published' && d.stops.filter(s => s.name).length < 2) return { error: t.form.needTwoStops, field: 'stops' };
  const starts_at = zonedToUtc(d.date, d.time);
  const signup_deadline = d.deadline_date ? zonedToUtc(d.deadline_date, '23:59') : null;
  if (signup_deadline && signup_deadline > starts_at) return { error: t.form.errors.deadline, field: 'deadline' };

  const sb = await supabaseServer();
  const row = {
    type: d.type, status: d.status, title: d.title, description: d.description, starts_at, place: d.place ?? null,
    meeting_point: d.meeting_point, difficulty: d.type === 'ride' ? d.difficulty ?? null : null, max_participants: d.max_participants ?? null,
    signup_deadline, avoid_highways: d.avoid_highways, distance_m: d.distance_m ?? null, duration_s: d.duration_s ?? null, route_path: d.route_path ?? null,
  };
  let wasPublished = false;
  if (id) {
    const { data: old } = await sb.from('events').select('status').eq('id', id).single();
    wasPublished = old?.status === 'published';
    const { error } = await sb.from('events').update(row).eq('id', id);
    if (error) return { error: t.common.error };
  } else {
    const { data, error } = await sb.from('events').insert(row).select('id').single();
    if (error || !data) return { error: t.common.error };
    id = data.id as string;
  }
  if (d.type === 'ride') {
    await sb.from('event_stops').delete().eq('event_id', id);
    const stops = d.stops.filter(s => s.name).map((s, i) => ({ event_id: id, position: i, kind: s.kind, name: s.name, address: s.address, lat: s.lat ?? null, lng: s.lng ?? null, place_id: s.placeId ?? null, time: s.time ?? null, note: s.note }));
    if (stops.length) { const { error } = await sb.from('event_stops').insert(stops); if (error) return { error: t.common.error }; }
  }
  if (d.status === 'published' && !wasPublished) await notifyUsers('newEvent', 'all-active', { id: id!, title: d.title, starts_at });
  revalidatePath('/', 'layout');
  return { id: id! };
}

export async function setEventStatus(id: string, status: 'draft' | 'published' | 'cancelled' | 'completed') {
  await assertFounder();
  z.uuid().parse(id);
  const sb = await supabaseServer();
  const { data: ev } = await sb.from('events').update({ status }).eq('id', id).select('id,title,starts_at').single();
  if (ev && status === 'cancelled') {
    const { data: s } = await sb.from('signups').select('user_id').eq('event_id', id).neq('status', 'cancelled');
    await notifyUsers('cancelled', (s ?? []).map(x => x.user_id), ev);
  }
  revalidatePath('/', 'layout');
}

export async function deleteEvent(id: string) {
  await assertFounder();
  z.uuid().parse(id);
  const sb = await supabaseServer();
  const { data: photos } = await sb.from('photos').select('path,thumb_path').eq('event_id', id);
  if (photos?.length) await sb.storage.from('photos').remove(photos.flatMap(p => [p.path, p.thumb_path]));
  await sb.from('events').delete().eq('id', id);
  revalidatePath('/', 'layout');
}

export async function removeSignup(signupId: string, eventId: string) {
  await assertFounder();
  const sb = await supabaseServer();
  const { data: promoted } = await sb.rpc('founder_remove_signup', { p_signup: z.uuid().parse(signupId) });
  const { data: ev } = await sb.from('events').select('id,title,starts_at').eq('id', eventId).single();
  if (ev && Array.isArray(promoted) && promoted.length) await notifyUsers('promoted', promoted as string[], ev);
  revalidatePath(`/eventi/${eventId}`);
  revalidatePath(`/admin/eventi/${eventId}/iscritte`);
}

export async function setCover(eventId: string, photoId: string) {
  await assertFounder();
  const sb = await supabaseServer();
  await sb.from('events').update({ cover_photo_id: z.uuid().parse(photoId) }).eq('id', z.uuid().parse(eventId));
  revalidatePath(`/eventi/${eventId}`);
}

/* ---------- members ---------- */
export async function setMember(userId: string, change: 'approve' | 'promote' | 'demote' | 'deactivate' | 'reactivate') {
  const me = await assertFounder();
  z.uuid().parse(userId);
  if (userId === me.userId) throw new ForbiddenError();
  const sb = await supabaseServer();
  const patch = { approve: { status: 'active' }, reactivate: { status: 'active' }, deactivate: { status: 'disabled' }, promote: { role: 'founder' }, demote: { role: 'member' } }[change];
  const { error } = await sb.from('profiles').update(patch).eq('id', userId);
  if (error) throw new Error(error.message);
  if (change === 'approve') await notifyUsers('approved', [userId]);
  revalidatePath('/admin/socie');
}

/* ---------- invites ---------- */
export async function createInvite(_: unknown, fd: FormData): Promise<{ ok?: string; error?: string }> {
  const me = await assertFounder();
  const p = z.object({ max_uses: z.coerce.number().int().min(1).max(200), expires: z.string().optional(), note: z.string().max(80).optional() })
    .safeParse({ max_uses: fd.get('max_uses') || 1, expires: fd.get('expires') || undefined, note: fd.get('note') || '' });
  if (!p.success) return { error: t.common.error };
  // unambiguous characters, easy to type on a phone
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const code = 'LITAS-' + [...randomBytes(6)].map(b => alphabet[b % alphabet.length]).join('');
  const sb = await supabaseServer();
  const { error } = await sb.from('invites').insert({ code, max_uses: p.data.max_uses, note: p.data.note ?? '', expires_at: p.data.expires ? zonedToUtc(p.data.expires, '23:59') : null, created_by: me.userId });
  if (error) return { error: t.common.error };
  revalidatePath('/admin/socie');
  return { ok: code };
}

export async function deleteInvite(code: string) {
  await assertFounder();
  const sb = await supabaseServer();
  await sb.from('invites').delete().eq('code', code);
  revalidatePath('/admin/socie');
}
