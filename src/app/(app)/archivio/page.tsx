import { redirect } from 'next/navigation';
import { yearInZone } from '@/lib/dates';
export default function Archive() { redirect(`/archivio/${yearInZone(new Date())}`); }
