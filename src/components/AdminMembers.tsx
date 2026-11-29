'use client';
import { useActionState, useTransition } from 'react';
import { setMember, createInvite, deleteInvite } from '@/app/(app)/admin/actions';
import { Submit } from './ActionForm';
import { CopyButton } from './CopyButton';
import { t, fmt } from '@messages/it';

export function MemberButtons({ id, role, status, invite }: { id?: string; role?: string; status?: string; invite?: string }) {
  const [pending, start] = useTransition();
  if (invite) return <button className="btn btn-line btn-sm" disabled={pending} onClick={() => start(() => deleteInvite(invite))}>{t.common.delete}</button>;
  const b = (label: string, c: Parameters<typeof setMember>[1], ask?: boolean) =>
    <button className="btn btn-ghost btn-sm" disabled={pending} onClick={() => (!ask || confirm(`${label}?`)) && start(() => setMember(id!, c))}>{label}</button>;
  return (
    <div className="row" style={{ marginTop: 6 }}>
      {status === 'pending' && b(t.admin.approve, 'approve')}
      {status === 'active' && role === 'member' && b(t.admin.promote, 'promote', true)}
      {status === 'active' && role === 'founder' && b(t.admin.demote, 'demote', true)}
      {status === 'active' && b(t.admin.deactivate, 'deactivate', true)}
      {status === 'disabled' && b(t.admin.reactivate, 'reactivate')}
    </div>
  );
}

export function InviteBox({ siteUrl }: { siteUrl: string }) {
  const [state, run] = useActionState(createInvite, undefined);
  const link = state?.ok ? `${siteUrl}/registrati?codice=${state.ok}` : '';
  const text = state?.ok ? fmt(t.admin.inviteText, { code: state.ok, url: link }) : '';
  return (
    <section className="card pad">
      <h3>{t.admin.inviteCreate}</h3>
      <form action={run} style={{ marginTop: 10 }}>
        <div className="two">
          <label className="f"><span>{t.admin.inviteUses}</span><input name="max_uses" type="number" inputMode="numeric" min={1} max={200} defaultValue={1} /></label>
          <label className="f"><span>{t.admin.inviteExpires}</span><input name="expires" type="date" /></label>
        </div>
        <label className="f"><span>Nota ({t.common.optional})</span><input name="note" maxLength={80} placeholder="es. per Giulia" /></label>
        <Submit label={t.admin.inviteCreate} />
      </form>
      {state?.error && <p className="err">{state.error}</p>}
      {state?.ok && (
        <div className="notice" style={{ marginTop: 10 }}>
          <p style={{ font: '800 26px/1.1 var(--display)', letterSpacing: '.04em' }}>{state.ok}</p>
          <div className="grid2" style={{ marginTop: 8 }}>
            <CopyButton text={text} label="Copia invito" />
            <a className="btn btn-ghost" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener">WhatsApp</a>
          </div>
        </div>
      )}
    </section>
  );
}
