import { redirect } from 'next/navigation';
import { requireMember } from '@/lib/auth';
import { listEvents } from '@/lib/data';
import { nextEvent } from '@/lib/countdown';
import { t } from '@messages/it';

export const dynamic = 'force-dynamic';
/** "Next event" in the menu: opens the next upcoming event directly. */
export default async function Next() {
  await requireMember();
  const ev = nextEvent(await listEvents({ fromIso: new Date().toISOString() }), new Date());
  if (ev) redirect(`/eventi/${ev.id}`);
  return <div className="page"><h1>{t.home.nextEvent}</h1><p className="card pad">{t.home.noEvents}</p></div>;
}
