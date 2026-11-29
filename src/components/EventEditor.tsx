'use client';
/**
 * Founder editor for rides (Giro) and aperitivi (Aperilitas).
 * Ride builder: big stop cards with Google place search, type chips,
 * drag-and-drop (pointer events: touch + mouse) with ↑/↓ button alternative,
 * live route on the map (Routes API), avoid-highways, split Google Maps links,
 * and a preview exactly as members see it, then draft/publish.
 */
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Icon, STOP_ICON } from './Icon';
import { RouteMap } from './maps/RouteMap';
import { PlaceSearch } from './maps/PlaceSearch';
import { loadGoogleMaps } from './maps/loader';
import { rideLinks, placeUrl } from '@/lib/maps-links';
import { fmtDuration, fmtDate } from '@/lib/dates';
import { saveEvent, type EventInput } from '@/app/(app)/admin/actions';
import { site } from '../../config/site';
import { t, fmt } from '@messages/it';
import type { IntermediateKind, Place, StopKind } from '@/lib/types';

type EStop = Place & { key: string; kind: StopKind; time: string; note: string };
let seq = 0;
const newKey = () => `s${Date.now().toString(36)}${seq++}`;
const blank = (kind: StopKind): EStop => ({ key: newKey(), kind, name: '', address: '', lat: null, lng: null, placeId: null, time: '', note: '' });
const TYPES: IntermediateKind[] = ['pass', 'coffee', 'photo', 'lunch'];

