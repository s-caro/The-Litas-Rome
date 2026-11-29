import { initial } from '@/lib/names';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireMember } from '@/lib/auth';
import { getEvent, signPhotos, signOne } from '@/lib/data';
import { forecast } from '@/lib/server/weather';
import { rideLinks, placeUrl } from '@/lib/maps-links';
import { fmtDate, fmtTime, fmtDuration } from '@/lib/dates';
import { totals } from '@/lib/exports';
import { Icon, TYPE_ICON } from '@/components/Icon';
import { RouteMap } from '@/components/maps/RouteMap';
import { MapsParts, StopsRoad } from '@/components/EventEditor';
import { SignupForm } from '@/components/SignupForm';
import { Gallery, type GPhoto } from '@/components/Gallery';
import { PhotoUploader } from '@/components/PhotoUploader';
import { CopyButton, PrintButton } from '@/components/CopyButton';
import { site } from '../../../../../config/site';
import { t, fmt } from '@messages/it';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const d = await getEvent((await params).id);
  return { title: d?.event.title ?? 'Evento' };
}

export default async function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const me = await requireMember();
  const data = await getEvent(id);
  if (!data) notFound();
  const { event: e, stops, participants, photos } = data;
  const isRide = e.type === 'ride';
  const isFounder = me.profile.role === 'founder';
  const start = new Date(e.starts_at);
  const now = new Date();
  const deadline = new Date(e.signup_deadline ?? e.starts_at);
  const open = e.status === 'published' && now < deadline;
  const tot = totals(participants);
  const full = e.max_participants != null && tot.total >= e.max_participants;
  const confirmed = participants.filter(p => p.status === 'confirmed');
  const waiting = participants.filter(p => p.status === 'waitlist').sort((a, b) => (a.queued_at ?? '').localeCompare(b.queued_at ?? ''));
  const mineRow = participants.find(p => p.user_id === me.userId);
  const mine = mineRow ? { status: mineRow.status as 'confirmed' | 'waitlist', guest_name: mineRow.guest_name, lunch: mineRow.lunch, guest_lunch: mineRow.guest_lunch, notes: mineRow.notes, position: waiting.findIndex(w => w.user_id === me.userId) + 1 } : null;
  const parts = isRide ? rideLinks(stops, site.mapsLinks.maxWaypoints, { avoidHighways: e.avoid_highways }) : [];
  const loc = isRide ? stops.find(s => s.lat != null) : e.place;
  const weather = loc?.lat != null && loc?.lng != null ? await forecast(loc.lat, loc.lng, e.starts_at) : null;
  const url = `${process.env.NEXT_PUBLIC_SITE_URL ?? ''}/eventi/${e.id}`;
  const wa = `https://wa.me/?text=${encodeURIComponent(fmt(t.event.shareText, { title: e.title, date: `${fmtDate(start)} ${fmtTime(start)}`, url }))}`;
  const stopsText = stops.map((s, i) => `${i + 1}. ${s.time ? s.time + ' ' : ''}${s.name} (${t.stops[s.kind]})${s.note ? ' - ' + s.note : ''}`).join('\n')
    + (parts.length ? '\n\n' + parts.map(p => `${parts.length > 1 ? fmt(t.event.part, { n: p.index + 1 }) : t.event.openInMaps}: ${p.url}`).join('\n') : '');
  const took = confirmed.some(p => p.user_id === me.userId) || isFounder;
  const canUpload = took && start.getTime() - now.getTime() < 864e5 && e.status !== 'cancelled' && e.status !== 'draft';
  const signed = await signPhotos(photos);
  const names = new Map(participants.map(p => [p.user_id, p.nickname || p.full_name]));
  const gallery: GPhoto[] = signed.map(p => ({ id: p.id, url: p.url, thumb: p.thumb, width: p.width, height: p.height, by: names.get(p.user_id) ?? 'Litas', mine: p.user_id === me.userId, event_id: e.id }));
  const cover = e.cover_photo_id ? await signOne(photos.find(p => p.id === e.cover_photo_id)?.path) : null;

  return (
    <article className="page stack">
      <div className="pv-hero" style={cover ? { backgroundImage: `linear-gradient(180deg,rgba(23,20,18,.2),rgba(23,20,18,.92)),url(${cover})`, backgroundSize: 'cover', backgroundPosition: 'center', paddingTop: 120 } : undefined}>
        <div className="row">
          <span className="chip" style={!isRide ? { background: '#7B2D5B' } : undefined}><Icon name={TYPE_ICON[e.type]} />{t.types[e.type]}{e.difficulty ? ` · ${t.difficulty[e.difficulty as 'media']}` : ''}</span>
          {e.status !== 'published' && <span className="chip" style={{ background: '#F3EEE6', color: '#171412' }}>{t.status[e.status]}</span>}
          {e.is_example && <span className="chip" style={{ background: '#F49A5C', color: '#171412' }}>{t.common.exampleBadge}</span>}
        </div>
        <h2 style={{ fontSize: 40 }}>{e.title}</h2>
        <div className="pv-meta">
          <div><Icon name="cal" />{fmtDate(start)}, {isRide ? `${t.event.meeting.toLowerCase()} ` : ''}{fmtTime(start)}</div>
          <div><Icon name="pin" />{isRide ? e.meeting_point : e.place?.name}</div>
          {isRide && e.distance_m && <div><Icon name="road" />{Math.round(e.distance_m / 1000)} km · {fmtDuration(e.duration_s)}{e.avoid_highways ? ` · ${t.event.avoidHighways}` : ''}</div>}
          <div><Icon name="user" />{e.max_participants ? fmt(t.common.seats, { n: tot.total, max: e.max_participants }) : fmt(t.common.people, { n: tot.total })}{e.signup_deadline && open ? ` · ${fmt(t.event.deadline, { date: fmtDate(deadline, { day: 'numeric', month: 'short' }) })}` : ''}</div>
        </div>
      </div>

      {e.status === 'cancelled' && <p className="notice red">{t.event.cancelledBanner}</p>}
      {e.status === 'completed' && <div className="card pad" style={{ borderColor: 'var(--red)' }}><h3>{t.event.completedTitle}</h3><p style={{ marginTop: 4 }}>{t.event.completedText}</p></div>}

      {isFounder && (
        <div className="row noprint">
          <Link className="btn btn-ghost btn-sm" href={`/admin/eventi/${e.id}`}>{t.common.edit}</Link>
          <Link className="btn btn-ghost btn-sm" href={`/admin/eventi/${e.id}/iscritte`}>{t.admin.participants}</Link>
        </div>
      )}

      {weather && (
        <div className="card pad weather"><span style={{ fontSize: 32 }} aria-hidden>{weather.emoji}</span>
          <div><div className="small muted">{t.event.weather}</div><b>{weather.min}°–{weather.max}°</b> <span>{weather.label}{weather.rain != null ? ` · 💧 ${weather.rain}%` : ''}</span></div></div>
      )}

      {e.description && <p style={{ whiteSpace: 'pre-wrap' }}>{e.description}</p>}

      {isRide ? (
        <>
          <div className="card" style={{ overflow: 'clip' }}><RouteMap stops={stops} path={e.route_path} height={300} /></div>
          <StopsRoad stops={stops} />
          <MapsParts parts={parts} />
        </>
      ) : e.place && (
        <div className="card" style={{ overflow: 'clip' }}>
          {e.place.lat != null && <RouteMap stops={[{ lat: e.place.lat, lng: e.place.lng, kind: 'finish', name: e.place.name, label: '★' }]} height={200} />}
          <div className="pad"><h3>{e.place.name}</h3><p className="muted small">{e.place.address}</p>
            <a className="btn btn-red btn-sm" style={{ marginTop: 10 }} href={placeUrl(e.place)} target="_blank" rel="noopener"><Icon name="ext" />{t.event.openInMaps}</a></div>
        </div>
      )}

      <div className="grid2 noprint">
        <a className="btn btn-ghost" href={`/api/eventi/${e.id}/ics`}><Icon name="cal" />{t.event.addToCalendar}</a>
        <a className="btn btn-ghost" href={wa} target="_blank" rel="noopener"><Icon name="share" />WhatsApp</a>
        {isRide && <a className="btn btn-ghost" href={`/api/eventi/${e.id}/gpx`}><Icon name="road" />{t.event.gpx}</a>}
        {isRide && <CopyButton text={`${e.title}\n${fmtDate(start)} ${fmtTime(start)}\n\n${stopsText}`} label={t.event.copyStops} />}
        {isRide && <PrintButton label={t.event.print} />}
      </div>

      {(e.status === 'published' || mine) && e.status !== 'cancelled' && e.status !== 'completed' && (
        <div className="noprint"><SignupForm eventId={e.id} isRide={isRide} mine={mine} open={open} full={full} /></div>
      )}

      <section className="card pad">
        <h3>{t.event.participants} · {tot.total}</h3>
        {isRide && <p className="small muted">{fmt(t.admin.totals, { total: tot.total, members: tot.members, guests: tot.guests, lunch: tot.lunch, waitlist: tot.waitlist })}</p>}
        {confirmed.length ? (
          <ul className="list-plain" style={{ marginTop: 8 }}>
            {confirmed.map(p => (
              <li key={p.id} className="person">
                <span className="avatar" aria-hidden>{initial(p.nickname, p.full_name)}</span>
                <div style={{ flex: 1 }}><b>{p.nickname || p.full_name}</b>{p.bike_model && <div className="small muted">{p.bike_model}</div>}
                  {p.guest_name && <div className="small muted">+1 {p.guest_name}</div>}</div>
                {isRide && (p.lunch || p.guest_lunch) && <span className="tag s-lunch" style={{ color: 'var(--lunch)' }}><Icon name="lunch" />{(p.lunch ? 1 : 0) + (p.guest_name && p.guest_lunch ? 1 : 0)}</span>}
              </li>
            ))}
          </ul>
        ) : <p className="muted" style={{ marginTop: 6 }}>{t.event.nobodyYet}</p>}
        {waiting.length > 0 && <>
          <h4 style={{ margin: '12px 0 4px' }}>{t.event.waitlist} · {waiting.length}</h4>
          <ol style={{ margin: 0, paddingLeft: 20 }}>{waiting.map(p => <li key={p.id}>{p.nickname || p.full_name}{p.guest_name ? ` +1` : ''}</li>)}</ol>
        </>}
      </section>

      <section className="stack" aria-labelledby="ph">
        <h2 id="ph">{t.event.photos}</h2>
        {canUpload && (me.profile.photo_consent ? <PhotoUploader eventId={e.id} /> : <p className="notice">{t.photos.consentNeeded} <Link href="/profilo">{t.nav.profile}</Link></p>)}
        <Gallery photos={gallery} canModerate={isFounder} />
      </section>
    </article>
  );
}
