import Link from 'next/link';
import { requireMember } from '@/lib/auth';
import { supabaseServer } from '@/lib/supabase/server';
import { signPhotos } from '@/lib/data';
import { yearInZone, fmtShort } from '@/lib/dates';
import { Gallery, type GPhoto } from '@/components/Gallery';
import { site } from '../../../../config/site';
import { t } from '@messages/it';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Foto' };

export default async function Photos({ searchParams }: { searchParams: Promise<{ anno?: string }> }) {
  const me = await requireMember();
  const year = Number((await searchParams).anno) || yearInZone(new Date());
  const sb = await supabaseServer();
  const { data: photos } = await sb.from('photos').select('*, events!inner(title,starts_at)').gte('events.starts_at', `${year}-01-01`).lt('events.starts_at', `${year + 1}-01-01`).order('created_at', { ascending: false }).limit(300);
  const { data: people } = await sb.from('members_public').select('id,full_name,nickname');
  const names = new Map((people ?? []).map(p => [p.id, p.nickname || p.full_name]));
  const signed = await signPhotos(photos ?? []);
  const gallery: GPhoto[] = signed.map(p => ({ id: p.id, url: p.url, thumb: p.thumb, width: p.width, height: p.height, by: names.get(p.user_id) ?? 'Litas', mine: p.user_id === me.userId, event_id: p.event_id,
    eventTitle: `${(p.events as { title: string }).title} · ${fmtShort((p.events as { starts_at: string }).starts_at)}` }));
  const years = Array.from({ length: yearInZone(new Date()) - site.firstYear + 1 }, (_, i) => yearInZone(new Date()) - i);
  return (
    <div className="page stack">
      <h1>{t.photos.title}</h1>
      <nav className="tabsline">{years.map(y => <Link key={y} href={`/foto?anno=${y}`} aria-current={y === year ? 'page' : undefined}>{y}</Link>)}</nav>
      <p className="muted">{t.photos.intro}</p>
      <Gallery photos={gallery} canModerate={me.profile.role === 'founder'} />
    </div>
  );
}