export function EventEditor({ initial }: { initial: EventInput & { id?: string } }) {
  const router = useRouter();
  const isRide = initial.type === 'ride';
  const [f, setF] = useState(initial);
  const [stops, setStops] = useState<EStop[]>(() => {
    const s = (initial.stops ?? []).map(x => ({ ...x, key: newKey(), time: x.time ?? '', note: x.note ?? '', address: x.address ?? '' })) as EStop[];
    return s.length >= 2 ? s : [blank('start'), blank('finish')];
  });
  const [route, setRoute] = useState<{ distance_m: number | null; duration_s: number | null; path: [number, number][] | null; busy: boolean; error: boolean }>(
    { distance_m: initial.distance_m ?? null, duration_s: initial.duration_s ?? null, path: initial.route_path ?? null, busy: false, error: false });
  const [tab, setTab] = useState<'det' | 'tap' | 'pre'>(isRide ? 'tap' : 'det');
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');
  const [pending, start] = useTransition();
  const say = (m: string) => { setToast(m); setTimeout(() => setToast(''), 2200); };
  const set = <K extends keyof EventInput>(k: K, v: EventInput[K]) => setF(p => ({ ...p, [k]: v }));

  // first and last stops are always start and finish
  const normalized = useMemo(() => stops.map((s, i) => ({ ...s, kind: (i === 0 ? 'start' : i === stops.length - 1 ? 'finish' : s.kind === 'start' || s.kind === 'finish' ? 'pass' : s.kind) as StopKind })), [stops]);
  const located = normalized.filter(s => s.lat != null && s.lng != null);

  /* ---------- live route with the Routes API (debounced) ---------- */
  const routeKey = JSON.stringify([located.map(s => [s.lat, s.lng]), f.avoid_highways]);
  useEffect(() => {
    if (!isRide || located.length < 2) return;
    let cancelled = false;
    setRoute(r => ({ ...r, busy: true, error: false }));
    const timer = setTimeout(async () => {
      try {
        await loadGoogleMaps();
        const { Route } = (await google.maps.importLibrary('routes')) as google.maps.RoutesLibrary;
        const ll = (s: EStop) => ({ lat: s.lat!, lng: s.lng! });
        const { routes } = await Route.computeRoutes({
          origin: ll(located[0]), destination: ll(located[located.length - 1]),
          intermediates: located.slice(1, -1).map(s => ({ location: ll(s) })),
          travelMode: 'DRIVING', routeModifiers: { avoidHighways: f.avoid_highways }, language: 'it', region: 'it',
          fields: ['path', 'distanceMeters', 'durationMillis'],
        });
        const r = routes?.[0];
        if (cancelled) return;
        if (!r) throw new Error('no route');
        const full = (r.path ?? []).map(p => [+p.lat.toFixed(5), +p.lng.toFixed(5)] as [number, number]);
        const step = Math.max(1, Math.ceil(full.length / 500)); // keep ≤ ~500 points for storage
        const path = full.filter((_, i) => i % step === 0 || i === full.length - 1);
        setRoute({ distance_m: r.distanceMeters ?? null, duration_s: r.durationMillis ? Math.round(r.durationMillis / 1000) : null, path, busy: false, error: false });
      } catch {
        if (!cancelled) setRoute(r => ({ ...r, busy: false, error: true }));
      }
    }, 700);
    return () => { cancelled = true; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeKey, isRide]);

  /* ---------- stops: edit, reorder, drag ---------- */
  const listRef = useRef<HTMLOListElement>(null);
  const flip = useRef<Map<string, number>>(new Map());
  const snapshot = () => { flip.current = new Map([...(listRef.current?.querySelectorAll<HTMLElement>('.stop') ?? [])].map(e => [e.dataset.key!, e.getBoundingClientRect().top])); };
  useEffect(() => {
    if (!flip.current.size || matchMedia('(prefers-reduced-motion: reduce)').matches) { flip.current.clear(); return; }
    listRef.current?.querySelectorAll<HTMLElement>('.stop').forEach(e => {
      const d = (flip.current.get(e.dataset.key!) ?? 0) - e.getBoundingClientRect().top;
      if (d) e.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 220, easing: 'ease-out' });
    });
    flip.current.clear();
  }, [stops]);
  const move = (i: number, j: number) => { if (j < 0 || j >= stops.length) return; snapshot(); setStops(s => { const c = [...s]; const [x] = c.splice(i, 1); c.splice(j, 0, x); return c; }); say(t.form.moved); };
  const patch = (key: string, p: Partial<EStop>) => setStops(s => s.map(x => (x.key === key ? { ...x, ...p } : x)));
  const remove = (key: string) => setStops(s => (s.length > 2 ? s.filter(x => x.key !== key) : s));
  const add = () => { setStops(s => [...s.slice(0, -1), blank('pass'), s[s.length - 1]]); say(t.form.added); };

  const onGrip = useCallback((e: React.PointerEvent<HTMLButtonElement>, index: number) => {
    e.preventDefault();
    const g = e.currentTarget; const li = g.closest('.stop') as HTMLElement;
    const items = [...listRef.current!.querySelectorAll<HTMLElement>('.stop')];
    const rects = items.map(x => x.getBoundingClientRect()); const startY = e.clientY; let to = index;
    li.classList.add('dragging'); g.setPointerCapture(e.pointerId);
    const onMove = (ev: PointerEvent) => {
      const dy = ev.clientY - startY; li.style.transform = `translateY(${dy}px) scale(1.02)`;
      const mid = rects[index].top + rects[index].height / 2 + dy; to = index;
      rects.forEach((r, i) => { if (i < index && mid < r.top + r.height / 2) to = Math.min(to, i); if (i > index && mid > r.top + r.height / 2) to = Math.max(to, i); });
      const h = rects[index].height + 10;
      items.forEach((x, i) => { if (x === li) return; let ty = 0; if (index < to && i > index && i <= to) ty = -h; if (index > to && i < index && i >= to) ty = h; x.style.transition = 'transform .18s'; x.style.transform = ty ? `translateY(${ty}px)` : ''; });
    };
    const onUp = () => {
      g.removeEventListener('pointermove', onMove); g.removeEventListener('pointerup', onUp); g.removeEventListener('pointercancel', onUp);
      items.forEach(x => { x.style.transform = ''; x.style.transition = ''; }); li.classList.remove('dragging');
      if (to !== index) { setStops(s => { const c = [...s]; const [x] = c.splice(index, 1); c.splice(to, 0, x); return c; }); say(t.form.moved); }
    };
    g.addEventListener('pointermove', onMove); g.addEventListener('pointerup', onUp); g.addEventListener('pointercancel', onUp);
  }, []);

  /* ---------- links and save ---------- */
  const parts = rideLinks(normalized.map((s, i) => ({ ...s, position: i })), site.mapsLinks.maxWaypoints, { avoidHighways: f.avoid_highways });

  const payload = (status: 'draft' | 'published'): EventInput => ({
    ...f, status,
    stops: isRide ? normalized.map((s, i) => ({ position: i, kind: s.kind, name: s.name, address: s.address ?? '', lat: s.lat ?? null, lng: s.lng ?? null, placeId: s.placeId ?? null, time: s.time || null, note: s.note })) : [],
    distance_m: isRide ? route.distance_m : null, duration_s: isRide ? route.duration_s : null, route_path: isRide ? route.path : null,
    meeting_point: isRide ? (f.meeting_point || normalized[0]?.name || '') : f.meeting_point,
  });
  const save = (status: 'draft' | 'published') => start(async () => {
    setError('');
    const res = await saveEvent(initial.id ?? null, payload(status));
    if (res.error) { setError(res.error); if (res.field === 'title' || res.field === 'date') setTab('det'); return; }
    say(status === 'published' ? t.admin.published : t.admin.draftSaved);
    router.push(`/eventi/${res.id}`);
  });

  const order = isRide ? (['det', 'tap', 'pre'] as const) : (['det', 'pre'] as const);
  const goNext = () => { const i = order.indexOf(tab as never); if (i < order.length - 1) { setTab(order[i + 1]); scrollTo({ top: 0, behavior: 'smooth' }); } else save('published'); };
  const when = f.date && f.time ? new Date(`${f.date}T${f.time}:00`) : null;

  return (
    <div>
      <header className="sheethead" style={{ top: 64 }}>
        <div className="r">
          <h1>{initial.id ? f.title || t.common.edit : isRide ? t.admin.newRide : t.admin.newAperi}</h1>
          <span className="state" style={f.status === 'published' ? { background: 'var(--red)', color: '#fff' } : undefined}>{t.status[f.status]}</span>
        </div>
        <div className="steps" role="tablist" style={{ gridTemplateColumns: `repeat(${order.length},1fr)` }}>
          {order.map((k, i) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}><b>{i + 1}</b>{k === 'det' ? t.form.steps.details : k === 'tap' ? t.form.steps.stops : t.form.steps.preview}</button>
          ))}
        </div>
      </header>

      {tab === 'det' && (
        <section className="pane on" role="tabpanel">
          <label className="f"><span>{t.form.title}</span><input value={f.title} onChange={e => set('title', e.target.value)} maxLength={120} required /></label>
          <div className="two">
            <label className="f"><span>{t.form.date}</span><input type="date" value={f.date} onChange={e => set('date', e.target.value)} required /></label>
            <label className="f"><span>{isRide ? t.form.meetingTime : t.form.time}</span><input type="time" value={f.time} onChange={e => set('time', e.target.value)} required /></label>
          </div>
          {isRide ? (
            <>
              <label className="f"><span>{t.form.meetingPoint}</span><input value={f.meeting_point} onChange={e => set('meeting_point', e.target.value)} list="fav" maxLength={160} /></label>
              <datalist id="fav">{site.favouritePlaces.map(p => <option key={p.name} value={p.name} />)}</datalist>
              <div className="f" style={{ marginBottom: 14 }}>
                <span style={{ display: 'block', font: '700 14px/1.2 var(--body)', marginBottom: 6 }}>{t.form.difficulty}</span>
                <div className="pick" role="group" aria-label={t.form.difficulty}>
                  {site.difficulties.map(d => <button type="button" key={d} aria-pressed={f.difficulty === d} onClick={() => set('difficulty', d)}>{t.difficulty[d]}</button>)}
                </div>
              </div>
            </>
          ) : (
            <div className="f" style={{ marginBottom: 14 }}>
              <span style={{ display: 'block', font: '700 14px/1.2 var(--body)', marginBottom: 6 }}>{t.form.place}</span>
              <PlaceSearch value={f.place?.name ?? ''} placeholder={t.form.placeSearch} label={t.form.place} onPick={p => set('place', p)} />
              {f.place?.name && (
                <div className="card" style={{ marginTop: 8, overflow: 'clip' }}>
                  {f.place.lat != null && <RouteMap stops={[{ lat: f.place.lat, lng: f.place.lng, kind: 'finish', name: f.place.name, label: '★' }]} height={180} />}
                  <div className="pad"><b>{f.place.name}</b><p className="small muted">{f.place.address}</p>
                    <a className="btn btn-ghost btn-sm" style={{ marginTop: 8 }} href={placeUrl(f.place)} target="_blank" rel="noopener"><Icon name="ext" />{t.event.openInMaps}</a></div>
                </div>
              )}
            </div>
          )}
          <div className="two">
            <label className="f"><span>{t.form.max} ({t.common.optional})</span><input type="number" inputMode="numeric" min={1} max={500} value={f.max_participants ?? ''} onChange={e => set('max_participants', e.target.value ? Number(e.target.value) : null)} /></label>
            <label className="f"><span>{t.form.deadline} ({t.common.optional})</span><input type="date" value={f.deadline_date ?? ''} onChange={e => set('deadline_date', e.target.value || null)} /></label>
          </div>
          <label className="f"><span>{t.form.description}</span><textarea rows={5} value={f.description} onChange={e => set('description', e.target.value)} maxLength={4000} /></label>
        </section>
      )}

      {tab === 'tap' && isRide && (
        <section className="pane on" role="tabpanel">
          <div className="card mapcard">
            <RouteMap stops={normalized} path={route.path} />
            <div className="stats" aria-live="polite">
              <div><b>{route.distance_m ? Math.round(route.distance_m / 1000) : '–'}</b><span>{t.form.km}</span></div>
              <div><b>{route.busy ? '…' : fmtDuration(route.duration_s).replace(' min', '′')}</b><span>{t.form.duration}</span></div>
              <div><b>{stops.length}</b><span>{t.form.stopsCount}</span></div>
            </div>
            {route.error && <p className="err" style={{ padding: '0 12px' }}>{t.form.routeError}</p>}
            <label className="toggle"><span>{t.form.avoidHighways}</span><span className="sw"><input type="checkbox" checked={f.avoid_highways} onChange={e => set('avoid_highways', e.target.checked)} /><i /></span></label>
          </div>

          <ol className="stops" ref={listRef} aria-label={t.event.stops}>
            {normalized.map((s, i) => {
              const fixed = s.kind === 'start' || s.kind === 'finish';
              return (
                <li key={s.key} data-key={s.key} className={`card stop s-${s.kind}`}>
                  <div className="badge" aria-hidden>{fixed ? <Icon name={STOP_ICON[s.kind]} /> : i}</div>
                  <div className="name">
                    <PlaceSearch value={s.name} label={`${t.stops[s.kind]} ${fixed ? '' : i}`} placeholder={s.kind === 'start' ? t.form.startPh : s.kind === 'finish' ? t.form.finishPh : t.form.stopName}
                      onPick={p => patch(s.key, { name: p.name, address: p.address ?? '', lat: p.lat, lng: p.lng, placeId: p.placeId })} />
                  </div>
                  {fixed ? <div className="types"><span className="chip"><Icon name={STOP_ICON[s.kind]} />{t.stops[s.kind]}</span></div> : (
                    <div className="types" role="group" aria-label={t.form.stopType}>
                      {TYPES.map(k => <button type="button" key={k} className={`s-${k}`} aria-pressed={s.kind === k} onClick={() => patch(s.key, { kind: k })}><Icon name={STOP_ICON[k]} />{t.stops[k]}</button>)}
                    </div>
                  )}
                  <div className="extra">
                    <input type="time" value={s.time} onChange={e => patch(s.key, { time: e.target.value })} aria-label={t.form.stopTime} />
                    <input value={s.note} onChange={e => patch(s.key, { note: e.target.value })} placeholder={`${t.form.stopNote} (${t.common.optional})`} aria-label={t.form.stopNote} maxLength={300} />
                  </div>
                  <div className="tools">
                    <button type="button" className="tb grip" onPointerDown={e => onGrip(e, i)} aria-label={t.form.drag}><Icon name="grip" /></button>
                    <button type="button" className="tb" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={t.form.moveUp}><Icon name="up" /></button>
                    <button type="button" className="tb" onClick={() => move(i, i + 1)} disabled={i === stops.length - 1} aria-label={t.form.moveDown}><Icon name="down" /></button>
                    {stops.length > 2 && <button type="button" className="tb del" onClick={() => remove(s.key)} aria-label={t.form.removeStop}><Icon name="x" /><span>{t.form.removeStop}</span></button>}
                  </div>
                </li>
              );
            })}
          </ol>
          <button type="button" className="addstop" onClick={add}><Icon name="plus" />{t.form.addStop}</button>
          <MapsParts parts={parts} />
        </section>
      )}

      {tab === 'pre' && (
        <section className="pane on" role="tabpanel">
          <p className="note" style={{ margin: '0 0 10px' }}>{t.form.previewIntro}</p>
          <div className="pv-hero">
            <span className="chip"><Icon name={isRide ? 'moto' : 'aperitivo'} />{t.types[f.type]}{isRide && f.difficulty ? ` · ${t.difficulty[f.difficulty as 'media']}` : ''}</span>
            <h2>{f.title || '—'}</h2>
            <div className="pv-meta">
              <div><Icon name="cal" />{when ? `${fmtDate(when)}, ${f.time}` : '—'}</div>
              <div><Icon name="pin" />{isRide ? f.meeting_point || normalized[0]?.name : f.place?.name}</div>
              {isRide && <div><Icon name="road" />{route.distance_m ? Math.round(route.distance_m / 1000) : '–'} km · {fmtDuration(route.duration_s)}{f.avoid_highways ? ` · ${t.event.avoidHighways}` : ''}</div>}
            </div>
          </div>
          {f.description && <p style={{ margin: '14px 2px', whiteSpace: 'pre-wrap' }}>{f.description}</p>}
          {isRide ? (
            <>
              <div className="card" style={{ overflow: 'clip', margin: '14px 0' }}><RouteMap stops={normalized} path={route.path} height={220} /></div>
              <StopsRoad stops={normalized} />
              <MapsParts parts={parts} />
            </>
          ) : f.place?.name && <div className="card pad" style={{ marginTop: 14 }}><b>{f.place.name}</b><p className="small muted">{f.place.address}</p></div>}
        </section>
      )}

      {error && <p className="err" role="alert" style={{ padding: '0 12px' }}>{error}</p>}
      <div className="bar">
        <button className="btn btn-ghost" onClick={() => save('draft')} disabled={pending}>{t.admin.saveDraft}</button>
        <button className="btn btn-red" onClick={goNext} disabled={pending}>{tab === 'pre' ? t.admin.publish : t.form.next}</button>
      </div>
      <div className={`toast${toast ? ' on' : ''}`} role="status">{toast}</div>
    </div>
  );
}

