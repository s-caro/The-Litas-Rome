import Link from 'next/link';
import { requireFounder } from '@/lib/auth';
import { listEvents } from '@/lib/data';
import { supabaseServer } from '@/lib/supabase/server';
import { EventListItem } from '@/components/EventListItem';
import { Icon } from '@/components/Icon';
import { t } from '@messages/it';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin' };

export default async function Admin() {
  await requireFounder();
  const events = await listEvents({ includeDrafts: true, fromIso: new Date(Date.now() - 60 * 864e5).toISOString() });
  const sb = await supabaseServer();
  const { count: pending } = await sb.from('profiles').select('id', { count: 'exact', head: true }).eq('status', 'pending');
  const drafts = events.filter(e => e.status === 'draft');
  const rest = events.filter(e => e.status !== 'draft');
  return (
    <div className="page stack">
      <h1>{t.admin.title}</h1>
      <div className="grid2">
        <Link className="btn btn-red" href="/admin/eventi/nuovo?tipo=giro"><Icon name="moto" />{t.admin.newRide}</Link>
        <Link className="btn btn-ghost" href="/admin/eventi/nuovo?tipo=aperilitas"><Icon name="aperitivo" />{t.admin.newAperi}</Link>
      </div>
      <Link className="card pad row" href="/admin/socie" style={{ textDecoration: 'none' }}>
        <Icon name="user" /><b>{t.admin.members} e {t.admin.invites.toLowerCase()}</b><span className="spacer" />
        {pending ? <span className="tag red">{pending} {t.admin.pending.toLowerCase()}</span> : null}
      </Link>
      {drafts.length > 0 && <><h2>{t.admin.drafts}</h2><div className="evlist">{drafts.map(e => <EventListItem key={e.id} e={e} />)}</div></>}
      <h2>{t.admin.events}</h2>
      <div className="evlist">{rest.map(e => <EventListItem key={e.id} e={e} />)}</div>
    </div>
  );
}
