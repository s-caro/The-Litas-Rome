import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireFounder } from '@/lib/auth';
import { getEvent } from '@/lib/data';
import { totals } from '@/lib/exports';
import { fmtDate, fmtTime } from '@/lib/dates';
import { RemoveSignupButton } from '@/components/RemoveSignupButton';
import { PrintButton } from '@/components/CopyButton';
import { t, fmt } from '@messages/it';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Iscritte' };

export default async function Participants({ params }: { params: Promise<{ id: string }> }) {
  await requireFounder();
  const d = await getEvent((await params).id);
  if (!d) notFound();
  const { event: e, participants } = d;
  const tot = totals(participants);
  const rows = [...participants].sort((a, b) => (a.status === b.status ? 0 : a.status === 'confirmed' ? -1 : 1));
  return (
    <div className="page stack">
      <p className="noprint"><Link href={`/eventi/${e.id}`}>← {e.title}</Link></p>
      <h1>{t.admin.participants}</h1>
      <p><b>{e.title}</b> · {fmtDate(e.starts_at)} {fmtTime(e.starts_at)}</p>
      <p className="notice">{fmt(t.admin.totals, { total: tot.total, members: tot.members, guests: tot.guests, lunch: tot.lunch, waitlist: tot.waitlist })}</p>
      <div className="grid2 noprint">
        <a className="btn btn-red" href={`/api/eventi/${e.id}/csv`}>{t.admin.exportCsv}</a>
        <PrintButton label={t.admin.print} />
      </div>
      <div className="card" style={{ overflowX: 'auto' }}>
        <table className="list">
          <thead><tr><th>#</th><th>Nome</th><th>Ospite</th>{e.type === 'ride' && <th>Pranzo</th>}<th>Note</th><th className="noprint"></th></tr></thead>
          <tbody>
            {rows.map((p, i) => (
              <tr key={p.id} style={p.status === 'waitlist' ? { opacity: .65 } : undefined}>
                <td>{p.status === 'waitlist' ? 'attesa' : i + 1}</td>
                <td><b>{p.full_name}</b>{p.nickname ? <div className="small muted">{p.nickname}</div> : null}</td>
                <td>{p.guest_name ?? '—'}</td>
                {e.type === 'ride' && <td>{p.lunch ? 'sì' : 'no'}{p.guest_name ? ` / ${p.guest_lunch ? 'sì' : 'no'}` : ''}</td>}
                <td>{p.notes}</td>
                <td className="noprint"><RemoveSignupButton signupId={p.id} eventId={e.id} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