export function MapsParts({ parts }: { parts: { index: number; url: string; points: Place[] }[] }) {
  if (!parts.length) return null;
  return (
    <div className="card links">
      <h3><Icon name="pin" style={{ color: 'var(--red)' }} />{t.form.mapsTitle}</h3>
      <p>{parts.length > 1 ? fmt(t.event.mapsParts, { max: site.mapsLinks.maxWaypoints, n: parts.length }) : t.event.mapsOne}</p>
      {parts.map(p => (
        <a key={p.index} className="part" href={p.url} target="_blank" rel="noopener">
          <Icon name="ext" /><b>{parts.length > 1 ? fmt(t.event.part, { n: p.index + 1 }) : t.event.openInMaps}</b>
          <span>{fmt(t.event.partStops, { from: p.points[0].name, to: p.points[p.points.length - 1].name })}</span>
        </a>
      ))}
    </div>
  );
}

export function StopsRoad({ stops }: { stops: (Place & { kind: StopKind; time?: string | null; note?: string })[] }) {
  return (
    <div className="card" style={{ padding: 14 }}>
      <h3>{t.event.stops}</h3>
      <ol className="road">
        {stops.map((s, i) => (
          <li key={i} className={`s-${s.kind}`}>
            <time>{s.time ?? ''}</time>
            <span className="dot"><Icon name={STOP_ICON[s.kind]} /></span>
            <div><h4>{s.name || '—'}</h4><p>{t.stops[s.kind]}{s.note ? ` · ${s.note}` : ''}</p></div>
          </li>
        ))}
      </ol>
    </div>
  );
}
