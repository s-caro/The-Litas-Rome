import { notFound } from 'next/navigation';
import { requireFounder } from '@/lib/auth';
import { getEvent } from '@/lib/data';
import { utcToZoned } from '@/lib/dates';
import { EventEditor } from '@/components/EventEditor';
import { EventStatusButtons } from '@/components/EventStatusButtons';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Modifica evento' };

export default async function EditEvent({ params }: { params: Promise<{ id: string }> }) {
  await requireFounder();
  const d = await getEvent((await params).id);
  if (!d) notFound();
  const e = d.event; const z = utcToZoned(e.starts_at);
  return (
    <>
      <EventEditor initial={{
        id: e.id, type: e.type, status: e.status === 'published' ? 'published' : 'draft', title: e.title, description: e.description, date: z.date, time: z.time,
        place: e.place, meeting_point: e.meeting_point, difficulty: (e.difficulty as 'media') ?? null, max_participants: e.max_participants,
        deadline_date: e.signup_deadline ? utcToZoned(e.signup_deadline).date : null, avoid_highways: e.avoid_highways,
        distance_m: e.distance_m, duration_s: e.duration_s, route_path: e.route_path,
        stops: d.stops.map(s => ({ position: s.position, kind: s.kind, name: s.name, address: s.address ?? '', lat: s.lat, lng: s.lng, placeId: s.place_id, time: s.time ?? null, note: s.note ?? '' })),
      }} />
      <div className="page"><EventStatusButtons id={e.id} status={e.status} /></div>
    </>
  );
}
