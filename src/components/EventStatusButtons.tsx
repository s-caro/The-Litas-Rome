'use client';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { setEventStatus, deleteEvent } from '@/app/(app)/admin/actions';
import { t } from '@messages/it';
import type { EventStatus } from '@/lib/types';

export function EventStatusButtons({ id, status }: { id: string; status: EventStatus }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  const run = (s: EventStatus, ask?: string) => { if (ask && !confirm(ask)) return; start(async () => { await setEventStatus(id, s); router.refresh(); }); };
  return (
    <div className="card pad stack" style={{ marginBottom: 80 }}>
      {status === 'published' && <button className="btn btn-ghost" disabled={pending} onClick={() => run('completed')}>{t.admin.markCompleted}</button>}
      {status === 'published' && <button className="btn btn-ghost" disabled={pending} onClick={() => run('draft')}>{t.admin.unpublish}</button>}
      {status !== 'cancelled' && <button className="btn btn-line" disabled={pending} onClick={() => run('cancelled', t.admin.confirmCancel)}>{t.admin.cancelEvent}</button>}
      <button className="btn btn-line" style={{ color: 'var(--red)' }} disabled={pending} onClick={() => { if (confirm(t.admin.confirmDelete)) start(async () => { await deleteEvent(id); router.push('/admin'); }); }}>{t.admin.deleteEvent}</button>
    </div>
  );
}
