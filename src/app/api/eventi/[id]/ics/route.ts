import { NextResponse } from 'next/server';
import { getMe } from '@/lib/auth';
import { getEvent } from '@/lib/data';
import { eventIcs } from '@/lib/exports';

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getMe();
  if (me?.profile.status !== 'active') return new NextResponse('Forbidden', { status: 403 });
  const d = await getEvent((await params).id);
  if (!d) return new NextResponse('Not found', { status: 404 });
  const ics = eventIcs(d.event, `${process.env.NEXT_PUBLIC_SITE_URL ?? ''}/eventi/${d.event.id}`);
  return new NextResponse(ics, { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': `attachment; filename="litas-${d.event.id.slice(0, 8)}.ics"` } });
}
