import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireMember } from '@/lib/auth';
import { supabaseServer } from '@/lib/supabase/server';
import { signPhotos } from '@/lib/data';
import { eventsOfYear, archiveYears, yearSummary } from '@/lib/archive';
import { fmtShort, fmtDuration, zonedToUtc } from '@/lib/dates';
import { Icon, STOP_ICON } from '@/components/Icon';
import { EventListItem } from '@/components/EventListItem';
import { RouteThumb } from '@/components/RouteThumb';
import { site } from '../../../../../config/site';
import { t, fmt } from '@messages/it';
import type { EventRow, StopKind } from '@/lib/types';

export const dynamic = 'force-dynamic';
export async function generateMetadata({ params }: { params: Promise<{ anno: string }> }) { return { title: `Archivio ${(await params).anno}` }; }

const MESI = ['G', 'F', 'M', 'A', 'M', 'G', 'L', 'A', 'S', 'O', 'N', 'D'];

export default async function YearArchive({ params }: { params: Promise<{ anno: string }> }) {
  const year = Number((await params).anno);
  if (!Number.isInteger(year) || year < site.firstYear || year > 2100) notFound();
  await requireMember();
  const sb = await supabaseServer();
  const now = new Date();
  const [{ data: all }, { data: yearEvents }] = await Promise.all([
    sb.from('events').select('id,type,status,starts_at,distance_m').in('status', ['published', 'completed']),
    sb.from('events').select('*').in('status', ['published', 'completed'])
      .gte('starts_at', zonedToUtc(`${year}-01-01`, '00:00')).lt('starts_at', zonedToUtc(`${year + 1}-01-01`, '00:00')).order('starts_at'),
  ]);
  const evs = eventsOfYear((yearEvents ?? []) as EventRow[], year);
  const ids = evs.map(e => e.id);
  const [{ data: stops }, { data: people }, { data: photos }] = ids.length ? await Promise.all([
    sb.from('event_stops').select('event_id,name,kind,position,lat,lng').in('event_id', ids).order('position'),
    sb.from('participants').select('event_id,user_id,status,guest_name,full_name,nickname').in('event_id', ids),
    sb.from('photos').select('id,event_id,path,thumb_path').in('event_id', ids).order('created_at'),
  ]) : [{ data: [] }, { data: [] }, { data: [] }];
  const summary = yearSummary(evs, (people ?? []).map(p => ({ ...p, name: p.nickname || p.full_name })), stops ?? [], year, now);
  const years = archiveYears((all ?? []) as EventRow[], now, site.firstYear);
  const rides = evs.filter(e => e.type === 'ride');
  const others = evs.filter(e => e.type !== 'ride');
  // cover: chosen cover photo, else first photo of the ride
  const coverPick = rides.map(r => (photos ?? []).find(p => p.id === r.cover_photo_id) ?? (photos ?? []).find(p => p.event_id === r.id)).filter(Boolean) as { id: string; event_id: string; path: string; thumb_path: string }[];
  const covers = new Map((await signPhotos(coverPick)).map(p => [p.event_id, p.thumb]));
  const count = (id: string) => (people ?? []).filter(p => p.event_id === id && p.status === 'confirmed').reduce((a, p) => a + 1 + (p.guest_name ? 1 : 0), 0);
  const maxMonth = Math.max(1, ...summary.byMonth.map(m => m.rides + m.aperilitas));
  const maxActive = Math.max(1, ...summary.mostActive.map(m => m.count));

  return (
    <div className="page stack">
      <h1>{t.archive.title}</h1>
      <nav className="tabsline" aria-label={t.archive.year}>
        {years.map(y => <Link key={y} href={`/archivio/${y}`} aria-current={y === year ? 'page' : undefined}>{y}</Link>)}
      </nav>

      <h2>{fmt(t.archive.rides, { year })}</h2>
      {rides.length ? (
        <div className="grid-cards stack">
          {rides.map(r => {
            const rs = (stops ?? []).filter(s => s.event_id === r.id);
            const kinds = rs.map(s => s.kind as StopKind).filter(k => k === 'coffee' || k === 'photo' || k === 'lunch');
            const cover = covers.get(r.id);
            return (
              <Link key={r.id} href={`/eventi/${r.id}`} className="card ridecard">
                <div className="cover">
                  {cover ? <img src={cover} alt="" loading="lazy" /> : null}
                  <RouteThumb path={r.route_path} stops={rs} overlay={!!cover} />
                </div>
                <div className="body">
                  <div className="row small muted"><span>{fmtShort(r.starts_at)}</span>{r.is_example && <span className="tag ex">{t.common.exampleBadge}</span>}</div>
                  <h3 style={{ margin: '2px 0 6px' }}>{r.title}</h3>
                  <div className="meta">
                    <span><Icon name="road" />{r.distance_m ? `${Math.round(r.distance_m / 1000)} km` : '–'}</span>
                    <span><Icon name="clock" />{fmtDuration(r.duration_s)}</span>
                    <span><Icon name="user" />{count(r.id)}</span>
                    <span className="stopicons">{(['coffee', 'photo', 'lunch'] as const).filter(k => kinds.includes(k)).map(k => <span key={k} className={`s-${k}`} title={`${kinds.filter(x => x === k).length} × ${t.stops[k]}`}><Icon name={STOP_ICON[k]} /></span>)}</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      ) : <p className="muted">{t.archive.empty}</p>}

      {others.length > 0 && <>
        <h2>{t.archive.others}</h2>
        <div className="evlist">{others.map(e => <EventListItem key={e.id} e={{ ...e, count: count(e.id) }} />)}</div>
      </>}

      <h2>{fmt(t.archive.summary, { year })}</h2>
      <div className="statgrid">
        <div className="card stat"><b>{summary.events}</b><span>{t.archive.stat.events}</span></div>
        <div className="card stat"><b>{summary.totalKm}</b><span>{t.archive.stat.km}</span></div>
        <div className="card stat"><b>{summary.participants}</b><span>{t.archive.stat.participants}</span></div>
        <div className="card stat"><b>{summary.uniqueMembers}</b><span>{t.archive.stat.members}</span></div>
      </div>
      <div className="card pad">
        <h3>{t.archive.byMonth}</h3>
        <div className="months" style={{ marginTop: 10 }} role="img" aria-label={summary.byMonth.map((m, i) => `${MESI[i]}: ${m.rides} giri, ${m.aperilitas} aperilitas`).join('; ')}>
          {summary.byMonth.map((m, i) => (
            <div key={i}>
              <small>{MESI[i]}</small>
              <i style={{ height: `${(m.rides / maxMonth) * 70}px`, background: 'var(--red)' }} />
              <i style={{ height: `${(m.aperilitas / maxMonth) * 70}px`, background: 'var(--plum)' }} />
            </div>
          ))}
        </div>
        <div className="legend" style={{ padding: '10px 0 0' }}><span className="chip t-giro"><Icon name="moto" />{t.types.ride}</span><span className="chip t-aperi"><Icon name="aperitivo" />{t.types.aperilitas}</span></div>
      </div>
      {summary.mostActive.length > 0 && <div className="card pad">
        <h3>{t.archive.mostActive}</h3>
        {summary.mostActive.map(m => <div key={m.name} className="hbar"><span>{m.name}</span><i style={{ width: `${(m.count / maxActive) * 100}%` }} /><b>{m.count}</b></div>)}
      </div>}
      {summary.topStops.length > 0 && <div className="card pad">
        <h3>{t.archive.topStops}</h3>
        {summary.topStops.map(s => <div key={s.name} className={`hbar s-${s.kind}`}><span><Icon name={STOP_ICON[s.kind]} style={{ width: 16, height: 16, color: 'var(--c)' }} /> {s.name}</span><i style={{ width: `${(s.count / summary.topStops[0].count) * 100}%` }} /><b>{s.count}</b></div>)}
      </div>}
    </div>
  );
}
