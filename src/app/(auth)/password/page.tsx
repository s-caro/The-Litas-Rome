import Link from 'next/link';
import { ActionForm } from '@/components/ActionForm';
import { AuthHero } from '@/components/AuthHero';
import { requestReset } from '../actions';
import { t } from '@messages/it';

export const metadata = { title: 'Password' };
export default function Reset() {
  return (
    <main className="authwrap">
      <AuthHero title={t.auth.resetTitle} />
      <p className="muted" style={{ marginBottom: 14 }}>{t.auth.resetIntro}</p>
      <ActionForm action={requestReset} submit={t.auth.sendReset} hideOnOk>
        <label className="f"><span>{t.auth.email}</span><input name="email" type="email" inputMode="email" autoComplete="email" required /></label>
      </ActionForm>
      <p style={{ marginTop: 12 }}><Link href="/accedi">← {t.auth.login}</Link></p>
    </main>
  );
}
