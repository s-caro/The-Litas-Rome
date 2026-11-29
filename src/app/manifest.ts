import type { MetadataRoute } from 'next';
import { site } from '../../config/site';
import { t } from '@messages/it';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: site.name, short_name: site.shortName, description: t.site.description, lang: 'it', start_url: '/', scope: '/', display: 'standalone',
    background_color: '#121110', theme_color: '#121110', orientation: 'portrait',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [{ name: t.nav.next, url: '/prossimo' }, { name: t.nav.calendar, url: '/calendario' }],
  };
}
