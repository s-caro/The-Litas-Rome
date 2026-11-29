/**
 * Google Maps URLs for a ride, following the official format
 * https://developers.google.com/maps/documentation/urls/get-started#directions-action
 *
 * Limits from the docs: max 3 waypoints on mobile browsers (9 elsewhere) and
 * max 2048 characters per URL. Rides with more stops are split into
 * consecutive parts: each part starts exactly where the previous one ended,
 * so the order of the stops is kept.
 */
import type { Place, Stop } from './types';

export const MAPS_URL_MAX_LENGTH = 2048;

export interface RoutePart<T extends Place = Place> { index: number; points: T[]; url: string }

/** Split points (start, ...stops, finish) into parts with at most `maxWaypoints` intermediates each. */
export function splitRoute<T>(points: T[], maxWaypoints: number): T[][] {
  if (maxWaypoints < 1) throw new Error('maxWaypoints must be >= 1');
  if (points.length < 2) return [];
  const parts: T[][] = [];
  let i = 0;
  while (i < points.length - 1) {
    const end = Math.min(i + maxWaypoints + 1, points.length - 1);
    parts.push(points.slice(i, end + 1));
    i = end;
  }
  return parts;
}

/** Coordinates are the most precise; fall back to "name, address". */
function placeParam(p: Place): string {
  if (p.lat != null && p.lng != null) return `${+p.lat.toFixed(6)},${+p.lng.toFixed(6)}`;
  return [p.name, p.address].filter(Boolean).join(', ');
}

export function directionsUrl(points: Place[], opts: { avoidHighways?: boolean; travelMode?: 'driving' | 'two-wheeler' } = {}): string {
  if (points.length < 2) throw new Error('A route needs at least 2 points');
  const origin = points[0], destination = points[points.length - 1], mid = points.slice(1, -1);
  const q = new URLSearchParams({ api: '1', origin: placeParam(origin), destination: placeParam(destination), travelmode: opts.travelMode ?? 'driving' });
  if (mid.length) q.set('waypoints', mid.map(placeParam).join('|'));
  // place ids make the pins show the real place name, but must be complete to be used
  if (points.every(p => p.placeId)) {
    q.set('origin_place_id', origin.placeId!);
    q.set('destination_place_id', destination.placeId!);
    if (mid.length) q.set('waypoint_place_ids', mid.map(p => p.placeId!).join('|'));
  }
  if (opts.avoidHighways) q.set('avoid', 'highways');
  let url = 'https://www.google.com/maps/dir/?' + q.toString();
  if (url.length > MAPS_URL_MAX_LENGTH && q.has('origin_place_id')) {
    // too long: drop the optional place ids, coordinates are enough
    ['origin_place_id', 'destination_place_id', 'waypoint_place_ids'].forEach(k => q.delete(k));
    url = 'https://www.google.com/maps/dir/?' + q.toString();
  }
  return url;
}

/** Sort stops by position and build the (possibly split) links. Stops without a location are skipped. */
export function rideLinks<T extends Stop>(stops: T[], maxWaypoints: number, opts: { avoidHighways?: boolean } = {}): RoutePart<T>[] {
  const ordered = [...stops].sort((a, b) => a.position - b.position).filter(s => (s.lat != null && s.lng != null) || s.name);
  return splitRoute(ordered, maxWaypoints).map((points, index) => ({ index, points, url: directionsUrl(points, opts) }));
}

/** A single place ("Open in Maps") using the search action. */
export function placeUrl(p: Place): string {
  const q = new URLSearchParams({ api: '1', query: p.lat != null && p.lng != null ? `${p.lat},${p.lng}` : [p.name, p.address].filter(Boolean).join(', ') });
  if (p.placeId) q.set('query_place_id', p.placeId);
  return 'https://www.google.com/maps/search/?' + q.toString();
}
