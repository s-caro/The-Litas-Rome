import { describe, it, expect } from 'vitest';
import { showCountdown, remaining, nextEvent, DAY_MS } from '@/lib/countdown';

const start = new Date('2026-12-05T08:00:00Z');
describe('regola del countdown', () => {
  it('nascosto fino a un attimo prima di 7 giorni', () => {
    expect(showCountdown(start, new Date(start.getTime() - 7 * DAY_MS - 1))).toBe(false);
    expect(showCountdown(start, new Date(start.getTime() - 10 * DAY_MS))).toBe(false);
  });
  it('visibile esattamente da 7 giorni prima', () => {
    expect(showCountdown(start, new Date(start.getTime() - 7 * DAY_MS))).toBe(true);
    expect(showCountdown(start, new Date(start.getTime() - 1))).toBe(true);
  });
  it("sparisce all'inizio dell'evento", () => {
    expect(showCountdown(start, start)).toBe(false);
    expect(showCountdown(start, new Date(start.getTime() + 1000))).toBe(false);
  });
  it('anche attraverso il cambio dell’ora legale (7 giorni = 168 ore)', () => {
    const s = new Date('2026-03-31T07:00:00Z');
    expect(showCountdown(s, new Date('2026-03-24T07:00:00Z'))).toBe(true);
    expect(showCountdown(s, new Date('2026-03-24T06:59:59Z'))).toBe(false);
  });
  it('calcola giorni, ore, minuti, secondi', () => {
    expect(remaining(start, new Date(start.getTime() - (2 * 86400 + 3 * 3600 + 4 * 60 + 5) * 1000))).toMatchObject({ days: 2, hours: 3, minutes: 4, seconds: 5 });
    expect(remaining(start, new Date(start.getTime() + 5000)).total).toBe(0);
  });
  it('il prossimo evento ignora bozze, annullati e passati', () => {
    const now = new Date('2026-11-29T12:00:00Z');
    const evs = [
      { id: 'a', starts_at: '2026-11-28T10:00:00Z', status: 'published' },
      { id: 'b', starts_at: '2026-12-01T10:00:00Z', status: 'cancelled' },
      { id: 'c', starts_at: '2026-12-02T10:00:00Z', status: 'draft' },
      { id: 'e', starts_at: '2026-12-19T18:00:00Z', status: 'published' },
      { id: 'd', starts_at: '2026-12-05T08:00:00Z', status: 'published' },
    ];
    expect(nextEvent(evs, now)?.id).toBe('d');
  });
});
