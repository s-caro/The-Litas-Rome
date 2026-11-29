'use client';
/**
 * Loads the Maps JavaScript API once (current "weekly" channel, async loading),
 * then use google.maps.importLibrary('maps' | 'marker' | 'places' | 'routes').
 * The key comes from NEXT_PUBLIC_GOOGLE_MAPS_API_KEY and must be restricted
 * by website (HTTP referrer) and by API in the Google Cloud console (see README).
 */
let promise: Promise<typeof google> | null = null;

export const MAPS_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? '';
export const MAP_ID = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || 'DEMO_MAP_ID';

export function loadGoogleMaps(): Promise<typeof google> {
  if (typeof window === 'undefined') return Promise.reject(new Error('server'));
  if (!MAPS_KEY) return Promise.reject(new Error('missing_key'));
  if (promise) return promise;
  promise = new Promise((resolve, reject) => {
    const cb = '__litasMapsReady';
    (window as unknown as Record<string, () => void>)[cb] = () => resolve(window.google);
    const s = document.createElement('script');
    const q = new URLSearchParams({ key: MAPS_KEY, v: 'weekly', loading: 'async', callback: cb, language: 'it', region: 'IT' });
    s.src = `https://maps.googleapis.com/maps/api/js?${q}`;
    s.async = true;
    s.onerror = () => { promise = null; reject(new Error('load_failed')); };
    document.head.appendChild(s);
  });
  return promise;
}

/** Colors and glyphs of the stop types on the map (same as the CSS variables). */
export const KIND_COLOR: Record<string, string> = { start: '#171412', finish: '#171412', pass: '#6E665E', coffee: '#87531F', photo: '#1E7383', lunch: '#C2571A' };
export const KIND_GLYPH: Record<string, string> = { start: '▶', finish: '⚑', coffee: '☕', photo: '◉', lunch: '🍴', pass: '' };
