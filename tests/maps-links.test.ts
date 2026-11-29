import { describe, it, expect } from 'vitest';
import { splitRoute, directionsUrl, rideLinks, placeUrl, MAPS_URL_MAX_LENGTH } from '@/lib/maps-links';
import type { Stop, StopKind } from '@/lib/types';

const stop = (position: number, kind: StopKind, name = `Tappa ${position}`): Stop => ({ position, kind, name, lat: 41.8 + position / 100, lng: 12.5 + position / 100 });
const parse = (url: string) => new URL(url).searchParams;

describe('divisione del link Google Maps', () => {
  it('nessuna divisione fino a 3 tappe intermedie (limite mobile)', () => {
    expect(splitRoute([1, 2, 3, 4, 5], 3)).toEqual([[1, 2, 3, 4, 5]]);
  });
  it('4 tappe intermedie -> 2 parti, e la parte 2 parte dove finisce la 1', () => {
    expect(splitRoute([1, 2, 3, 4, 5, 6], 3)).toEqual([[1, 2, 3, 4, 5], [5, 6]]);
  });
  it('rispetta il limite in ogni parte e copre tutti i punti in ordine, per ogni lunghezza', () => {
    for (let n = 2; n <= 30; n++) for (const max of [1, 3, 9]) {
      const pts = Array.from({ length: n }, (_, i) => i);
      const parts = splitRoute(pts, max);
      parts.forEach(p => expect(p.length - 2).toBeLessThanOrEqual(max));
      parts.slice(1).forEach((p, i) => expect(p[0]).toBe(parts[i][parts[i].length - 1]));
      const flat = parts.flatMap((p, i) => (i ? p.slice(1) : p));
      expect(flat).toEqual(pts);
    }
  });
  it('meno di 2 punti: nessun link', () => { expect(splitRoute([1], 3)).toEqual([]); });
});

describe('formato URL ufficiale', () => {
  it('origine, tappe nell’ordine, destinazione, modalità e evita autostrade', () => {
    const url = directionsUrl([stop(0, 'start'), stop(1, 'coffee'), stop(2, 'photo'), stop(3, 'finish')], { avoidHighways: true });
    expect(url.startsWith('https://www.google.com/maps/dir/?api=1&')).toBe(true);
    const q = parse(url);
    expect(q.get('origin')).toBe('41.8,12.5');
    expect(q.get('destination')).toBe('41.83,12.53');
    expect(q.get('waypoints')).toBe('41.81,12.51|41.82,12.52');
    expect(url).toContain('%7C'); // il separatore | è codificato
    expect(q.get('travelmode')).toBe('driving');
    expect(q.get('avoid')).toBe('highways');
  });
  it('usa i place id solo se presenti per tutti i punti', () => {
    const pts: Stop[] = [stop(0, 'start'), stop(1, 'lunch'), stop(2, 'finish')].map((s, i) => ({ ...s, placeId: 'P' + i }));
    const q = parse(directionsUrl(pts));
    expect(q.get('origin_place_id')).toBe('P0');
    expect(q.get('waypoint_place_ids')).toBe('P1');
    expect(q.get('destination_place_id')).toBe('P2');
    pts[1].placeId = null;
    expect(parse(directionsUrl(pts)).has('origin_place_id')).toBe(false);
  });
  it('senza coordinate usa nome e indirizzo', () => {
    const q = parse(directionsUrl([{ name: 'Piazzale Ostiense', address: 'Roma' }, { name: 'Nemi' }]));
    expect(q.get('origin')).toBe('Piazzale Ostiense, Roma');
  });
  it('resta sotto i 2048 caratteri', () => {
    const pts = Array.from({ length: 5 }, (_, i) => ({ ...stop(i, 'pass'), placeId: 'ChIJ' + 'x'.repeat(400) }));
    expect(directionsUrl(pts).length).toBeLessThanOrEqual(MAPS_URL_MAX_LENGTH);
  });
  it('link a un luogo singolo (Apri in Maps)', () => {
    expect(placeUrl({ name: 'Bar', lat: 41.9, lng: 12.5, placeId: 'abc' })).toBe('https://www.google.com/maps/search/?api=1&query=41.9%2C12.5&query_place_id=abc');
  });
});

describe('giro completo con tappe di ogni tipo', () => {
  const kinds: StopKind[] = ['start', 'coffee', 'pass', 'photo', 'photo', 'lunch', 'coffee', 'finish'];
  // inserite in disordine: conta la posizione, non l'ordine dell'array
  const stops = kinds.map((k, i) => stop(i, k, `${k}-${i}`)).reverse();
  const parts = rideLinks(stops, 3, { avoidHighways: true });
  it('8 punti -> 6 intermedi -> 2 parti', () => { expect(parts).toHaveLength(2); });
  it('mantiene ordine e tipi delle tappe in ogni parte', () => {
    expect(parts[0].points.map(p => p.kind)).toEqual(['start', 'coffee', 'pass', 'photo', 'photo']);
    expect(parts[1].points.map(p => p.kind)).toEqual(['photo', 'lunch', 'coffee', 'finish']);
    expect(parts[1].points[0].name).toBe(parts[0].points[4].name);
  });
  it('ogni parte ha il suo URL con la sua origine e destinazione', () => {
    expect(parse(parts[1].url).get('origin')).toBe(parse(parts[0].url).get('destination'));
    parts.forEach(p => expect(parse(p.url).get('avoid')).toBe('highways'));
  });
  it('con limite 9 (computer) basta una parte', () => { expect(rideLinks(stops, 9)).toHaveLength(1); });
});
