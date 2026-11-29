import { NextResponse } from 'next/server';
import { getMe } from '@/lib/auth';
import { getEvent } from '@/lib/data';
import { participantsCsv } from '@/lib/exports';

/** Founders only: the participant list as CSV (opens in Excel/Numbers/Google Sheets). */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getMe();
  if (me?.profile.status !== 'active' || me.profile.role !== 'founder') return new NextResponse('Forbidden', { status: 403 });
  const d = await getEvent((await params).id);
  if (!d) return new NextResponse('Not found', { status: 404 });
  return new NextResponse(participantsCsv(d.participants), {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="iscritte-${d.event.id.slice(0, 8)}.csv"`, 'Cache-Control': 'no-store' },
  });
}
