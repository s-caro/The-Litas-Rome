'use client';
/** Photo grid + full-screen lightbox (swipe, arrows, keyboard), with uploader name, download and delete. */
import { useEffect, useRef, useState, useTransition } from 'react';
import { deletePhoto } from '@/app/(app)/eventi/actions';
import { setCover } from '@/app/(app)/admin/actions';
import { Icon } from './Icon';
import { t, fmt } from '@messages/it';

export type GPhoto = { id: string; url: string; thumb: string; width: number; height: number; by: string; mine: boolean; event_id: string; eventTitle?: string };

export function Gallery({ photos, canModerate }: { photos: GPhoto[]; canModerate: boolean }) {
  const [open, setOpen] = useState<number | null>(null);
  const [list, setList] = useState(photos);
  const [, start] = useTransition();
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => setList(photos), [photos]);
  useEffect(() => {
    if (open == null) return;
    strip.current?.children[open]?.scrollIntoView({ behavior: 'instant' as ScrollBehavior, inline: 'center' });
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
    addEventListener('keydown', key); document.body.style.overflow = 'hidden';
    return () => { removeEventListener('keydown', key); document.body.style.overflow = ''; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const current = () => { const s = strip.current; return s ? Math.round(s.scrollLeft / s.clientWidth) : 0; };
  const go = (d: number) => { const s = strip.current; if (!s) return; s.scrollTo({ left: (current() + d) * s.clientWidth, behavior: 'smooth' }); };
  if (!list.length) return <p className="muted">{t.event.noPhotos}</p>;
  return (
    <>
      <div className="gallery">
        {list.map((p, i) => (
          <button key={p.id} onClick={() => setOpen(i)} aria-label={`${fmt(t.photos.by, { name: p.by })}${p.eventTitle ? ' · ' + p.eventTitle : ''}`}>
            <img src={p.thumb} alt="" loading="lazy" decoding="async" width={240} height={240} />
          </button>
        ))}
      </div>
      {open != null && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={t.photos.title}>
          <div className="lbbar">
            <span className="spacer" />
            <button className="tb" onClick={() => setOpen(null)} aria-label={t.common.close}><Icon name="x" /></button>
          </div>
          <div className="strip" ref={strip}>
            {list.map(p => (
              <figure key={p.id}>
                <img src={p.url} alt="" loading="lazy" width={p.width} height={p.height} />
                <figcaption className="row" style={{ marginTop: 8, justifyContent: 'center' }}>
                  <span className="small">{fmt(t.photos.by, { name: p.by })}{p.eventTitle ? ` · ${p.eventTitle}` : ''}</span>
                  <a className="btn btn-sm" style={{ background: 'rgba(255,255,255,.14)', color: '#fff' }} href={`${p.url}&download=litas-${p.id.slice(0, 8)}.jpg`}>{t.photos.download}</a>
                  {canModerate && <button className="btn btn-sm" style={{ background: 'rgba(255,255,255,.14)', color: '#fff' }} onClick={() => start(() => setCover(p.event_id, p.id))}>{t.photos.setCover}</button>}
                  {(p.mine || canModerate) && <button className="btn btn-sm" style={{ background: 'rgba(238,90,79,.25)', color: '#fff' }}
                    onClick={() => { if (confirm(t.photos.confirmDelete)) start(async () => { await deletePhoto(p.id); setList(l => l.filter(x => x.id !== p.id)); setOpen(null); }); }}>{t.photos.deleteOwn}</button>}
                </figcaption>
              </figure>
            ))}
          </div>
          <div className="lbbar" style={{ justifyContent: 'center' }}>
            <button className="tb" onClick={() => go(-1)} aria-label={t.photos.prev}><Icon name="up" style={{ transform: 'rotate(-90deg)' }} /></button>
            <button className="tb" onClick={() => go(1)} aria-label={t.photos.next}><Icon name="down" style={{ transform: 'rotate(-90deg)' }} /></button>
          </div>
        </div>
      )}
    </>
  );
}
