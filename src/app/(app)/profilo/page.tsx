import { initial } from '@/lib/names';
import Link from 'next/link';
import { requireMember } from '@/lib/auth';
import { signOne } from '@/lib/data';
import { ActionForm } from '@/components/ActionForm';
import { updateProfile, deleteAccount } from './actions';
import { logout } from '@/app/(auth)/actions';
import { t } from '@messages/it';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Profilo' };

export default async function ProfilePage() {
  const { profile: p } = await requireMember();
  const avatar = await signOne(p.avatar_path);
  return (
    <div className="page stack">
      <h1>{t.profile.title}</h1>
      <ActionForm action={updateProfile} submit={t.common.save} className="card pad">
        <div className="row" style={{ marginBottom: 14 }}>
          <span className="avatar" style={{ width: 72, height: 72, fontSize: 30 }}>{avatar ? <img src={avatar} alt="" /> : initial(p.nickname, p.full_name)}</span>
          <label className="f" style={{ flex: 1, margin: 0 }}><span>{t.profile.photo}</span><input type="file" name="avatar" accept="image/*" /></label>
        </div>
        <label className="f"><span>{t.auth.fullName}</span><input name="full_name" defaultValue={p.full_name} required maxLength={80} autoComplete="name" /></label>
        <label className="f"><span>{t.auth.nickname}</span><input name="nickname" defaultValue={p.nickname} maxLength={40} /></label>
        <label className="f"><span>{t.profile.bike}</span><input name="bike_model" defaultValue={p.bike_model} maxLength={80} placeholder="es. Royal Enfield Interceptor 650" /></label>
        <label className="f"><span>{t.profile.phone} ({t.common.optional})</span><input name="phone" type="tel" inputMode="tel" autoComplete="tel" defaultValue={p.phone ?? ''} /><small className="muted">{t.profile.phoneHint}</small></label>
        <label className="check"><input type="checkbox" name="photo_consent" defaultChecked={p.photo_consent} /><span>{t.profile.photoConsent}</span></label>
        <label className="check"><input type="checkbox" name="email_notifications" defaultChecked={p.email_notifications} /><span>{t.profile.emailNotifications}</span></label>
      </ActionForm>

      <div className="grid2">
        <Link className="btn btn-ghost" href="/iscrizioni">{t.nav.mySignups}</Link>
        <Link className="btn btn-ghost" href="/password/nuova">{t.profile.changePassword}</Link>
        <Link className="btn btn-ghost" href="/calendario">{t.nav.calendar}</Link>
        {p.role === 'founder' && <Link className="btn btn-ghost" href="/admin">{t.nav.admin}</Link>}
      </div>
      <form action={logout}><button className="btn btn-line btn-block">{t.nav.logout}</button></form>

      <section className="card pad">
        <h3>{t.profile.yourData}</h3>
        <p className="small muted" style={{ margin: '6px 0 10px' }}><Link href="/privacy">{t.privacy.title}</Link></p>
        <a className="btn btn-ghost btn-block" href="/api/me/export">{t.profile.export}</a>
        <details style={{ marginTop: 12 }}>
          <summary style={{ cursor: 'pointer', color: 'var(--red)', fontWeight: 700, minHeight: 32 }}>{t.profile.deleteAccount}</summary>
          <ActionForm action={deleteAccount} submit={t.profile.deleteAccount}>
            <p className="small" style={{ margin: '8px 0' }}>{t.profile.deleteConfirm}</p>
            <label className="f"><span className="sr">ELIMINA</span><input name="confirm" autoComplete="off" autoCapitalize="characters" /></label>
          </ActionForm>
        </details>
      </section>
    </div>
  );
}
