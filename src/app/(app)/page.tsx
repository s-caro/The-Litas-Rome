import Link from 'next/link';
import { requireMember } from '@/lib/auth';
import { listEvents } from '@/lib/data';
import { supabaseServer } from '@/lib/supabase/server';
import { nextEvent } from '@/lib/countdown';
import { yearInZone, monthInZone } from '@/lib/dates';
import { NextEventBox } from '@/components/Countdown';
import { Calendar } from '@/components/Calendar';
import { EventListItem } from '@/components/EventListItem';
import { Hero } from '@/components/Hero';
import { t, fmt } from '@messages/it';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const me = await requireMember();
  const now = new Date();
  const y = yearInZone(now);
  // this year and the next one, so the calendar and "next event" work around New Year
  const events = await listEvents({ fromIso: new Date(Date.UTC(y - 1, 11, 1)).toISOString(), toIso: new Date(Date.UTC(y + 2, 0, 1)).toISOString() });
  const next = nextEvent(events, now) ?? null;
  const sb = await supabaseServer();
  const { data: mine } = next ? await sb.from('signups').select('status').eq('event_id', next.id).eq('user_id', me.userId).neq('status', 'cancelled').maybeSingle() : { data: null };
  const upcoming = events.filter(e => new Date(e.starts_at) > now && e.status !== 'draft').slice(0, 4);
  // open the calendar on the current month, or on the next event's month if this one is empty
  const curHas = events.some(e => yearInZone(e.starts_at) === y && monthInZone(e.starts_at) === monthInZone(now));
  const initial = !curHas && next ? { y: yearInZone(next.starts_at), m: monthInZone(next.starts_at) } : { y, m: monthInZone(now) };
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? '';

  return (
    <>
      <Hero />
      <section className="band" aria-label={t.home.nextEvent}>
        <NextEventBox serverNow={now.getTime()} ev={next} signedUp={!!mine} shareUrl={next ? `${base}/eventi/${next.id}` : base} />
      </section>
      <section className="band" style={{ paddingTop: 4 }}>
        <Calendar events={events} initial={initial} />
      </section>
      <section className="band" style={{ paddingTop: 4 }} aria-labelledby="upTitle">
        <div className="sec-title"><h2 id="upTitle">{t.home.upcoming}</h2><Link href={`/archivio/${y}`}>{fmt(t.home.archiveLink, { year: y })}</Link></div>
        <div className="evlist">{upcoming.map(e => <EventListItem key={e.id} e={e} />)}</div>
      </section>
    </>
  );
}
