import type { Metadata, Viewport } from 'next';
import { Big_Shoulders, Inter } from 'next/font/google';
import { site } from '../../config/site';
import { t } from '@messages/it';
import { SwRegister } from '@/components/SwRegister';
import './globals.css';

const display = Big_Shoulders({ subsets: ['latin'], weight: ['700', '800'], variable: '--font-display', display: 'swap' });
const body = Inter({ subsets: ['latin'], variable: '--font-body', display: 'swap' });

export const metadata: Metadata = {
  title: { default: site.name, template: `%s · ${site.name}` },
  description: t.site.description,
  applicationName: site.name,
  appleWebApp: { capable: true, title: site.name, statusBarStyle: 'black-translucent' },
  icons: { icon: '/favicon.png', apple: '/icons/apple-touch-icon.png' },
  robots: { index: false, follow: false }, // private group
};

export const viewport: Viewport = {
  width: 'device-width', initialScale: 1, viewportFit: 'cover',
  themeColor: site.defaultTheme === 'dark' ? '#121110' : [{ media: '(prefers-color-scheme: light)', color: '#F3EEE6' }, { media: '(prefers-color-scheme: dark)', color: '#121110' }],
};

// applies the saved theme before the first paint (no flash)
const themeScript = `try{var t=localStorage.getItem('theme');if(t)document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" className={`${display.variable} ${body.variable}`} data-theme={site.defaultTheme === 'dark' ? 'dark' : undefined} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body>{children}<SwRegister /></body>
    </html>
  );
}
