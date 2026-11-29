import { NextResponse } from 'next/server';
import { getMe } from '@/lib/auth';
import { getEvent } from '@/lib/data';
import { rideGpx } from '@/lib/exports';

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getMe();
  if (me?.profile.status !== 'active') return new NextResponse('Forbidden', { status: 403 });
  const d = await getEvent((await params).id);
  if (!d || d.event.type !== 'ride') return new NextResponse('Not found', { status: 404 });
  return new NextResponse(rideGpx(d.event.title, d.stops, d.event.route_path), {
    headers: { 'Content-Type': 'application/gpx+xml; charset=utf-8', 'Content-Disposition': `attachment; filename="litas-${d.event.id.slice(0, 8)}.gpx"` },
  });
}
