'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon, type IconName } from './Icon';
import { t } from '@messages/it';

type Item = { href: string; label: string; icon: IconName };

export function Nav({ isFounder }: { isFounder: boolean }) {
  const path = usePathname();
  const active = (h: string) => (h === '/' ? path === '/' : path.startsWith(h));
  const tabs: Item[] = [
    { href: '/', label: t.nav.home, icon: 'home' },
    { href: '/prossimo', label: t.nav.next, icon: 'helmet' },
    { href: '/archivio', label: t.nav.archive, icon: 'road' },
    { href: '/foto', label: t.nav.photos, icon: 'gallery' },
    { href: '/profilo', label: t.nav.me, icon: 'user' },
  ];
  const all: Item[] = [
    ...tabs.slice(0, 2), { href: '/calendario', label: t.nav.calendar, icon: 'cal' }, ...tabs.slice(2, 4),
    { href: '/iscrizioni', label: t.nav.mySignups, icon: 'ticket' }, { href: '/profilo', label: t.nav.profile, icon: 'user' },
    ...(isFounder ? [{ href: '/admin', label: t.nav.admin, icon: 'laurel' as IconName }] : []),
  ];
  return (
    <>
      <nav className="desktop-nav" aria-label={t.nav.menu}>
        {all.map(i => <Link key={i.href + i.label} href={i.href} aria-current={active(i.href) ? 'page' : undefined}><Icon name={i.icon} />{i.label}</Link>)}
      </nav>
      <nav className="tabbar" aria-label={t.nav.menu}>
        {tabs.map(i => <Link key={i.href} href={i.href} aria-current={active(i.href) ? 'page' : undefined}><Icon name={i.icon} />{i.label}</Link>)}
      </nav>
    </>
  );
}
