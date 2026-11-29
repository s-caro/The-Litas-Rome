'use client';
/**
 * Homepage "next event" box. Rule (src/lib/countdown.ts): the animated countdown
 * appears exactly 7 days before the start; before that, a calm card.
 * Re-evaluated every second, so it switches by itself at the right moment.
 */
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { showCountdown, remaining } from '@/lib/countdown';
import { fmtDate, fmtTime, fmtShort } from '@/lib/dates';
import { Icon, TYPE_ICON, TYPE_CLASS } from './Icon';
import { t, fmt } from '@messages/it';
import { site } from '../../config/site';
import type { CalEvent } from '@/lib/data';

export function NextEventBox({ ev, signedUp, shareUrl, serverNow }: { ev: CalEvent | null; signedUp: boolean; shareUrl: string; serverNow: number }) {
  // start from the server time so the right box is in the first HTML (fast, no layout jump)
  const [now, setNow] = useState<Date>(() => new Date(serverNow));
  useEffect(() => { setNow(new Date()); const i = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(i); }, []);
  if (!ev) return <div className="card pad">{t.home.noEvents}</div>;
  const start = new Date(ev.starts_at);
  const where = ev.type === 'ride' ? ev.meeting_point : ev.place?.name ?? '';
  const href = `/eventi/${ev.id}`;

  if (showCountdown(start, now, site.countdownDays)) {
    const r = remaining(start, now);
    const units = [[r.days, t.home.units.days], [r.hours, t.home.units.hours], [r.minutes, t.home.units.minutes], [r.seconds, t.home.units.seconds]] as const;
    const wa = `https://wa.me/?text=${encodeURIComponent(fmt(t.event.shareText, { title: ev.title, date: fmtDate(start), url: shareUrl }))}`;
    return (
      <article className={`card cd ${TYPE_CLASS[ev.type]}`} aria-labelledby="nextTitle">
        <div className="kicker"><Icon name={TYPE_ICON[ev.type]} /> {fmt(t.home.countdownKicker, { type: t.types[ev.type], date: fmtDate(start) })}</div>
        <h2 id="nextTitle">{ev.title}</h2>
        <div className="where"><Icon name="pin" /> {where} · {fmt(t.home.meetAt, { time: fmtTime(start) })}</div>
        <div className="digits" role="timer" aria-live="off">
          {units.map(([n, u]) => <div className="digit" key={u}><b key={String(n)} className="tick" suppressHydrationWarning>{String(n).padStart(2, '0')}</b><span>{u}</span></div>)}
        </div>
        <div className="row" style={{ display: 'grid', gridTemplateColumns: '1fr auto' }}>
          <Link className="btn btn-block" href={href}>{signedUp ? t.home.signedUp : t.home.signUp}</Link>
          <a className="btn" href={wa} target="_blank" rel="noopener" aria-label={t.event.shareWhatsApp}><Icon name="share" /></a>
        </div>
      </article>
    );
  }
  return (
    <Link className={`card next ${TYPE_CLASS[ev.type]}`} href={href} style={{ textDecoration: 'none', color: 'inherit' }}>
      <div className="stamp"><div><b>{fmtShort(start).split(' ')[0]}</b><span>{fmtShort(start).split(' ')[1]}</span></div></div>
      <div>
        <div className="muted" style={{ font: '600 13px/1.2 var(--body)' }}>{t.home.nextEvent} · {t.types[ev.type]}</div>
        <h3 id="nextTitle" style={{ margin: '4px 0 2px' }}>{ev.title}</h3>
        <div className="meta"><span><Icon name="pin" />{where}</span><span><Icon name="clock" />{fmtTime(start)}</span></div>
      </div>
    </Link>
  );
}
