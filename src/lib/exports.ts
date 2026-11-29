/** Calendar (.ics), GPX and CSV exports. Pure functions, no dependencies. */
import type { EventRow, Participant, Stop } from './types';

const icsEsc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, m => '\\' + m);
const icsDate = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
/** Fold lines at 75 octets as RFC 5545 asks. */
const fold = (line: string) => line.match(/.{1,74}/gu)!.join('\r\n ');

export function eventIcs(e: Pick<EventRow, 'id' | 'title' | 'description' | 'starts_at' | 'type' | 'place' | 'meeting_point' | 'duration_s'>, url: string, now = new Date()): string {
  const start = new Date(e.starts_at);
  const hours = e.type === 'ride' ? Math.max(3, Math.ceil((e.duration_s ?? 0) / 3600) + 2) : 3;
  const end = new Date(start.getTime() + hours * 3600e3);
  const where = e.type === 'ride' ? e.meeting_point : [e.place?.name, e.place?.address].filter(Boolean).join(', ');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Litas Rome//IT', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT', `UID:${e.id}@litas-rome`, `DTSTAMP:${icsDate(now)}`, `DTSTART:${icsDate(start)}`, `DTEND:${icsDate(end)}`,
    `SUMMARY:${icsEsc(e.title)}`, `DESCRIPTION:${icsEsc((e.description ? e.description + '\n\n' : '') + url)}`,
    where ? `LOCATION:${icsEsc(where)}` : '', `URL:${url}`,
    'BEGIN:VALARM', 'TRIGGER:-PT12H', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(e.title)}`, 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].filter(Boolean).map(fold).join('\r\n') + '\r\n';
}

const xml = (s: string) => s.replace(/[<>&'"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]!));
const KIND_IT: Record<string, string> = { start: 'Partenza', pass: 'Passaggio', coffee: 'Sosta caffè', photo: 'Sosta foto', lunch: 'Sosta pranzo', finish: 'Arrivo' };

/** GPX 1.1 with the stops as waypoints and the route (stops, or the detailed path when saved). */
export function rideGpx(title: string, stops: Stop[], path?: [number, number][] | null): string {
  const pts = [...stops].sort((a, b) => a.position - b.position).filter(s => s.lat != null && s.lng != null);
  const wpts = pts.map(s => `  <wpt lat="${s.lat}" lon="${s.lng}"><name>${xml(s.name)}</name><desc>${xml(KIND_IT[s.kind] + (s.note ? ' - ' + s.note : ''))}</desc><type>${s.kind}</type></wpt>`);
  const rtepts = pts.map(s => `    <rtept lat="${s.lat}" lon="${s.lng}"><name>${xml(s.name)}</name></rtept>`);
  const trk = path && path.length > 1 ? [`  <trk><name>${xml(title)}</name><trkseg>`, ...path.map(([la, lo]) => `    <trkpt lat="${la}" lon="${lo}"/>`), '  </trkseg></trk>'] : [];
  return ['<?xml version="1.0" encoding="UTF-8"?>',
    '<gpx version="1.1" creator="Litas Rome" xmlns="http://www.topografix.com/GPX/1/1">',
    `  <metadata><name>${xml(title)}</name></metadata>`, ...wpts, `  <rte><name>${xml(title)}</name>`, ...rtepts, '  </rte>', ...trk, '</gpx>', ''].join('\n');
}

/** CSV safe for Excel: quotes, and neutralises formulas (=, +, -, @) to prevent CSV injection. */
export function csvCell(v: unknown): string {
  let s = v == null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",;\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function participantsCsv(rows: Participant[]): string {
  const head = ['Stato', 'Nome', 'Soprannome', 'Moto', 'Ospite', 'Pranzo', 'Pranzo ospite', 'Note'];
  const body = rows.map(r => [r.status === 'confirmed' ? 'Confermata' : 'In attesa', r.full_name, r.nickname, r.bike_model, r.guest_name ?? '',
    r.lunch ? 'sì' : 'no', r.guest_name ? (r.guest_lunch ? 'sì' : 'no') : '', r.notes]);
  // BOM so that Excel opens accents correctly; ';' is the separator Excel expects in Italy
  return '\uFEFF' + [head, ...body].map(r => r.map(csvCell).join(';')).join('\r\n') + '\r\n';
}

export function totals(rows: Pick<Participant, 'status' | 'guest_name' | 'lunch' | 'guest_lunch'>[]) {
  const c = rows.filter(r => r.status === 'confirmed');
  const guests = c.filter(r => r.guest_name).length;
  return {
    members: c.length, guests, total: c.length + guests,
    lunch: c.filter(r => r.lunch).length + c.filter(r => r.guest_name && r.guest_lunch).length,
    waitlist: rows.filter(r => r.status === 'waitlist').length,
  };
}
