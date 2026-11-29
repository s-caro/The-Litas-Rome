/**
 * Year archive: which events belong to a year (in Rome time) and the
 * year summary (events, total km, participants, most active Litas,
 * most loved stops).
 */
import { yearInZone, monthInZone } from './dates';
import type { EventRow, StopKind } from './types';

type ArchEvent = Pick<EventRow, 'id' | 'type' | 'status' | 'starts_at' | 'distance_m'>;
type ArchSignup = { event_id: string; user_id: string; status: string; guest_name: string | null; name: string };
type ArchStop = { event_id: string; name: string; kind: StopKind };

/** Events shown in a year's archive: published or completed (drafts and cancelled excluded). */
export function eventsOfYear<T extends ArchEvent>(events: T[], year: number, timeZone?: string): T[] {
  return events
    .filter(e => (e.status === 'published' || e.status === 'completed') && yearInZone(e.starts_at, timeZone) === year)
    .sort((a, b) => +new Date(a.starts_at) - +new Date(b.starts_at));
}

/** Years that have at least one visible event, newest first, always including the current year. */
export function archiveYears(events: ArchEvent[], now: Date, firstYear: number, timeZone?: string): number[] {
  const set = new Set<number>([yearInZone(now, timeZone)]);
  for (const e of events) if (e.status === 'published' || e.status === 'completed') set.add(yearInZone(e.starts_at, timeZone));
  return [...set].filter(y => y >= firstYear).sort((a, b) => b - a);
}

export interface YearSummary {
  events: number; rides: number; aperilitas: number; totalKm: number;
  participants: number;           // total presences (members + guests)
  uniqueMembers: number;
  mostActive: { name: string; count: number }[];
  topStops: { name: string; kind: StopKind; count: number }[];
  byMonth: { rides: number; aperilitas: number }[];
}

/** Only events that already happened count for km and participation. */
export function yearSummary(events: ArchEvent[], signups: ArchSignup[], stops: ArchStop[], year: number, now: Date, timeZone?: string): YearSummary {
  const evs = eventsOfYear(events, year, timeZone);
  const past = new Set(evs.filter(e => new Date(e.starts_at) <= now).map(e => e.id));
  const pastRides = evs.filter(e => past.has(e.id) && e.type === 'ride');
  const conf = signups.filter(s => past.has(s.event_id) && s.status === 'confirmed');

  const perMember = new Map<string, { name: string; count: number }>();
  for (const s of conf) {
    const m = perMember.get(s.user_id) ?? { name: s.name, count: 0 };
    m.count++; perMember.set(s.user_id, m);
  }
  const rideIds = new Set(pastRides.map(e => e.id));
  const stopCount = new Map<string, { name: string; kind: StopKind; count: number }>();
  for (const st of stops) {
    if (!rideIds.has(st.event_id) || st.kind === 'start' || st.kind === 'finish' || st.kind === 'pass') continue;
    const key = st.name.trim().toLowerCase();
    const c = stopCount.get(key) ?? { name: st.name.trim(), kind: st.kind, count: 0 };
    c.count++; stopCount.set(key, c);
  }
  const byMonth = Array.from({ length: 12 }, () => ({ rides: 0, aperilitas: 0 }));
  for (const e of evs) byMonth[monthInZone(e.starts_at, timeZone)][e.type === 'ride' ? 'rides' : 'aperilitas']++;

  return {
    events: evs.length,
    rides: evs.filter(e => e.type === 'ride').length,
    aperilitas: evs.filter(e => e.type === 'aperilitas').length,
    totalKm: Math.round(pastRides.reduce((a, e) => a + (e.distance_m ?? 0), 0) / 1000),
    participants: conf.reduce((a, s) => a + 1 + (s.guest_name ? 1 : 0), 0),
    uniqueMembers: perMember.size,
    mostActive: [...perMember.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).slice(0, 5),
    topStops: [...stopCount.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).slice(0, 5),
    byMonth,
  };
}
