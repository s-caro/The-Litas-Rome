import { describe, it, expect, beforeEach } from 'vitest';
import { createDb, signUp, cancel, type Db } from './helpers/db';

let db: Db;
beforeEach(async () => { db = await createDb(); });

describe('iscrizioni con +1 e pranzo', () => {
  it('iscrive una socia con ospite e pranzo per entrambe', async () => {
    const ev = await db.event({ type: 'ride' });
    const a = await db.user();
    expect(await signUp(db, a, ev, { guest: 'Marta', lunch: true, guestLunch: true, notes: 'vegetariana' })).toBe('confirmed');
    const [s] = await db.signups(ev);
    expect(s).toMatchObject({ status: 'confirmed', guest_name: 'Marta', lunch: true, guest_lunch: true });
  });

  it("l'ospite conta nel totale dei posti", async () => {
    const ev = await db.event({ max: 3 });
    const [a, b, c] = [await db.user(), await db.user(), await db.user()];
    expect(await signUp(db, a, ev, { guest: 'Ospite A' })).toBe('confirmed'); // 2 posti
    expect(await signUp(db, b, ev)).toBe('confirmed');                        // 3 posti
    expect(await signUp(db, c, ev)).toBe('waitlist');                         // pieno
    const r = await db.asAdmin(() => db.pg.query<{ n: number }>(`select seats_taken($1) as n`, [ev]));
    expect(r.rows[0].n).toBe(3);
  });

  it('il pranzo non si applica agli aperilitas, e il pranzo ospite richiede un ospite', async () => {
    const ap = await db.event({ type: 'aperilitas' });
    const ride = await db.event({ type: 'ride' });
    const a = await db.user();
    await signUp(db, a, ap, { lunch: true, guest: 'X', guestLunch: true });
    await signUp(db, a, ride, { lunch: true, guestLunch: true });
    const [sAp] = await db.signups(ap); const [sRide] = await db.signups(ride);
    expect(sAp).toMatchObject({ lunch: false, guest_lunch: false });
    expect(sRide).toMatchObject({ lunch: true, guest_lunch: false, guest_name: null });
  });

  it('una socia può modificare la sua iscrizione (aggiungere/togliere ospite)', async () => {
    const ev = await db.event({ max: 5 });
    const a = await db.user();
    await signUp(db, a, ev);
    await signUp(db, a, ev, { guest: 'Sara', lunch: true });
    expect((await db.signups(ev))[0]).toMatchObject({ guest_name: 'Sara', lunch: true, status: 'confirmed' });
    await signUp(db, a, ev);
    expect((await db.signups(ev))[0].guest_name).toBeNull();
  });

  it("rifiuta l'ospite aggiunto quando non c'è posto, ma la socia resta confermata", async () => {
    const ev = await db.event({ max: 2 });
    const [a, b] = [await db.user(), await db.user()];
    await signUp(db, a, ev); await signUp(db, b, ev);
    await expect(signUp(db, a, ev, { guest: 'Troppi' })).rejects.toThrow(/no_room_for_guest/);
    expect((await db.signups(ev))[0]).toMatchObject({ status: 'confirmed', guest_name: null });
  });
});

