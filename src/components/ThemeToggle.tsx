'use client';
import { t } from '@messages/it';

/** Light/dark switch; the choice is remembered on this device. */
export function ThemeToggle() {
  const toggle = () => {
    const r = document.documentElement;
    const dark = r.dataset.theme ? r.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    r.dataset.theme = dark ? 'light' : 'dark';
    try { localStorage.setItem('theme', r.dataset.theme); } catch {}
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#F3EEE6' : '#121110');
  };
  return (
    <button className="iconbtn" onClick={toggle} aria-label={t.nav.themeToggle}>
      <svg className="ico" viewBox="0 0 24 24" aria-hidden><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>
    </button>
  );
}
