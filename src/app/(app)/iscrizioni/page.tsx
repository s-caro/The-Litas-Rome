import { requireMember } from '@/lib/auth';
import { mySignups } from '@/lib/data';
import { EventListItem } from '@/components/EventListItem';
import { t } from '@messages/it';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Le mie iscrizioni' };

export default async function MySignups() {
  const me = await requireMember();
  const rows = (await mySignups(me.userId)).filter(r => r.events).sort((a, b) => +new Date(a.events.starts_at) - +new Date(b.events.starts_at));
  const now = Date.now();
  const up = rows.filter(r => +new Date(r.events.starts_at) > now);
  const past = rows.filter(r => +new Date(r.events.starts_at) <= now).reverse();
  const extra = (r: (typeof rows)[number]) => <span className={`tag${r.status === 'waitlist' ? ' red' : ''}`}>{r.status === 'waitlist' ? t.event.waitlist : '✓'}{r.guest_name ? ' · +1' : ''}{r.lunch ? ' · 🍴' : ''}</span>;
  return (
    <div className="page stack">
      <h1>{t.mySignups.title}</h1>
      {!rows.length && <p className="card pad">{t.mySignups.none}</p>}
      {up.length > 0 && <><h2>{t.mySignups.upcoming}</h2><div className="evlist">{up.map(r => <EventListItem key={r.event_id} e={r.events} extra={extra(r)} />)}</div></>}
      {past.length > 0 && <><h2>{t.mySignups.past}</h2><div className="evlist">{past.map(r => <EventListItem key={r.event_id} e={r.events} extra={extra(r)} />)}</div></>}
    </div>
  );
}
