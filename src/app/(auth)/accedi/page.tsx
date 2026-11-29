import Link from 'next/link';
import { ActionForm } from '@/components/ActionForm';
import { AuthHero } from '@/components/AuthHero';
import { login, magicLink } from '../actions';
import { t } from '@messages/it';

export const metadata = { title: 'Accedi' };

export default async function Login({ searchParams }: { searchParams: Promise<{ da?: string; errore?: string }> }) {
  const sp = await searchParams;
  return (
    <main className="authwrap">
      <AuthHero title={t.auth.loginTitle} />
      {sp.errore && <p className="notice red">{t.auth.errors.generic}</p>}
      <ActionForm action={login} submit={t.auth.login}>
        <input type="hidden" name="next" value={sp.da ?? '/'} />
        <label className="f"><span>{t.auth.email}</span><input name="email" type="email" inputMode="email" autoComplete="email" required /></label>
        <label className="f"><span>{t.auth.password}</span><input name="password" type="password" autoComplete="current-password" required /></label>
      </ActionForm>
      <p className="row" style={{ justifyContent: 'space-between', margin: '12px 0' }}>
        <Link href="/password">{t.auth.forgot}</Link>
        <Link href="/registrati">{t.auth.register}</Link>
      </p>
      <details className="card pad">
        <summary style={{ cursor: 'pointer', fontWeight: 700, minHeight: 32 }}>{t.auth.magicLink}</summary>
        <ActionForm action={magicLink} submit={t.auth.magicLink} hideOnOk>
          <label className="f" style={{ marginTop: 10 }}><span>{t.auth.email}</span><input name="email" type="email" inputMode="email" autoComplete="email" required /></label>
        </ActionForm>
      </details>
    </main>
  );
}
