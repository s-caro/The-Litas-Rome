import { describe, it, expect } from 'vitest';
import { eventsOfYear, archiveYears, yearSummary } from '@/lib/archive';

const ev = (id: string, starts_at: string, type: 'ride' | 'aperilitas' = 'ride', status = 'completed', km = 100) =>
  ({ id, starts_at, type, status: status as 'completed', distance_m: km * 1000 });

const events = [
  ev('r1', '2026-03-15T08:00:00Z', 'ride', 'completed', 120),
  ev('r2', '2026-09-13T07:00:00Z', 'ride', 'completed', 180),
  ev('a1', '2026-06-20T17:00:00Z', 'aperilitas', 'completed', 0),
  ev('ny', '2025-12-31T23:30:00Z', 'aperilitas', 'completed', 0), // 00:30 del 1 gennaio a Roma
  ev('d1', '2026-05-01T08:00:00Z', 'ride', 'draft'),
  ev('c1', '2026-05-02T08:00:00Z', 'ride', 'cancelled'),
  ev('f1', '2026-12-20T08:00:00Z', 'ride', 'published', 90),   // futuro
  ev('o1', '2025-05-10T08:00:00Z', 'ride', 'completed', 70),
];
const now = new Date('2026-11-29T12:00:00Z');

describe('archivio per anno', () => {
  it('raggruppa per anno nel fuso di Roma, esclude bozze e annullati', () => {
    expect(eventsOfYear(events, 2026).map(e => e.id)).toEqual(['ny', 'r1', 'a1', 'r2', 'f1']);
    expect(eventsOfYear(events, 2025).map(e => e.id)).toEqual(['o1']);
  });
  it('elenca gli anni con eventi, dal più recente, rispettando il primo anno', () => {
    expect(archiveYears(events, now, 2024)).toEqual([2026, 2025]);
    expect(archiveYears(events, now, 2026)).toEqual([2026]);
    expect(archiveYears([], new Date('2027-01-02T00:00:00Z'), 2024)).toEqual([2027]);
  });
  it('riepilogo: km solo dei giri passati, partecipanti con ospiti, più attive e tappe più amate', () => {
    const signups = [
      { event_id: 'r1', user_id: 'u1', status: 'confirmed', guest_name: 'G', name: 'Giulia' },
      { event_id: 'r2', user_id: 'u1', status: 'confirmed', guest_name: null, name: 'Giulia' },
      { event_id: 'a1', user_id: 'u1', status: 'confirmed', guest_name: null, name: 'Giulia' },
      { event_id: 'r1', user_id: 'u2', status: 'confirmed', guest_name: null, name: 'Bea' },
      { event_id: 'r2', user_id: 'u3', status: 'waitlist', guest_name: null, name: 'Chiara' },
      { event_id: 'f1', user_id: 'u3', status: 'confirmed', guest_name: null, name: 'Chiara' },
    ];
    const stops = [
      { event_id: 'r1', name: 'Bar Centrale ', kind: 'coffee' as const },
      { event_id: 'r2', name: 'bar centrale', kind: 'coffee' as const },
      { event_id: 'r2', name: 'Belvedere', kind: 'photo' as const },
      { event_id: 'r1', name: 'Partenza', kind: 'start' as const },
      { event_id: 'f1', name: 'Futuro', kind: 'lunch' as const },
    ];
    const s = yearSummary(events, signups, stops, 2026, now);
    expect(s).toMatchObject({ events: 5, rides: 3, aperilitas: 2, totalKm: 300, participants: 5, uniqueMembers: 2 });
    expect(s.mostActive[0]).toEqual({ name: 'Giulia', count: 3 });
    expect(s.topStops[0]).toMatchObject({ name: 'Bar Centrale', kind: 'coffee', count: 2 });
    expect(s.topStops.find(t => t.name === 'Futuro')).toBeUndefined();
    expect(s.byMonth[2]).toEqual({ rides: 1, aperilitas: 0 });
    expect(s.byMonth[0]).toEqual({ rides: 0, aperilitas: 1 });
  });
});

import { initial } from '@/lib/names';
describe('avatar initial', () => {
  it('skips emoji in nicknames', () => {
    expect(initial('🚛 Novella', 'Novella')).toBe('N');
    expect(initial('😶', 'susanna')).toBe('S');
    expect(initial('', '')).toBe('?');
  });
});
