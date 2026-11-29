/**
 * Creates (or promotes) the FIRST founder account.
 *   npm run create-founder -- tua@email.it "Nome Cognome" [password]
 * Without a password, the founder receives an email to choose it (password reset link).
 */
import { admin } from './_env';

async function main() {
  const [email, fullName = 'Fondatrice', password] = process.argv.slice(2);
  if (!email || !email.includes('@')) { console.error('Uso: npm run create-founder -- email@esempio.it "Nome Cognome" [password]'); process.exit(1); }
  const sb = admin();
  const { data: list } = await sb.auth.admin.listUsers({ perPage: 1000 });
  let user = list?.users.find(u => u.email?.toLowerCase() === email.toLowerCase());
  if (!user) {
    const { data, error } = await sb.auth.admin.createUser({ email, password: password ?? crypto.randomUUID() + 'Aa1!', email_confirm: true, user_metadata: { full_name: fullName } });
    if (error) throw error;
    user = data.user;
    console.log('Account creato:', email);
  } else console.log('Account già esistente, lo promuovo:', email);
  const { error } = await sb.from('profiles').update({ role: 'founder', status: 'active', full_name: fullName, privacy_accepted_at: new Date().toISOString() }).eq('id', user!.id);
  if (error) throw error;
  if (!password) {
    const site = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
    await sb.auth.resetPasswordForEmail(email, { redirectTo: `${site}/auth/callback?next=/password/nuova` });
    console.log('Ti abbiamo mandato una email per scegliere la password.');
  }
  console.log('✓ Fondatrice pronta. Accedi su /accedi');
}
main().catch(e => { console.error(e.message ?? e); process.exit(1); });
