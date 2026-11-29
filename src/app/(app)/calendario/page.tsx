import { requireMember } from '@/lib/auth';
import { listEvents } from '@/lib/data';
import { yearInZone, monthInZone } from '@/lib/dates';
import { Calendar } from '@/components/Calendar';
import { EventListItem } from '@/components/EventListItem';
import { t } from '@messages/it';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Calendario' };

export default async function CalendarPage() {
  const me = await requireMember();
  const now = new Date(); const y = yearInZone(now);
  const events = await listEvents({ fromIso: new Date(Date.UTC(y - 1, 0, 1)).toISOString(), toIso: new Date(Date.UTC(y + 2, 0, 1)).toISOString(), includeDrafts: me.profile.role === 'founder' });
  const up = events.filter(e => new Date(e.starts_at) > now);
  return (
    <div className="page stack">
      <h1>{t.nav.calendar}</h1>
      <Calendar events={events} initial={{ y, m: monthInZone(now) }} showTitle={false} />
      <h2 style={{ marginTop: 8 }}>{t.home.upcoming}</h2>
      <div className="evlist">{up.map(e => <EventListItem key={e.id} e={e} />)}</div>
    </div>
  );
}
