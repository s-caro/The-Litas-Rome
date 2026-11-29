'use client';
/**
 * Place search with Google's current Place Autocomplete widget
 * (PlaceAutocompleteElement, Places API New). Results are biased to Lazio/Italy.
 * Calls onPick with name, address, coordinates and the place id.
 */
import { useEffect, useRef, useState } from 'react';
import { loadGoogleMaps, MAPS_KEY } from './loader';
import { site } from '../../../config/site';
import { t } from '@messages/it';
import type { Place } from '@/lib/types';

export function PlaceSearch({ value, placeholder, onPick, label }: { value: string; placeholder: string; onPick: (p: Place) => void; label: string }) {
  const host = useRef<HTMLDivElement>(null);
  const pickRef = useRef(onPick); pickRef.current = onPick;
  const [fallback, setFallback] = useState(!MAPS_KEY);
  const [text, setText] = useState(value);

  useEffect(() => {
    if (!MAPS_KEY) return;
    let el: google.maps.places.PlaceAutocompleteElement | null = null;
    let cancelled = false;
    loadGoogleMaps().then(async () => {
      const { PlaceAutocompleteElement } = (await google.maps.importLibrary('places')) as google.maps.PlacesLibrary;
      if (cancelled || !host.current) return;
      el = new PlaceAutocompleteElement({
        includedRegionCodes: [site.map.regionCode],
        locationBias: { center: site.map.center, radius: 150000 },
      });
      el.setAttribute('placeholder', value || placeholder);
      el.setAttribute('aria-label', label);
      el.style.width = '100%';
      el.addEventListener('gmp-select', async (ev: Event) => {
        const { placePrediction } = ev as unknown as { placePrediction: google.maps.places.PlacePrediction };
        const place = placePrediction.toPlace();
        await place.fetchFields({ fields: ['displayName', 'formattedAddress', 'location', 'id'] });
        pickRef.current({ name: place.displayName ?? '', address: place.formattedAddress ?? '', lat: place.location?.lat() ?? null, lng: place.location?.lng() ?? null, placeId: place.id });
      });
      host.current.replaceChildren(el);
    }).catch(() => setFallback(true));
    return () => { cancelled = true; el?.remove(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (fallback) {
    // no key / offline: plain text (Google Maps will search the name when the link is opened)
    return <input value={text} placeholder={placeholder} aria-label={label} title={t.form.mapsKeyMissing}
      onChange={e => setText(e.target.value)} onBlur={() => text !== value && onPick({ name: text, lat: null, lng: null, placeId: null })} />;
  }
  return <div ref={host} className="placesearch" data-value={value}>{value ? <input readOnly value={value} aria-label={label} /> : null}</div>;
}
