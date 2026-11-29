/**
 * Email notifications. Uses Resend's HTTP API when RESEND_API_KEY is set
 * (free tier: 3000 emails/month); otherwise the email is only written to the log.
 */
import 'server-only';
import { supabaseAdmin } from '../supabase/admin';
import { fmtDate, fmtTime } from '../dates';
import { t, fmt } from '../../../messages/it';

type Kind = 'newEvent' | 'promoted' | 'cancelled' | 'reminder' | 'approved';

export async function sendEmail(to: string, subject: string, text: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) { console.info(`[email:dry-run] to=${to} subject=${subject}`); return; }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject, text: text + t.email.footer }),
  });
  if (!res.ok) console.error('email failed', res.status, await res.text());
}

/** Notify a list of users about an event. Respects each member's email preference. */
export async function notifyUsers(kind: Kind, userIds: string[] | 'all-active', event?: { id: string; title: string; starts_at: string }) {
  try {
    const admin = supabaseAdmin();
    let q = admin.from('profiles').select('id,email,full_name,nickname,email_notifications').eq('status', 'active');
    if (userIds !== 'all-active') { if (!userIds.length) return; q = q.in('id', userIds); }
    const { data } = await q;
    const base = process.env.NEXT_PUBLIC_SITE_URL ?? '';
    const tpl = t.email[kind];
    for (const p of data ?? []) {
      if (/@(esempio|storico)\.litas$/i.test(p.email)) continue; // example and archive placeholder accounts have no real inbox
      if (!p.email_notifications && kind !== 'promoted' && kind !== 'approved') continue; // waitlist news always sent
      const vars = { name: p.nickname || p.full_name || 'Litas', title: event?.title ?? '', date: event ? `${fmtDate(event.starts_at)} ${fmtTime(event.starts_at)}` : '', url: event ? `${base}/eventi/${event.id}` : base };
      await sendEmail(p.email, fmt(tpl.subject, vars), fmt(tpl.body, vars));
    }
  } catch (e) { console.error('notify', e); }
}
