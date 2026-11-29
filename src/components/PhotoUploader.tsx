'use client';
/**
 * Multi-photo upload from the phone. Each photo is first resized and re-encoded
 * in the browser (canvas: this also drops EXIF/GPS and keeps uploads small on mobile data),
 * then sent one by one; the server checks, re-processes and strips metadata again.
 */
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { checkBatch, fitWithin } from '@/lib/photo-limits';
import { site } from '../../config/site';
import { t, fmt } from '@messages/it';

async function compress(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => null);
  if (!bmp) return file; // e.g. HEIC on some browsers: the server converts it
  const { width, height } = fitWithin(bmp.width, bmp.height, site.photos.maxSide);
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, width, height);
  bmp.close();
  return new Promise(res => canvas.toBlob(b => res(b ?? file), 'image/jpeg', site.photos.quality / 100));
}

export function PhotoUploader({ eventId }: { eventId: string }) {
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [msg, setMsg] = useState<{ text: string; err?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const list = [...files];
    const check = checkBatch(list.map(f => ({ type: f.type || 'image/heic', size: f.size })));
    if (!Array.isArray(check)) { setMsg({ text: fmt(t.photos.errors.too_many, { n: site.photos.maxFilesPerUpload }), err: true }); return; }
    const bad = check.find(c => !c.ok);
    if (bad && !bad.ok) { setMsg({ text: t.photos.errors[bad.reason], err: true }); return; }
    setBusy(true);
    let done = 0, failed = 0;
    for (const f of list) {
      setMsg({ text: fmt(t.photos.uploading, { done: done + 1, total: list.length }) });
      const blob = await compress(f);
      const fd = new FormData(); fd.append('event_id', eventId); fd.append('file', blob, 'photo.jpg');
      const r = await fetch('/api/foto', { method: 'POST', body: fd }).catch(() => null);
      if (r?.ok) done++; else failed++;
    }
    setBusy(false);
    setMsg(failed ? { text: `${t.photos.errors.upload} (${failed}/${list.length})`, err: true } : { text: t.photos.done });
    if (input.current) input.current.value = '';
    router.refresh();
  };

  return (
    <div>
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={e => onFiles(e.target.files)} />
      <button className="btn btn-red btn-block" onClick={() => input.current?.click()} disabled={busy}>{busy ? '…' : t.event.uploadPhotos}</button>
      <p className="small muted" style={{ marginTop: 6 }}>{t.photos.privacyNote}</p>
      {msg && <p className={msg.err ? 'err' : 'ok'} role="status">{msg.text}</p>}
    </div>
  );
}
