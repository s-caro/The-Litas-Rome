/** Homepage hero: official logo on black, original tattoo-flash roses and a "ROMA" banner. */
import { existsSync } from 'node:fs';
import path from 'node:path';
import { t, fmt } from '@messages/it';
import { site } from '../../config/site';

// optional photo behind the logo: drop public/brand/hero.jpg
const hasPhoto = existsSync(path.join(process.cwd(), 'public/brand/hero.jpg'));

export function Hero() {
  return (
    <section className="hero" aria-label={site.name} data-photo={hasPhoto || undefined}>
      {hasPhoto && <div className="hero-photo" aria-hidden />}
      <svg className="deco" viewBox="0 0 390 330" aria-hidden preserveAspectRatio="xMidYMid slice">
        <defs><pattern id="dots" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.1" fill="#F3EEE6" opacity=".09" /></pattern></defs>
        <rect width="390" height="330" fill="url(#dots)" />
        <path className="road-dash" d="M-10 326C80 312 140 330 200 320S320 308 400 322" fill="none" stroke="#F3EEE6" strokeWidth="3" strokeLinecap="round" opacity=".5" />
        <use href="/icons.svg#d-rose" x="22" y="118" width="74" height="74" transform="rotate(-14 59 155)" />
        <use href="/icons.svg#d-rose" x="300" y="96" width="64" height="64" transform="rotate(12 332 128)" />
        <use href="/icons.svg#d-rose" x="48" y="196" width="40" height="40" transform="rotate(20 68 216)" />
        <use href="/icons.svg#d-rose" x="296" y="178" width="46" height="46" transform="rotate(-18 319 201)" />
      </svg>
      <div className="lg-w hero-logo" role="img" aria-label={site.brand.logoAlt} />
      <div className="banner">
        <svg viewBox="0 0 300 64" aria-hidden><path d="M8 18h40v-8h204v8h40l-16 18 16 18h-52v-8H64v8H8l16-18z" fill="#C8322B" stroke="#171412" strokeWidth="3" strokeLinejoin="round" /><path d="M48 10v36h16M252 10v36h-16" fill="none" stroke="#171412" strokeWidth="3" /><path d="M48 46l16 8M252 46l-16 8" stroke="#171412" strokeWidth="3" /></svg>
        <span>{t.site.banner}</span>
      </div>
      <p className="since">{fmt(t.site.since, { year: site.foundedYear })}</p>
      <p className="tagline">{t.site.tagline}</p>
      <p className="motto">{t.site.motto}</p>
    </section>
  );
}
