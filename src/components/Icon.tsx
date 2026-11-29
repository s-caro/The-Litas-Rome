/** Icons from the SVG sprite in public/icons.svg (original Litas Rome set). */
export type IconName = 'start' | 'finish' | 'pass' | 'coffee' | 'photo' | 'lunch' | 'moto' | 'aperitivo' | 'helmet' | 'home' | 'cal' | 'road'
  | 'gallery' | 'user' | 'ticket' | 'pin' | 'clock' | 'grip' | 'up' | 'down' | 'x' | 'plus' | 'ext' | 'share' | 'laurel';

export function Icon({ name, className = '', label, style }: { name: IconName; className?: string; label?: string; style?: React.CSSProperties }) {
  return (
    <svg className={`ico ${className}`} style={style} aria-hidden={label ? undefined : true} role={label ? 'img' : undefined} aria-label={label}>
      <use href={`/icons.svg#i-${name}`} />
    </svg>
  );
}

export const STOP_ICON = { start: 'start', finish: 'finish', pass: 'pass', coffee: 'coffee', photo: 'photo', lunch: 'lunch' } as const;
export const TYPE_ICON = { ride: 'moto', aperilitas: 'aperitivo' } as const;
export const TYPE_CLASS = { ride: 't-giro', aperilitas: 't-aperi' } as const;
