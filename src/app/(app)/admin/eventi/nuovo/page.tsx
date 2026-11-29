import { requireFounder } from '@/lib/auth';
import { EventEditor } from '@/components/EventEditor';
import { site } from '../../../../../../config/site';

export const metadata = { title: 'Nuovo evento' };

export default async function NewEvent({ searchParams }: { searchParams: Promise<{ tipo?: string }> }) {
  await requireFounder();
  const type = (await searchParams).tipo === 'aperilitas' ? 'aperilitas' : 'ride';
  const fav = site.favouritePlaces[0];
  return <EventEditor initial={{
    type, status: 'draft', title: '', description: '', date: '', time: type === 'ride' ? '09:00' : '19:00', meeting_point: type === 'ride' ? fav.name : '',
    difficulty: 'media', max_participants: null, deadline_date: null, avoid_highways: true, place: null,
    stops: type === 'ride' ? [{ position: 0, kind: 'start', name: fav.name, lat: fav.lat, lng: fav.lng, address: '', placeId: null, time: null, note: '' }, { position: 1, kind: 'finish', name: '', address: '', lat: null, lng: null, placeId: null, time: null, note: '' }] : [],
  }} />;
}
