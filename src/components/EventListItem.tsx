import Link from 'next/link';
import { Icon, TYPE_CLASS, STOP_ICON } from './Icon';
import { fmtShort } from '@/lib/dates';
import { t, fmt } from '@messages/it';
import type { CalEvent } from '@/lib/data';
import type { StopKind } from '@/lib/types';

export function EventListItem({ e, extra }: { e: CalEvent; extra?: React.ReactNode }) {
  const [day, mon] = fmtShort(e.starts_at).split(' ');
  return (
    <Link className={`card ev-item ${TYPE_CLASS[e.type]}`} href={`/eventi/${e.id}`}>
      <div className="stamp"><div><b>{day}</b><span>{mon}</span></div></div>
      <div>
        <h3>{e.title}</h3>
        <div className="meta">
          <span><Icon name="pin" />{e.type === 'ride' ? e.meeting_point : e.place?.name}</span>
          {e.count != null && <span><Icon name="user" />{fmt(t.common.people, { n: e.count })}</span>}
          {e.status !== 'published' && <span className={`tag${e.status === 'cancelled' ? ' red' : ''}`}>{t.status[e.status]}</span>}
          {e.is_example && <span className="tag ex">{t.common.exampleBadge}</span>}
          {extra}
        </div>
      </div>
      <div className="stopicons">
        {e.type === 'ride'
          ? (e.stopKinds ?? []).slice(0, 3).map((k, i) => <span key={i} className={`s-${k}`}><Icon name={STOP_ICON[k as StopKind]} /></span>)
          : <span style={{ ['--c' as string]: 'var(--plum)' }}><Icon name="aperitivo" /></span>}
      </div>
    </Link>
  );
}
