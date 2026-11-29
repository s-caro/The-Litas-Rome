/** Who is logged in, and server-side permission guards used by every page and action. */
import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { supabaseServer } from './supabase/server';
import type { Profile } from './types';

export const getMe = cache(async (): Promise<{ userId: string; profile: Profile } | null> => {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser(); // verified with Supabase, not just the cookie
  if (!user) return null;
  const { data: profile } = await sb.from('profiles').select('*').eq('id', user.id).single();
  if (!profile) return null;
  return { userId: user.id, profile: profile as Profile };
});

/** Pages: an active member (or founder). Others are redirected. */
export async function requireMember() {
  const me = await getMe();
  if (!me) redirect('/accedi');
  if (me.profile.status !== 'active') redirect('/in-attesa');
  return me;
}

/** Pages: founders only. */
export async function requireFounder() {
  const me = await requireMember();
  if (me.profile.role !== 'founder') redirect('/');
  return me;
}

export class ForbiddenError extends Error { constructor() { super('not_allowed'); } }

/** Actions / API: throw instead of redirecting. */
export async function assertMember() {
  const me = await getMe();
  if (!me || me.profile.status !== 'active') throw new ForbiddenError();
  return me;
}
export async function assertFounder() {
  const me = await assertMember();
  if (me.profile.role !== 'founder') throw new ForbiddenError();
  return me;
}
