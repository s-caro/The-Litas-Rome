/** Read queries. They run with the member's session, so Row Level Security applies. */
import 'server-only';
import { supabaseServer } from './supabase/server';
import type { EventRow, Participant, PhotoRow, Stop } from './types';

export type CalEvent = Pick<EventRow, 'id' | 'type' | 'status' | 'title' | 'starts_at' | 'place' | 'meeting_point' | 'is_example' | 'max_participants'> & { stopKinds?: string[]; count?: number };

export async function listEvents(opts: { fromIso?: string; toIso?: string; includeDrafts?: boolean } = {}): Promise<CalEvent[]> {
  const sb = await supabaseServer();
  let q = sb.from('events').select('id,type,status,title,starts_at,place,meeting_point,is_example,max_participants,event_stops(kind,position)').order('starts_at');
  if (opts.fromIso) q = q.gte('starts_at', opts.fromIso);
  if (opts.toIso) q = q.lt('starts_at', opts.toIso);
  if (!opts.includeDrafts) q = q.neq('status', 'draft');
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []).map(({ event_stops, ...e }) => ({
    ...(e as CalEvent),
    stopKinds: (event_stops as { kind: string; position: number }[] | null ?? []).sort((a, b) => a.position - b.position).map(s => s.kind).filter(k => k !== 'start' && k !== 'finish' && k !== 'pass'),
  }));
}

export async function getEvent(id: string) {
  const sb = await supabaseServer();
  const { data: ev } = await sb.from('events').select('*').eq('id', id).maybeSingle();
  if (!ev) return null;
  const [{ data: stops }, { data: people }, { data: photos }] = await Promise.all([
    sb.from('event_stops').select('*').eq('event_id', id).order('position'),
    sb.from('participants').select('*').eq('event_id', id).order('created_at'),
    sb.from('photos').select('*').eq('event_id', id).order('created_at'),
  ]);
  return {
    event: ev as EventRow,
    stops: (stops ?? []).map(s => ({ ...s, placeId: s.place_id })) as (Stop & { place_id: string | null })[],
    participants: (people ?? []) as Participant[],
    photos: (photos ?? []) as PhotoRow[],
  };
}

/** Signed (temporary) URLs for private photos. */
export async function signPhotos<T extends { path: string; thumb_path: string }>(photos: T[], expires = 3600) {
  if (!photos.length) return [] as (T & { url: string; thumb: string })[];
  const sb = await supabaseServer();
  const paths = photos.flatMap(p => [p.path, p.thumb_path]);
  const { data } = await sb.storage.from('photos').createSignedUrls(paths, expires);
  const map = new Map((data ?? []).map(d => [d.path, d.signedUrl]));
  return photos.map(p => ({ ...p, url: map.get(p.path) ?? '', thumb: map.get(p.thumb_path) ?? '' }));
}

export async function signOne(path: string | null | undefined, expires = 3600) {
  if (!path) return null;
  const sb = await supabaseServer();
  const { data } = await sb.storage.from('photos').createSignedUrl(path, expires);
  return data?.signedUrl ?? null;
}

export async function mySignups(userId: string) {
  const sb = await supabaseServer();
  const { data } = await sb.from('signups').select('*, events(id,type,status,title,starts_at,place,meeting_point)').eq('user_id', userId).neq('status', 'cancelled');
  return (data ?? []) as (Record<string, unknown> & { status: string; guest_name: string | null; lunch: boolean; event_id: string; events: CalEvent })[];
}
