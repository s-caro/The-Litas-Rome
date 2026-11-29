import { describe, it, expect, beforeEach } from 'vitest';
import { createDb, signUp, type Db } from './helpers/db';

let db: Db;
beforeEach(async () => { db = await createDb(); });

const count = (r: { rows: unknown[] }) => r.rows.length;

describe('ruoli e permessi (Row Level Security)', () => {
  it('una socia non può creare, modificare o cancellare eventi', async () => {
    const m = await db.user();
    const ev = await db.event();
    await expect(db.as(m, q => q(`insert into events (type, title, starts_at) values ('ride', 'Mio', now())`))).rejects.toThrow(/row-level security/);
    const upd = await db.as(m, q => q(`update events set title = 'hack' where id = $1 returning id`, [ev]));
    expect(count(upd)).toBe(0);
    const del = await db.as(m, q => q(`delete from events where id = $1 returning id`, [ev]));
    expect(count(del)).toBe(0);
  });

  it('una fondatrice crea, modifica e chiude eventi', async () => {
    const f = await db.user({ role: 'founder' });
    const r = await db.as(f, q => q<{ id: string }>(`insert into events (type, title, starts_at) values ('ride', 'Giro', now() + interval '3 days') returning id`));
    const id = r.rows[0].id;
    const u = await db.as(f, q => q(`update events set status = 'completed' where id = $1 returning id`, [id]));
    expect(count(u)).toBe(1);
  });

  it('le bozze sono visibili solo alle fondatrici', async () => {
    const m = await db.user(); const f = await db.user({ role: 'founder' });
    await db.event({ status: 'draft' }); await db.event({ status: 'published' });
    expect(count(await db.as(m, q => q(`select id from events`)))).toBe(1);
    expect(count(await db.as(f, q => q(`select id from events`)))).toBe(2);
  });

  it('un account in attesa o disattivato non vede nulla e non si iscrive', async () => {
    const ev = await db.event();
    for (const status of ['pending', 'disabled'] as const) {
      const u = await db.user({ status });
      expect(count(await db.as(u, q => q(`select id from events`)))).toBe(0);
      await expect(signUp(db, u, ev)).rejects.toThrow(/not_allowed/);
    }
  });

  it('una socia non può cambiare il proprio ruolo o stato', async () => {
    const m = await db.user();
    await expect(db.as(m, q => q(`update profiles set role = 'founder' where id = $1`, [m]))).rejects.toThrow(/not_allowed/);
    await expect(db.as(m, q => q(`update profiles set status = 'active', role = 'founder' where id = $1`, [m]))).rejects.toThrow(/not_allowed/);
    const ok = await db.as(m, q => q(`update profiles set nickname = 'Fulmine', bike_model = 'Triumph Bonneville' where id = $1 returning id`, [m]));
    expect(count(ok)).toBe(1);
  });

  it('una socia non può modificare il profilo di un’altra', async () => {
    const [a, b] = [await db.user(), await db.user()];
    const r = await db.as(a, q => q(`update profiles set nickname = 'x' where id = $1 returning id`, [b]));
    expect(count(r)).toBe(0);
  });

  it('la fondatrice approva, promuove e disattiva le socie, ma non può togliersi il ruolo da sola', async () => {
    const f = await db.user({ role: 'founder' }); const p = await db.user({ status: 'pending' });
    expect(count(await db.as(f, q => q(`update profiles set status = 'active' where id = $1 returning id`, [p])))).toBe(1);
    expect(count(await db.as(f, q => q(`update profiles set role = 'founder' where id = $1 returning id`, [p])))).toBe(1);
    expect(count(await db.as(f, q => q(`update profiles set status = 'disabled' where id = $1 returning id`, [p])))).toBe(1);
    await expect(db.as(f, q => q(`update profiles set role = 'member' where id = $1`, [f]))).rejects.toThrow(/cannot_change_self/);
  });

  it('una socia vede solo le proprie iscrizioni nella tabella, e non può scriverle direttamente', async () => {
    const ev = await db.event();
    const [a, b] = [await db.user(), await db.user()];
    await signUp(db, a, ev); await signUp(db, b, ev);
    expect(count(await db.as(a, q => q(`select id from signups`)))).toBe(1);
    await expect(db.as(a, q => q(`insert into signups (event_id, user_id) values ($1, $2)`, [ev, b]))).rejects.toThrow(/row-level security/);
    const upd = await db.as(a, q => q(`update signups set guest_name = 'hack' where user_id = $1 returning id`, [b]));
    expect(count(upd)).toBe(0);
  });

  it('la lista partecipanti mostra nomi ma non le note private altrui; niente telefono né email', async () => {
    const ev = await db.event();
    const [a, b] = [await db.user(), await db.user()];
    await signUp(db, a, ev, { notes: 'celiaca' });
    const seen = await db.as(b, q => q<Record<string, unknown>>(`select * from participants where event_id = $1`, [ev]));
    expect(seen.rows).toHaveLength(1);
    expect(seen.rows[0].notes).toBe('');
    expect(seen.rows[0]).not.toHaveProperty('phone');
    expect(seen.rows[0]).not.toHaveProperty('email');
    const f = await db.user({ role: 'founder' });
    const byFounder = await db.as(f, q => q<Record<string, unknown>>(`select notes from participants where event_id = $1`, [ev]));
    expect(byFounder.rows[0].notes).toBe('celiaca');
  });

  it('solo la fondatrice rimuove qualcuno dalla lista', async () => {
    const ev = await db.event();
    const [a, b] = [await db.user(), await db.user()];
    await signUp(db, a, ev);
    const id = (await db.asAdmin(() => db.pg.query<{ id: string }>(`select id from signups limit 1`))).rows[0].id;
    await expect(db.as(b, q => q(`select * from founder_remove_signup($1)`, [id]))).rejects.toThrow(/not_allowed/);
    const f = await db.user({ role: 'founder' });
    await db.as(f, q => q(`select * from founder_remove_signup($1)`, [id]));
    expect((await db.signups(ev))[0].status).toBe('cancelled');
  });

  it('le foto: si caricano solo per eventi a cui si è partecipato; si cancellano solo le proprie (la fondatrice tutte)', async () => {
    const ev = await db.event({ startsInHours: 2 });
    const [a, b] = [await db.user(), await db.user()];
    await signUp(db, a, ev);
    const ins = (u: string) => db.as(u, q => q<{ id: string }>(
      `insert into photos (event_id, user_id, path, thumb_path, width, height, bytes) values ($1, $2, 'p', 't', 1, 1, 1) returning id`, [ev, u]));
    const photo = (await ins(a)).rows[0].id;
    await expect(ins(b)).rejects.toThrow(/row-level security/);
    // b cannot impersonate a
    await expect(db.as(b, q => q(`insert into photos (event_id, user_id, path, thumb_path, width, height, bytes) values ($1, $2, 'p', 't', 1, 1, 1)`, [ev, a]))).rejects.toThrow(/row-level security/);
    expect(count(await db.as(b, q => q(`delete from photos where id = $1 returning id`, [photo])))).toBe(0);
    const f = await db.user({ role: 'founder' });
    expect(count(await db.as(f, q => q(`delete from photos where id = $1 returning id`, [photo])))).toBe(1);
  });

  it('gli inviti sono gestiti solo dalle fondatrici; un codice valido attiva l’account una sola volta', async () => {
    const f = await db.user({ role: 'founder' }); const m = await db.user();
    await expect(db.as(m, q => q(`insert into invites (code) values ('ABCDEF12')`))).rejects.toThrow(/row-level security/);
    await db.as(f, q => q(`insert into invites (code, max_uses) values ('ROMA2026', 1)`));
    const [p1, p2] = [await db.user({ status: 'pending' }), await db.user({ status: 'pending' })];
    expect((await db.as(p1, q => q<{ redeem_invite: boolean }>(`select redeem_invite('roma2026')`))).rows[0].redeem_invite).toBe(true);
    expect((await db.as(p2, q => q<{ redeem_invite: boolean }>(`select redeem_invite('ROMA2026')`))).rows[0].redeem_invite).toBe(false);
    const st = await db.asAdmin(() => db.pg.query<{ status: string }>(`select status from profiles where id in ($1, $2) order by id`, [p1, p2]));
    expect(st.rows.map(r => r.status)).toEqual(['active', 'pending']);
  });

  it('il limitatore di tentativi blocca dopo il massimo', async () => {
    const ok = [];
    for (let i = 0; i < 6; i++) ok.push((await db.asAdmin(() => db.pg.query<{ ok: boolean }>(`select hit_rate_limit('login:x', 5, 900) as ok`))).rows[0].ok);
    expect(ok).toEqual([true, true, true, true, true, false]);
    await expect(db.as(await db.user(), q => q(`select hit_rate_limit('login:y', 5, 900)`))).rejects.toThrow(/permission denied/);
  });
});
