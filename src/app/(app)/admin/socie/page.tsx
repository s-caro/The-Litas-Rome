import { initial } from '@/lib/names';
import { requireFounder } from '@/lib/auth';
import { supabaseServer } from '@/lib/supabase/server';
import { MemberButtons, InviteBox } from '@/components/AdminMembers';
import { fmtDate } from '@/lib/dates';
import { t } from '@messages/it';
import type { Profile } from '@/lib/types';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Socie' };

export default async function Members() {
  const me = await requireFounder();
  const sb = await supabaseServer();
  const [{ data: profiles }, { data: invites }] = await Promise.all([
    sb.from('profiles').select('*').order('created_at', { ascending: false }),
    sb.from('invites').select('*').order('created_at', { ascending: false }),
  ]);
  const list = (profiles ?? []) as Profile[];
  const group = (s: Profile['status']) => list.filter(p => p.status === s);
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? '';
  const Row = ({ p }: { p: Profile }) => (
    <li className="person" style={{ alignItems: 'flex-start' }}>
      <span className="avatar" aria-hidden>{initial(p.nickname, p.full_name)}</span>
      <div style={{ flex: 1 }}>
        <b>{p.full_name || '—'}</b> {p.role === 'founder' && <span className="tag red">fondatrice</span>}
        <div className="small muted">{p.email}{p.phone ? ` · ${p.phone}` : ''}{p.bike_model ? ` · ${p.bike_model}` : ''}</div>
        {p.id !== me.userId && <MemberButtons id={p.id} role={p.role} status={p.status} />}
      </div>
    </li>
  );
  return (
    <div className="page stack">
      <h1>{t.admin.members}</h1>
      {group('pending').length > 0 && <section className="card pad"><h3>{t.admin.pending}</h3><ul className="list-plain">{group('pending').map(p => <Row key={p.id} p={p} />)}</ul></section>}
      <InviteBox siteUrl={site} />
      {(invites ?? []).length > 0 && (
        <section className="card pad"><h3>{t.admin.invites}</h3>
          <ul className="list-plain">{(invites ?? []).map(i => (
            <li key={i.code} className="person"><code style={{ fontWeight: 700 }}>{i.code}</code><span className="small muted spacer">{i.uses}/{i.max_uses}{i.expires_at ? ` · ${fmtDate(i.expires_at, { day: 'numeric', month: 'short' })}` : ''} {i.note}</span><MemberButtons invite={i.code} /></li>
          ))}</ul>
        </section>
      )}
      <section className="card pad"><h3>{t.admin.members} · {group('active').length}</h3><ul className="list-plain">{group('active').map(p => <Row key={p.id} p={p} />)}</ul></section>
      {group('disabled').length > 0 && <section className="card pad"><h3>{t.admin.deactivate}</h3><ul className="list-plain">{group('disabled').map(p => <Row key={p.id} p={p} />)}</ul></section>}
    </div>
  );
}
