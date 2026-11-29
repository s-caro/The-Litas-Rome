/**
 * Import REAL past events into the archive from a JSON file (e.g. copied from the WhatsApp group).
 *   npm run archivio -- data/archivio-2026.json          -> creates/updates those events (safe to run again)
 *   npm run archivio:remove -- data/archivio-2026.json   -> deletes those events, then any placeholder account left without events
 *
 * Keep the JSON out of Git (data/*.json is ignored): it holds members' names and the repo may be public.
 * Format: see data/archivio.esempio.json.
 *
 * Each person in the file gets a placeholder account <key>@storico.litas, with no usable password, no emails
 * sent to it, and no photo consent, so that the archive can show who came. Real members keep their own accounts.
 */
import { readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { admin } from './_env';

const DOMAIN = '@storico.litas';
const sb = admin();

const Stop = z.object({ kind: z.enum(['start', 'pass', 'coffee', 'photo', 'lunch', 'finish']), name: z.string().min(1).max(160), address: z.string().max(300).default(''),
  lat: z.number().nullable().optional(), lng: z.number().nullable().optional(), time: z.string().regex(/^[0-2]\d:[0-5]\d$/).optional(), note: z.string().max(300).default('') });
const Place = z.object({ name: z.string(), address: z.string().default(''), lat: z.number().nullable(), lng: z.number().nullable(), placeId: z.string().nullable().default(null) });
const Signup = z.object({ who: z.string(), guest: z.string().min(1).max(80).optional(), lunch: z.boolean().default(false), guest_lunch: z.boolean().default(false), notes: z.string().max(300).default('') });
const Event = z.object({ id: z.uuid(), type: z.enum(['ride', 'aperilitas']), title: z.string().min(2).max(120), starts_at: z.iso.datetime({ offset: true }),
  description: z.string().max(4000).default(''), place: Place.optional(), meeting_point: z.string().default(''), difficulty: z.enum(['tranquilla', 'media', 'sportiva']).optional(),
  avoid_highways: z.boolean().default(false), signup_deadline: z.iso.datetime({ offset: true }).optional(), status: z.enum(['completed', 'published']).default('completed'),
  stops: z.array(Stop).default([]), signups: z.array(Signup).default([]) });
const File = z.object({ people: z.array(z.object({ key: z.string().regex(/^[a-z0-9-]+$/), name: z.string().min(1).max(40), emoji: z.string().optional() })), events: z.array(Event) });

const path = process.argv.slice(2).find(a => !a.startsWith('--'));
if (!path) { console.error('Uso: npm run archivio -- data/archivio-2026.json'); process.exit(1); }
const data = File.parse(JSON.parse(readFileSync(path, 'utf8')));

const hav = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => { const R = 6371e3, r = (x: number) => x * Math.PI / 180; const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
/** Rough estimate (straight lines x 1.35, 45 km/h) until a founder opens the ride in the builder and saves it with the real route. */
function routeStats(stops: z.infer<typeof Stop>[]) {
  const pts = stops.filter(s => s.lat != null && s.lng != null) as { lat: number; lng: number }[];
  if (pts.length < 2) return {};
  let m = 0; for (let i = 1; i < pts.length; i++) m += hav(pts[i - 1], pts[i]);
  return { distance_m: Math.round(m * 1.35), duration_s: Math.round(m * 1.35 / 1000 / 45 * 3600) };
}

async function placeholders() {
  const all = new Map<string, string>();
  for (let page = 1; ; page++) {
    const { data: res, error } = await sb.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    for (const u of res.users) if (u.email?.endsWith(DOMAIN)) all.set(u.email, u.id);
    if (res.users.length < 1000) return all;
  }
}

async function removeEvents() {
  const ids = data.events.map(e => e.id);
  const { data: ph } = await sb.from('photos').select('path,thumb_path').in('event_id', ids);
  if (ph?.length) await sb.storage.from('photos').remove(ph.flatMap(p => [p.path, p.thumb_path]));
  const { error } = await sb.from('events').delete().in('id', ids);
  if (error) throw error;
  return ids.length;
}

async function remove() {
  const n = await removeEvents();
  let gone = 0;
  for (const [, id] of await placeholders()) {
    const { count } = await sb.from('signups').select('id', { count: 'exact', head: true }).eq('user_id', id);
    if (!count) { await sb.auth.admin.deleteUser(id); gone++; }
  }
  console.log(`✓ Tolti ${n} eventi d'archivio e ${gone} account segnaposto ${DOMAIN}`);
}

async function run() {
  const existing = await placeholders();
  const ids: Record<string, string> = {};
  for (const p of data.people) {
    const email = `${p.key}${DOMAIN}`;
    let id = existing.get(email);
    if (!id) {
      const { data: u, error } = await sb.auth.admin.createUser({ email, password: randomBytes(24).toString('base64url'), email_confirm: true, user_metadata: { full_name: p.name } });
      if (error) throw error;
      id = u.user.id;
    }
    ids[p.key] = id;
    const { error } = await sb.from('profiles').update({ full_name: p.name, nickname: p.emoji ? `${p.emoji} ${p.name}` : p.name, status: 'active', role: 'member', email_notifications: false, photo_consent: false }).eq('id', id);
    if (error) throw error;
  }
  await removeEvents(); // re-import = replace, so the file is the source of truth
  for (const e of data.events) {
    const { stops, signups, ...row } = e;
    const { error } = await sb.from('events').insert({ ...row, place: row.place ?? null, difficulty: row.difficulty ?? null, signup_deadline: row.signup_deadline ?? null, is_example: false, ...routeStats(stops) });
    if (error) throw new Error(`${e.title}: ${error.message}`);
    if (stops.length) {
      const { error: se } = await sb.from('event_stops').insert(stops.map((s, i) => ({ event_id: e.id, position: i, kind: s.kind, name: s.name, address: s.address, lat: s.lat ?? null, lng: s.lng ?? null, time: s.time ?? null, note: s.note })));
      if (se) throw new Error(`${e.title} tappe: ${se.message}`);
    }
    for (const s of signups) {
      if (!ids[s.who]) throw new Error(`${e.title}: "${s.who}" non è nella lista people`);
      const { error: ue } = await sb.from('signups').insert({ event_id: e.id, user_id: ids[s.who], status: 'confirmed', guest_name: s.guest ?? null,
        lunch: e.type === 'ride' && s.lunch, guest_lunch: e.type === 'ride' && !!s.guest && s.guest_lunch, notes: s.notes });
      if (ue) throw new Error(`${e.title} iscrizione ${s.who}: ${ue.message}`);
    }
    console.log(`  ${e.starts_at.slice(0, 10)}  ${e.title}  (${signups.length} iscritte)`);
  }
  console.log(`✓ Archivio: ${data.events.length} eventi, ${data.people.length} persone. Per toglierli: npm run archivio:remove -- ${path}`);
}

(process.argv.includes('--remove') ? remove() : run()).catch(e => { console.error(e.message ?? e); process.exit(1); });
