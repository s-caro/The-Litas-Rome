import { site } from '../../config/site';
export function AuthHero({ title }: { title: string }) {
  return (
    <div className="authhero">
      <div className="lg-w hero-logo" role="img" aria-label={site.brand.logoAlt} />
      <h1 style={{ fontSize: 34, marginTop: 10 }}>{title}</h1>
    </div>
  );
}
