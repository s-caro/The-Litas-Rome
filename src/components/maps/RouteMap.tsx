'use client';
/**
 * Interactive map of a ride (or of a single place). Draws the saved road path
 * when available, otherwise straight segments, plus one colored pin per stop.
 * Viewing a ride does NOT call the Routes API (path is stored when the founder saves).
 */
import { useEffect, useRef, useState } from 'react';
import { loadGoogleMaps, MAP_ID, MAPS_KEY, KIND_COLOR, KIND_GLYPH } from './loader';
import { RouteThumb } from '../RouteThumb';
import { site } from '../../../config/site';
import { t } from '@messages/it';
import type { StopKind } from '@/lib/types';

export type MapStop = { lat?: number | null; lng?: number | null; kind: StopKind; name: string; label?: string };

export function RouteMap({ stops, path, height = 280, onReady }: { stops: MapStop[]; path?: [number, number][] | null; height?: number; onReady?: (m: google.maps.Map) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const state = useRef<{ map?: google.maps.Map; overlays: { setMap?: (m: null) => void; map?: unknown }[] }>({ overlays: [] });
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await loadGoogleMaps();
        const { Map, Polyline } = (await google.maps.importLibrary('maps')) as google.maps.MapsLibrary;
        const { AdvancedMarkerElement, PinElement } = (await google.maps.importLibrary('marker')) as google.maps.MarkerLibrary;
        if (cancelled || !ref.current) return;
        const st = state.current;
        if (!st.map) {
          st.map = new Map(ref.current, { center: site.map.center, zoom: site.map.zoom, mapId: MAP_ID, gestureHandling: 'cooperative', disableDefaultUI: true, zoomControl: true, fullscreenControl: true });
          onReady?.(st.map);
        }
        st.overlays.forEach(o => { if (o.setMap) o.setMap(null); else o.map = null; });
        st.overlays = [];
        const pts = stops.filter(s => s.lat != null && s.lng != null) as (MapStop & { lat: number; lng: number })[];
        const line = path && path.length > 1 ? path.map(([lat, lng]) => ({ lat, lng })) : pts.map(p => ({ lat: p.lat, lng: p.lng }));
        if (line.length > 1) {
          const casing = new Polyline({ path: line, strokeColor: '#ffffff', strokeOpacity: .9, strokeWeight: 9, map: st.map, zIndex: 1 });
          const route = new Polyline({ path: line, strokeColor: '#B42B25', strokeOpacity: 1, strokeWeight: 5, map: st.map, zIndex: 2 });
          st.overlays.push(casing, route);
        }
        let n = 0;
        pts.forEach(p => {
          const isEnd = p.kind === 'start' || p.kind === 'finish';
          const glyph = document.createElement('span');
          glyph.textContent = p.label ?? (isEnd ? KIND_GLYPH[p.kind] : String(++n));
          glyph.style.cssText = 'color:#fff;font:700 13px/1 system-ui';
          const pin = new PinElement({ background: KIND_COLOR[p.kind], borderColor: '#ffffff', glyph, scale: isEnd ? 1.15 : 1 });
          const m = new AdvancedMarkerElement({ map: st.map, position: { lat: p.lat, lng: p.lng }, content: pin.element, title: `${t.stops[p.kind]}: ${p.name}` });
          st.overlays.push(m as unknown as { map?: unknown });
        });
        const b = new google.maps.LatLngBounds();
        line.forEach(p => b.extend(p)); pts.forEach(p => b.extend(p));
        if (!b.isEmpty()) { if (line.length + pts.length > 1) st.map.fitBounds(b, 40); else { st.map.setCenter(b.getCenter()); st.map.setZoom(15); } }
      } catch (e) {
        setErr((e as Error).message === 'missing_key' ? t.form.mapsKeyMissing : t.common.error);
      }
    })();
    return () => { cancelled = true; };
  }, [stops, path, onReady]);

  if (!MAPS_KEY) {
    // no Google key configured (local preview): simple drawn route, no external calls
    return (
      <div className="map" style={{ height, background: '#1E1C1A' }}>
        <RouteThumb path={path ?? null} stops={stops.map(s => ({ lat: s.lat ?? null, lng: s.lng ?? null, kind: s.kind }))} />
        <span className="maplabel">{t.form.mapsKeyMissing.split(':')[0]}</span>
      </div>
    );
  }
  return (
    <div className="map" style={{ height }}>
      <div ref={ref} style={{ position: 'absolute', inset: 0 }} aria-label={t.event.route} role="region" />
      {err && <p className="notice" style={{ position: 'absolute', inset: 12, height: 'fit-content' }}>{err}</p>}
    </div>
  );
}
