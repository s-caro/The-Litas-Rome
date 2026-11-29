import { redirect } from 'next/navigation';
import { getMe } from '@/lib/auth';
import { redeemSavedInvite, logout } from '../actions';
import { AuthHero } from '@/components/AuthHero';
import { t } from '@messages/it';

export const dynamic = 'force-dynamic';
export default async function Pending() {
  let me = await getMe();
  if (!me) redirect('/accedi');
  if (me.profile.status === 'pending' && (await redeemSavedInvite())) me = await getMe();
  if (me?.profile.status === 'active') redirect('/');
  return (
    <main className="authwrap">
      <AuthHero title={t.auth.pendingTitle} />
      <p className="notice">{me?.profile.status === 'disabled' ? t.auth.disabledText : t.auth.pendingText}</p>
      <form action={logout} style={{ marginTop: 16 }}><button className="btn btn-ghost btn-block">{t.nav.logout}</button></form>
    </main>
  );
}
