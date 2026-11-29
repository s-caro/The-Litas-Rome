/**
 * EXAMPLE data, clearly marked and easy to remove.
 *   npm run seed          -> creates example accounts (@esempio.litas) and events (is_example = true)
 *   npm run seed:remove   -> deletes them all, with their signups and photos
 * Example accounts password: EsempioLitas2026!
 */
import sharp from 'sharp';
import { randomUUID } from 'node:crypto';
import { admin } from './_env';

const DOMAIN = '@esempio.litas';
const PASSWORD = 'EsempioLitas2026!';
const sb = admin();

const PEOPLE = [
  { key: 'founder', email: `fondatrice${DOMAIN}`, full_name: 'Giulia Rossi', nickname: 'Giuly', bike: 'Triumph Bonneville T100', role: 'founder' },
  { key: 'a', email: `marta${DOMAIN}`, full_name: 'Marta Bianchi', nickname: 'Marty', bike: 'Royal Enfield Interceptor 650', role: 'member' },
  { key: 'b', email: `chiara${DOMAIN}`, full_name: 'Chiara Esposito', nickname: 'Kiki', bike: 'Ducati Scrambler Icon', role: 'member' },
  { key: 'c', email: `sara${DOMAIN}`, full_name: 'Sara Romano', nickname: '', bike: 'Honda Rebel 500', role: 'member' },
  { key: 'd', email: `bea${DOMAIN}`, full_name: 'Beatrice Conti', nickname: 'Bea', bike: 'Moto Guzzi V7', role: 'member' },
  { key: 'e', email: `elena${DOMAIN}`, full_name: 'Elena Ricci', nickname: 'Ele', bike: 'BMW R nineT', role: 'member' },
];

type S = { kind: string; name: string; lat: number; lng: number; time?: string; note?: string };
const day = (offsetDays: number, hh: number, mm = 0) => {
  const d = new Date(); d.setUTCDate(d.getUTCDate() + offsetDays); d.setUTCHours(hh - 1, mm, 0, 0); // ~Rome time in winter
  return d.toISOString();
};
const hav = (a: S, b: S) => { const R = 6371e3, r = (x: number) => x * Math.PI / 180; const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const routeStats = (s: S[]) => { let m = 0; for (let i = 1; i < s.length; i++) m += hav(s[i - 1], s[i]); return { distance_m: Math.round(m * 1.35), duration_s: Math.round((m * 1.35) / 1000 / 45 * 3600) }; };

const CASTELLI: S[] = [
  { kind: 'start', name: 'Piazzale Ostiense (Piramide)', lat: 41.8763, lng: 12.481, time: '09:00', note: 'Pieno fatto, si parte puntuali' },
  { kind: 'coffee', name: 'Frascati, Piazza Marconi', lat: 41.809, lng: 12.68, time: '09:45', note: 'Caffè e cornetto' },
  { kind: 'pass', name: 'Rocca di Papa', lat: 41.7613, lng: 12.7096 },
  { kind: 'photo', name: 'Monte Cavo, belvedere', lat: 41.751, lng: 12.711, time: '10:40', note: 'Foto di gruppo sul lago' },
  { kind: 'photo', name: 'Nemi, belvedere sul lago', lat: 41.7206, lng: 12.7189 },
  { kind: 'lunch', name: 'Ariccia, fraschette', lat: 41.72, lng: 12.672, time: '12:30', note: 'Porchetta! Prenotato' },
  { kind: 'coffee', name: 'Castel Gandolfo, piazza', lat: 41.747, lng: 12.651, time: '14:30' },
  { kind: 'finish', name: 'EUR, Laghetto', lat: 41.8325, lng: 12.4691, time: '15:30' },
];
const BRACCIANO: S[] = [
  { kind: 'start', name: 'Piazzale Flaminio', lat: 41.9115, lng: 12.4763, time: '09:00' },
  { kind: 'coffee', name: 'Anguillara Sabazia, lungolago', lat: 42.093, lng: 12.27, time: '10:00' },
  { kind: 'photo', name: 'Castello di Bracciano', lat: 42.1036, lng: 12.1758, time: '10:45', note: 'Foto col castello' },
  { kind: 'pass', name: 'Trevignano Romano', lat: 42.156, lng: 12.244 },
  { kind: 'lunch', name: 'Calcata vecchia', lat: 42.219, lng: 12.426, time: '12:45', note: 'Trattoria nel borgo' },
  { kind: 'finish', name: 'Piazzale Flaminio', lat: 41.9115, lng: 12.4763, time: '16:00' },
];
const TUSCIA: S[] = [
  { kind: 'start', name: 'Cassia, Tomba di Nerone', lat: 41.968, lng: 12.425, time: '08:30' },
  { kind: 'coffee', name: 'Sutri', lat: 42.247, lng: 12.216, time: '09:20' },
  { kind: 'photo', name: 'Lago di Vico', lat: 42.32, lng: 12.17 },
  { kind: 'photo', name: 'Caprarola, Palazzo Farnese', lat: 42.327, lng: 12.237, note: 'Scalinata' },
  { kind: 'lunch', name: 'Civita di Bagnoregio', lat: 42.627, lng: 12.113, time: '13:00' },
  { kind: 'finish', name: 'Viterbo, centro', lat: 42.4207, lng: 12.1077, time: '16:30' },
];

/** Original example pictures (no real photos): a stylised road at sunset. */
async function examplePhoto(hue: number, label: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1200"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${hue},55%,22%)"/><stop offset=".6" stop-color="hsl(${hue + 20},70%,48%)"/><stop offset="1" stop-color="hsl(${hue + 35},80%,65%)"/></linearGradient></defs>
  <rect width="1600" height="1200" fill="url(#s)"/><circle cx="1150" cy="560" r="170" fill="#F2B45A" opacity=".9"/>
  <path d="M0 760 Q400 640 800 740 T1600 700 V1200 H0Z" fill="hsl(${hue},30%,14%)"/>
  <path d="M640 1200 C700 980 900 900 820 760" stroke="#2b2522" stroke-width="180" fill="none"/><path d="M640 1200 C700 980 900 900 820 760" stroke="#F2B45A" stroke-width="8" stroke-dasharray="40 40" fill="none"/>
  <text x="60" y="140" font-family="sans-serif" font-size="72" font-weight="700" fill="#F3EEE6">ESEMPIO · ${label}</text></svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 80 }).toBuffer();
}

