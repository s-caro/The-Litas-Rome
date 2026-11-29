/** The logged-in frame: top bar, side menu (desktop), bottom tab bar (phone). */
import Link from 'next/link';
import { Nav } from './Nav';
import { ThemeToggle } from './ThemeToggle';
import { site } from '../../config/site';
import type { Profile } from '@/lib/types';

export function Shell({ profile, children }: { profile: Profile; children: React.ReactNode }) {
  return (
    <div className="app">
      <header className="topbar">
        <Link href="/" className="row" style={{ textDecoration: 'none', gap: 10 }} aria-label={site.name}>
          <div className="lg" style={{ width: 30, height: 44 }} role="img" aria-label={site.brand.logoAlt} />
          <div className="brand">{site.name}<small>Ciao, {profile.nickname || profile.full_name.split(' ')[0] || 'Litas'}</small></div>
        </Link>
        <ThemeToggle />
      </header>
      <Nav isFounder={profile.role === 'founder'} />
      <main id="main">{children}</main>
    </div>
  );
}