describe('massimo e lista d’attesa', () => {
  it('quando si libera un posto, la prima in attesa sale e viene restituita per la notifica', async () => {
    const ev = await db.event({ max: 2 });
    const [a, b, c, d] = [await db.user(), await db.user(), await db.user(), await db.user()];
    await signUp(db, a, ev); await signUp(db, b, ev);
    expect(await signUp(db, c, ev)).toBe('waitlist');
    expect(await signUp(db, d, ev)).toBe('waitlist');
    const promoted = await cancel(db, a, ev);
    expect(promoted).toEqual([c]);
    const rows = await db.signups(ev);
    expect(rows.find(r => r.user_id === c)!.status).toBe('confirmed');
    expect(rows.find(r => r.user_id === d)!.status).toBe('waitlist');
  });

  it('ordine rigoroso: chi è in attesa con +1 non viene scavalcato da chi è dopo', async () => {
    const ev = await db.event({ max: 2 });
    const [a, b, c, d] = [await db.user(), await db.user(), await db.user(), await db.user()];
    await signUp(db, a, ev); await signUp(db, b, ev);
    await signUp(db, c, ev, { guest: 'Ospite C' }); // in attesa, servono 2 posti
    await signUp(db, d, ev);                         // in attesa, 1 posto
    expect(await cancel(db, a, ev)).toEqual([]);     // 1 posto libero: C non entra, D non la scavalca
    expect(await cancel(db, b, ev)).toEqual([c]); // 2 liberi: entra C
    const rows = await db.signups(ev);
    expect(rows.find(r => r.user_id === c)!.status).toBe('confirmed');
    expect(rows.find(r => r.user_id === d)!.status).toBe('waitlist');
  });

  it('una nuova iscritta non scavalca la lista d’attesa anche se c’è un posto', async () => {
    const ev = await db.event({ max: 2 });
    const [a, b, c, d] = [await db.user(), await db.user(), await db.user(), await db.user()];
    await signUp(db, a, ev);
    await signUp(db, b, ev, { guest: 'G' }); // B ha bisogno di 2, c'è 1 posto -> attesa
    expect(await signUp(db, c, ev)).toBe('waitlist');
    expect(await signUp(db, d, ev)).toBe('waitlist');
  });

  it('togliere l’ospite libera un posto per chi aspetta', async () => {
    const ev = await db.event({ max: 2 });
    const [a, b] = [await db.user(), await db.user()];
    await signUp(db, a, ev, { guest: 'G' });
    expect(await signUp(db, b, ev)).toBe('waitlist');
    await signUp(db, a, ev); // toglie l'ospite
    expect((await db.signups(ev)).find(r => r.user_id === b)!.status).toBe('confirmed');
  });

  it('aumentare il massimo promuove chi aspetta', async () => {
    const ev = await db.event({ max: 1 });
    const [a, b] = [await db.user(), await db.user()];
    await signUp(db, a, ev); await signUp(db, b, ev);
    await db.asAdmin(() => db.pg.query(`update events set max_participants = 2 where id = $1`, [ev]));
    expect((await db.signups(ev)).find(r => r.user_id === b)!.status).toBe('confirmed');
  });

  it('senza massimo tutte sono confermate', async () => {
    const ev = await db.event({ max: null });
    for (let i = 0; i < 5; i++) expect(await signUp(db, await db.user(), ev, { guest: 'g' })).toBe('confirmed');
  });
});

describe('scadenza iscrizioni', () => {
  it('dopo la scadenza non ci si può iscrivere, modificare o cancellare', async () => {
    const ev = await db.event({ startsInHours: 48, deadlineInHours: 24 });
    const a = await db.user();
    await signUp(db, a, ev);
    await db.asAdmin(() => db.pg.query(`update events set signup_deadline = now() - interval '1 minute' where id = $1`, [ev]));
    await expect(signUp(db, a, ev, { guest: 'tardi' })).rejects.toThrow(/deadline_passed/);
    await expect(cancel(db, a, ev)).rejects.toThrow(/deadline_passed/);
    await expect(signUp(db, await db.user(), ev)).rejects.toThrow(/deadline_passed/);
  });

  it("senza scadenza esplicita si chiude all'inizio dell'evento", async () => {
    const ev = await db.event({ startsInHours: -1 });
    await expect(signUp(db, await db.user(), ev)).rejects.toThrow(/deadline_passed/);
  });

  it('non ci si iscrive a eventi in bozza, annullati o conclusi', async () => {
    for (const status of ['draft', 'cancelled', 'completed']) {
      const ev = await db.event({ status });
      await expect(signUp(db, await db.user(), ev)).rejects.toThrow(/event_closed/);
    }
  });
});