async function remove() {
  const { data: evs } = await sb.from('events').select('id').eq('is_example', true);
  const ids = (evs ?? []).map(e => e.id);
  if (ids.length) {
    const { data: ph } = await sb.from('photos').select('path,thumb_path').in('event_id', ids);
    if (ph?.length) await sb.storage.from('photos').remove(ph.flatMap(p => [p.path, p.thumb_path]));
    await sb.from('events').delete().in('id', ids);
  }
  const { data: users } = await sb.auth.admin.listUsers({ perPage: 1000 });
  for (const u of users?.users ?? []) if (u.email?.endsWith(DOMAIN)) await sb.auth.admin.deleteUser(u.id);
  await sb.from('invites').delete().like('code', 'ESEMPIO-%');
  console.log(`✓ Rimossi ${ids.length} eventi di esempio e gli account ${DOMAIN}`);
}

async function seed() {
  await remove();
  const ids: Record<string, string> = {};
  for (const p of PEOPLE) {
    const { data, error } = await sb.auth.admin.createUser({ email: p.email, password: PASSWORD, email_confirm: true, user_metadata: { full_name: p.full_name } });
    if (error) throw error;
    ids[p.key] = data.user.id;
    await sb.from('profiles').update({ full_name: p.full_name, nickname: p.nickname, bike_model: p.bike, role: p.role, status: 'active', photo_consent: true, privacy_accepted_at: new Date().toISOString() }).eq('id', data.user.id);
  }
  // one pending request, to show the approval flow
  const { data: pend } = await sb.auth.admin.createUser({ email: `nuova${DOMAIN}`, password: PASSWORD, email_confirm: true, user_metadata: { full_name: 'Laura Nuova' } });
  if (pend.user) await sb.from('profiles').update({ full_name: 'Laura Nuova' }).eq('id', pend.user.id);
  await sb.from('invites').insert({ code: 'ESEMPIO-ROMA26', max_uses: 10, note: 'invito di esempio', created_by: ids.founder });

  const mkEvent = async (row: Record<string, unknown>, stops: S[] = []) => {
    const stats = stops.length ? routeStats(stops) : {};
    const { data, error } = await sb.from('events').insert({ is_example: true, created_by: ids.founder, ...stats, ...row }).select('id').single();
    if (error) throw error;
    if (stops.length) await sb.from('event_stops').insert(stops.map((s, i) => ({ event_id: data.id, position: i, kind: s.kind, name: s.name, lat: s.lat, lng: s.lng, time: s.time ?? null, note: s.note ?? '' })));
    return data.id as string;
  };
  const signups = async (eventId: string, list: [string, { guest?: string; lunch?: boolean; guest_lunch?: boolean; notes?: string; status?: string }?][]) => {
    for (const [k, o = {}] of list) await sb.from('signups').insert({ event_id: eventId, user_id: ids[k], status: o.status ?? 'confirmed', guest_name: o.guest ?? null, lunch: !!o.lunch, guest_lunch: !!o.guest_lunch, notes: o.notes ?? '', queued_at: o.status === 'waitlist' ? new Date().toISOString() : null });
  };

  // 1) next ride, 5 days from now: the homepage shows the countdown
  const r1 = await mkEvent({ type: 'ride', status: 'published', title: 'Castelli Romani e laghi', description: 'Curve dolci tra i laghi di Albano e Nemi, caffè a Frascati e porchetta ad Ariccia. Serbatoio pieno alla partenza!\n\n(Evento di esempio)',
    starts_at: day(5, 9), meeting_point: 'Piazzale Ostiense (Piramide)', difficulty: 'media', max_participants: 6, signup_deadline: day(4, 22), avoid_highways: true }, CASTELLI);
  await signups(r1, [['founder', { lunch: true }], ['a', { guest: 'Paola', lunch: true, guest_lunch: true, notes: 'Paola è vegetariana' }], ['b', { lunch: false }], ['c', { lunch: true }], ['d', { status: 'waitlist' }]]);
  // 2) aperilitas in 3 weeks
  await mkEvent({ type: 'aperilitas', status: 'published', title: 'Aperilitas di Natale', description: 'Brindisi di fine anno, porta un pensierino da 5 € per lo scambio!\n\n(Evento di esempio)',
    starts_at: day(21, 19), place: { name: 'Trastevere, Piazza di Santa Maria', address: 'Piazza di S. Maria in Trastevere, 00153 Roma', lat: 41.8894, lng: 12.4699, placeId: null }, max_participants: 30 });
  // 3) past ride, completed, with photos
  const r3 = await mkEvent({ type: 'ride', status: 'completed', title: 'Lago di Bracciano', description: 'Giro dei laghi a nord di Roma. (Evento di esempio)', starts_at: day(-45, 9), meeting_point: 'Piazzale Flaminio', difficulty: 'tranquilla', avoid_highways: true }, BRACCIANO);
  await signups(r3, [['founder', { lunch: true }], ['a', { lunch: true }], ['b', { guest: 'Luca', lunch: true, guest_lunch: true }], ['c', {}], ['e', { lunch: true }]]);
  // 4) older past ride
  const r4 = await mkEvent({ type: 'ride', status: 'completed', title: 'Tuscia e Civita', description: '(Evento di esempio)', starts_at: day(-80, 8, 30), meeting_point: 'Cassia, Tomba di Nerone', difficulty: 'sportiva', avoid_highways: false }, TUSCIA);
  await signups(r4, [['founder', { lunch: true }], ['a', { lunch: true }], ['d', { lunch: true }], ['e', {}]]);
  // 5) past aperilitas
  const a5 = await mkEvent({ type: 'aperilitas', status: 'completed', title: 'Aperilitas d’autunno', description: '(Evento di esempio)', starts_at: day(-30, 19), place: { name: 'Pigneto, Via del Pigneto', address: 'Via del Pigneto, Roma', lat: 41.8886, lng: 12.5303, placeId: null } });
  await signups(a5, [['founder'], ['a'], ['b'], ['c', { guest: 'Anna' }], ['d'], ['e']]);

  // example photos on past events
  let n = 0;
  for (const [ev, who, hue] of [[r3, 'a', 10], [r3, 'b', 200], [r3, 'founder', 30], [r4, 'd', 280], [r4, 'a', 340], [a5, 'c', 300]] as const) {
    const img = await examplePhoto(hue, `FOTO ${++n}`);
    const full = await sharp(img).resize(2048, 2048, { fit: 'inside' }).jpeg({ quality: 80 }).toBuffer({ resolveWithObject: true });
    const thumb = await sharp(img).resize(480, 480, { fit: 'inside' }).jpeg({ quality: 72 }).toBuffer();
    const id = randomUUID(); const base = `${ev}/${ids[who]}/${id}`;
    await sb.storage.from('photos').upload(`${base}.jpg`, full.data, { contentType: 'image/jpeg' });
    await sb.storage.from('photos').upload(`${base}_t.jpg`, thumb, { contentType: 'image/jpeg' });
    await sb.from('photos').insert({ id, event_id: ev, user_id: ids[who], path: `${base}.jpg`, thumb_path: `${base}_t.jpg`, width: full.info.width, height: full.info.height, bytes: full.data.length });
  }
  console.log(`✓ Dati di esempio creati. Accedi con ${PEOPLE[0].email} / ${PASSWORD} (fondatrice) o ${PEOPLE[1].email} (socia).`);
  console.log('  Per toglierli: npm run seed:remove');
}

(process.argv.includes('--remove') ? remove() : seed()).catch(e => { console.error(e.message ?? e); process.exit(1); });
