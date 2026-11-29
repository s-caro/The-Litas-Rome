import Link from 'next/link';
import { ActionForm } from '@/components/ActionForm';
import { AuthHero } from '@/components/AuthHero';
import { register } from '../actions';
import { t } from '@messages/it';

export const metadata = { title: 'Registrati' };

export default async function Register({ searchParams }: { searchParams: Promise<{ codice?: string }> }) {
  const { codice } = await searchParams;
  return (
    <main className="authwrap">
      <AuthHero title={t.auth.registerTitle} />
      <p className="muted" style={{ marginBottom: 14 }}>{t.auth.registerIntro}</p>
      <ActionForm action={register} submit={t.auth.createAccount} hideOnOk>
        <label className="f"><span>{t.auth.inviteCode} ({t.common.optional})</span><input name="invite" defaultValue={codice ?? ''} autoCapitalize="characters" autoComplete="off" /></label>
        <label className="f"><span>{t.auth.fullName}</span><input name="full_name" autoComplete="name" required maxLength={80} /></label>
        <label className="f"><span>{t.auth.nickname} ({t.common.optional})</span><input name="nickname" maxLength={40} /></label>
        <label className="f"><span>{t.auth.email}</span><input name="email" type="email" inputMode="email" autoComplete="email" required /></label>
        <label className="f"><span>{t.auth.newPassword}</span><input name="password" type="password" autoComplete="new-password" minLength={10} required /></label>
        <label className="check"><input type="checkbox" name="privacy" required /><span>{t.auth.privacyAccept} <Link href="/privacy" target="_blank">{t.privacy.title}</Link></span></label>
      </ActionForm>
      <p style={{ marginTop: 12 }}><Link href="/accedi">← {t.auth.login}</Link></p>
    </main>
  );
}
