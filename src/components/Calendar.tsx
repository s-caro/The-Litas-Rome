'use client';
/** Year calendar: month view (default on phones) and a 12-month year view. Events are colored by type. */
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Icon, TYPE_ICON, TYPE_CLASS } from './Icon';
import { dayKey, yearInZone, monthInZone } from '@/lib/dates';
import { t, fmt } from '@messages/it';
import type { CalEvent } from '@/lib/data';

const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const DOW = ['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom'];

function grid(y: number, m: number) {
  const first = new Date(Date.UTC(y, m, 1)), start = (first.getUTCDay() + 6) % 7, n = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const cells: { d: number; key: string | null }[] = [];
  for (let i = 0; i < start; i++) cells.push({ d: 0, key: null });
  for (let d = 1; d <= n; d++) cells.push({ d, key: `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}` });
  while (cells.length % 7) cells.push({ d: 0, key: null });
  return cells;
}

export function Calendar({ events, initial, showTitle = true }: { events: CalEvent[]; initial: { y: number; m: number }; showTitle?: boolean }) {
  const router = useRouter();
  const [view, setView] = useState<'month' | 'year'>('month');
  const [cur, setCur] = useState(initial);
  const byDay = useMemo(() => { const m = new Map<string, CalEvent[]>(); for (const e of events) { const k = dayKey(e.starts_at); m.set(k, [...(m.get(k) ?? []), e]); } return m; }, [events]);
  const today = dayKey(new Date());
  const shift = (d: number) => setCur(c => { const m = c.m + d; return { y: c.y + Math.floor(m / 12), m: ((m % 12) + 12) % 12 }; });
  const legend = (
    <div className="legend"><span className="chip t-giro"><Icon name="moto" />{t.types.ride}</span><span className="chip t-aperi"><Icon name="aperitivo" />{t.types.aperilitas}</span></div>
  );
  return (
    <section aria-labelledby="calTitle">
      <div className="calhead">
        {showTitle ? <h2 id="calTitle">{fmt(t.home.calendar, { year: cur.y })}</h2> : <h2 id="calTitle" className="sr">{cur.y}</h2>}
        <div className="seg" role="group" aria-label="Vista">
          <button aria-pressed={view === 'month'} onClick={() => setView('month')}>{t.home.month}</button>
          <button aria-pressed={view === 'year'} onClick={() => setView('year')}>{t.home.year}</button>
        </div>
      </div>
      <div className="card">
        {view === 'month' ? (
          <>
            <div className="monthnav">
              <button onClick={() => shift(-1)} aria-label={t.home.prevMonth}><Icon name="up" style={{ transform: 'rotate(-90deg)' }} /></button>
              <h3>{MESI[cur.m]} {cur.y}</h3>
              <button onClick={() => shift(1)} aria-label={t.home.nextMonth}><Icon name="down" style={{ transform: 'rotate(-90deg)' }} /></button>
            </div>
            <div className="dow">{DOW.map(d => <span key={d}>{d}</span>)}</div>
            <div className="days">
              {grid(cur.y, cur.m).map((c, i) => {
                if (!c.key) return <div key={i} className="day out" aria-hidden />;
                const evs = byDay.get(c.key);
                const isToday = c.key === today;
                if (evs?.length) {
                  const e = evs[0];
                  return (
                    <button key={i} className={`day ev ${TYPE_CLASS[e.type]}${isToday ? ' today' : ''}`} onClick={() => router.push(`/eventi/${e.id}`)}
                      aria-label={`${c.d} ${MESI[cur.m]}: ${evs.map(x => `${t.types[x.type]} ${x.title}`).join(', ')}`}
                      style={e.status === 'cancelled' ? { opacity: .45, textDecoration: 'line-through' } : undefined}>
                      {c.d}<Icon name={TYPE_ICON[e.type]} />
                    </button>
                  );
                }
                return <div key={i} className={`day${isToday ? ' today' : ''}`}>{c.d}</div>;
              })}
            </div>
          </>
        ) : (
          <div className="year">
            {MESI.map((mn, m) => (
              <button key={m} className={`mini${m === monthInZone(new Date()) && cur.y === yearInZone(new Date()) ? ' cur' : ''}`} onClick={() => { setCur({ y: cur.y, m }); setView('month'); }} aria-label={fmt(t.home.openMonth, { month: mn })}>
                <h4>{mn.slice(0, 3)}</h4>
                <div className="g">{grid(cur.y, m).map((c, i) => {
                  if (!c.key) return <i key={i} />;
                  const e = byDay.get(c.key)?.[0];
                  return e ? <i key={i} className={`e ${TYPE_CLASS[e.type]}`}>{c.d}</i> : <i key={i}>{c.d}</i>;
                })}</div>
              </button>
            ))}
          </div>
        )}
        {view === 'year' && <div className="row" style={{ justifyContent: 'space-between', padding: '0 10px 6px' }}>
          <button className="btn btn-ghost btn-sm" onClick={() => setCur(c => ({ ...c, y: c.y - 1 }))}>← {cur.y - 1}</button>
          <button className="btn btn-ghost btn-sm" onClick={() => setCur(c => ({ ...c, y: c.y + 1 }))}>{cur.y + 1} →</button>
        </div>}
        {legend}
      </div>
    </section>
  );
}
