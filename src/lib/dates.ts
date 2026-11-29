/** Date helpers that always use the group's time zone (config/site.ts). */
import { site } from '../../config/site';

const tz = site.timeZone, loc = site.locale;

/** Year of a date as seen in Rome (an event at 00:30 on 1 Jan Rome time belongs to the new year). */
export function yearInZone(d: Date | string, timeZone: string = tz): number {
  return Number(new Intl.DateTimeFormat('en', { timeZone, year: 'numeric' }).format(new Date(d)));
}
export function monthInZone(d: Date | string, timeZone: string = tz): number {
  return Number(new Intl.DateTimeFormat('en', { timeZone, month: 'numeric' }).format(new Date(d))) - 1;
}
/** YYYY-MM-DD in the group's time zone. */
export function dayKey(d: Date | string, timeZone: string = tz): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(d));
}
export const fmtDate = (d: Date | string, o: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' }) =>
  new Intl.DateTimeFormat(loc, { timeZone: tz, ...o }).format(new Date(d));
export const fmtTime = (d: Date | string) => new Intl.DateTimeFormat(loc, { timeZone: tz, hour: '2-digit', minute: '2-digit' }).format(new Date(d));
export const fmtShort = (d: Date | string) => new Intl.DateTimeFormat(loc, { timeZone: tz, day: 'numeric', month: 'short' }).format(new Date(d));

/** Convert a local Rome date + time ("2026-12-13", "09:00") to a UTC ISO string. */
export function zonedToUtc(date: string, time: string, timeZone: string = tz): string {
  const [y, m, d] = date.split('-').map(Number); const [hh, mm] = time.split(':').map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  // offset of the zone at that moment
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
    .formatToParts(new Date(guess)).reduce<Record<string, string>>((a, p) => (a[p.type] = p.value, a), {});
  const asZone = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute);
  return new Date(guess - (asZone - guess)).toISOString();
}
/** Inverse: UTC ISO -> { date: 'YYYY-MM-DD', time: 'HH:MM' } in Rome. */
export function utcToZoned(iso: string, timeZone: string = tz) {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
    .formatToParts(new Date(iso)).reduce<Record<string, string>>((a, x) => (a[x.type] = x.value, a), {});
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}
export function fmtDuration(seconds: number | null | undefined): string {
  if (!seconds) return '–';
  const m = Math.round(seconds / 60);
  return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min`;
}
export const fmtKm = (m: number | null | undefined) => (m ? `${Math.round(m / 1000)} km` : '–');
