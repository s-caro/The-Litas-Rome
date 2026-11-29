import { site } from '../../config/site';
import { t } from '@messages/it';
export function AuthHero({ title }: { title: string }) {
  return (
    <div className="authhero">
      <div className="lg-w hero-logo" role="img" aria-label={site.brand.logoAlt} />
      <h1 style={{ fontSize: 34, marginTop: 10 }}>{title}</h1>
      <p className="tagline">{t.site.tagline}</p>
      {site.social.instagram && <a className="ig" href={site.social.instagram} target="_blank" rel="noopener noreferrer">{t.site.instagram}</a>}
    </div>
  );
}
