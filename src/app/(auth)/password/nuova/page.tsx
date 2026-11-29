import Link from 'next/link';
import { ActionForm } from '@/components/ActionForm';
import { AuthHero } from '@/components/AuthHero';
import { setPassword } from '../../actions';
import { t } from '@messages/it';

export const metadata = { title: 'Nuova password' };
export default function NewPassword() {
  return (
    <main className="authwrap">
      <AuthHero title={t.auth.resetTitle} />
      <ActionForm action={setPassword} submit={t.auth.setPassword}>
        <label className="f"><span>{t.auth.newPassword}</span><input name="password" type="password" autoComplete="new-password" minLength={10} required /></label>
      </ActionForm>
      <p style={{ marginTop: 12 }}><Link href="/">← {t.nav.home}</Link></p>
    </main>
  );
}
