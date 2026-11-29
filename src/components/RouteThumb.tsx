/** Small SVG route thumbnail (no map API call): the saved path, or straight lines between stops. */
const KC: Record<string, string> = { start: '#F3EEE6', finish: '#F3EEE6', pass: '#A79E94', coffee: '#D9A066', photo: '#5CC3D3', lunch: '#F49A5C' };

export function RouteThumb({ path, stops, overlay }: { path: [number, number][] | null; stops: { lat: number | null; lng: number | null; kind: string }[]; overlay?: boolean }) {
  const pts = stops.filter(s => s.lat != null && s.lng != null) as { lat: number; lng: number; kind: string }[];
  const line = path && path.length > 1 ? path : pts.map(p => [p.lat, p.lng] as [number, number]);
  if (!line.length) return null;
  const W = 320, H = 180, pad = 22;
  const lats = line.map(p => p[0]), lngs = line.map(p => p[1]);
  const minLa = Math.min(...lats), maxLa = Math.max(...lats), minLo = Math.min(...lngs), maxLo = Math.max(...lngs);
  const k = Math.cos(((minLa + maxLa) / 2) * Math.PI / 180);
  const w = (maxLo - minLo) * k || 0.02, h = maxLa - minLa || 0.02;
  const sc = Math.min((W - pad * 2) / w, (H - pad * 2) / h);
  const ox = (W - w * sc) / 2, oy = (H - h * sc) / 2;
  const xy = (la: number, lo: number) => [ox + (lo - minLo) * k * sc, oy + (maxLa - la) * sc];
  const d = line.map(([la, lo], i) => `${i ? 'L' : 'M'}${xy(la, lo).map(n => n.toFixed(1)).join(',')}`).join('');
  return (
    <svg className="thumb" viewBox={`0 0 ${W} ${H}`} aria-hidden preserveAspectRatio="xMidYMid meet" style={overlay ? { background: 'linear-gradient(transparent 40%,rgba(0,0,0,.55))' } : undefined}>
      <path d={d} fill="none" stroke="#000" strokeOpacity=".5" strokeWidth="7" strokeLinejoin="round" strokeLinecap="round" />
      <path d={d} fill="none" stroke="#EE5A4F" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
      {pts.map((p, i) => { const [x, y] = xy(p.lat, p.lng); return <circle key={i} cx={x} cy={y} r={p.kind === 'start' || p.kind === 'finish' ? 6 : 5} fill={KC[p.kind]} stroke="#171412" strokeWidth="2" />; })}
    </svg>
  );
}
