'use server';
/** Login, magic link, registration with invite, password reset, logout. */
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { supabaseServer } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { rateLimit, clientIp } from '@/lib/server/rate-limit';
import { t } from '@messages/it';

export type FormState = { error?: string; ok?: string } | undefined;
const site = () => process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
const email = z.email().max(200).transform(s => s.trim().toLowerCase());

async function limited(mail: string) {
  const ip = await clientIp();
  const a = await rateLimit(`login:ip:${ip}`, 20, 15 * 60);
  const b = await rateLimit(`login:mail:${mail}`, 8, 15 * 60);
  return !(a && b);
}

/** Only allow redirects to our own pages. */
function safeNext(v: FormDataEntryValue | null) {
  const s = typeof v === 'string' ? v : '';
  return s.startsWith('/') && !s.startsWith('//') ? s : '/';
}

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const p = z.object({ email, password: z.string().min(1).max(200) }).safeParse({ email: fd.get('email'), password: fd.get('password') });
  if (!p.success) return { error: t.auth.errors.invalid };
  if (await limited(p.data.email)) return { error: t.auth.errors.rateLimited };
  const sb = await supabaseServer();
  const { error } = await sb.auth.signInWithPassword(p.data);
  if (error) return { error: t.auth.errors.invalid };
  redirect(safeNext(fd.get('next')));
}

export async function magicLink(_: FormState, fd: FormData): Promise<FormState> {
  const p = email.safeParse(fd.get('email'));
  if (!p.success) return { error: t.auth.errors.invalid };
  if (await limited(p.data)) return { error: t.auth.errors.rateLimited };
  const sb = await supabaseServer();
  // shouldCreateUser: false -> a magic link never creates an account (private group)
  await sb.auth.signInWithOtp({ email: p.data, options: { shouldCreateUser: false, emailRedirectTo: `${site()}/auth/callback` } });
  return { ok: t.auth.magicSent }; // same answer whether the email exists or not
}

const registerSchema = z.object({
  email, password: z.string().min(10, t.auth.errors.weakPassword).max(200),
  full_name: z.string().trim().min(2).max(80), nickname: z.string().trim().max(40).default(''),
  invite: z.string().trim().toUpperCase().max(40).default(''), privacy: z.literal('on', { message: t.auth.errors.privacy }),
});

export async function register(_: FormState, fd: FormData): Promise<FormState> {
  const p = registerSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0]?.message ?? t.auth.errors.generic };
  const d = p.data;
  if (!(await rateLimit(`register:${await clientIp()}`, 5, 60 * 60))) return { error: t.auth.errors.rateLimited };
  const admin = supabaseAdmin();
  if (d.invite) {
    const { data: inv } = await admin.from('invites').select('code,uses,max_uses,expires_at').eq('code', d.invite).maybeSingle();
    if (!inv || inv.uses >= inv.max_uses || (inv.expires_at && new Date(inv.expires_at) < new Date())) return { error: t.auth.errors.badInvite };
  }
  const sb = await supabaseServer();
  const { data, error } = await sb.auth.signUp({
    email: d.email, password: d.password,
    options: { data: { full_name: d.full_name, nickname: d.nickname, invite: d.invite || null }, emailRedirectTo: `${site()}/auth/callback?next=/in-attesa` },
  });
  if (error) return { error: error.message.includes('weak') ? t.auth.errors.weakPassword : t.auth.errors.generic };
  if (data.user) await admin.from('profiles').update({ privacy_accepted_at: new Date().toISOString() }).eq('id', data.user.id);
  return { ok: t.auth.checkEmail };
}

export async function requestReset(_: FormState, fd: FormData): Promise<FormState> {
  const p = email.safeParse(fd.get('email'));
  if (!p.success) return { error: t.auth.errors.invalid };
  if (await limited(p.data)) return { error: t.auth.errors.rateLimited };
  const sb = await supabaseServer();
  await sb.auth.resetPasswordForEmail(p.data, { redirectTo: `${site()}/auth/callback?next=/password/nuova` });
  return { ok: t.auth.resetSent };
}

export async function setPassword(_: FormState, fd: FormData): Promise<FormState> {
  const p = z.string().min(10).max(200).safeParse(fd.get('password'));
  if (!p.success) return { error: t.auth.errors.weakPassword };
  const sb = await supabaseServer();
  const { error } = await sb.auth.updateUser({ password: p.data });
  if (error) return { error: t.auth.errors.generic };
  return { ok: t.auth.passwordSet };
}

export async function logout() {
  const sb = await supabaseServer();
  await sb.auth.signOut();
  redirect('/accedi');
}

/** After email confirmation: use the invite code saved at registration. */
export async function redeemSavedInvite() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  const code = user?.user_metadata?.invite as string | undefined;
  if (!user || !code) return false;
  const { data } = await sb.rpc('redeem_invite', { p_code: code });
  if (data === true) await supabaseAdmin().auth.admin.updateUserById(user.id, { user_metadata: { ...user.user_metadata, invite: null } });
  return data === true;
}
