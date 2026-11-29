/** Free weather forecast (Open-Meteo, no key, no personal data sent) for the day of an event. */
import 'server-only';
import { dayKey } from '../dates';

const WMO: Record<number, [string, string]> = {
  0: ['Sereno', '☀️'], 1: ['Poco nuvoloso', '🌤️'], 2: ['Parzialmente nuvoloso', '⛅'], 3: ['Coperto', '☁️'], 45: ['Nebbia', '🌫️'], 48: ['Nebbia', '🌫️'],
  51: ['Pioviggine', '🌦️'], 53: ['Pioviggine', '🌦️'], 55: ['Pioviggine', '🌦️'], 61: ['Pioggia debole', '🌧️'], 63: ['Pioggia', '🌧️'], 65: ['Pioggia forte', '🌧️'],
  71: ['Neve', '🌨️'], 73: ['Neve', '🌨️'], 75: ['Neve forte', '❄️'], 80: ['Rovesci', '🌦️'], 81: ['Rovesci', '🌧️'], 82: ['Rovesci forti', '⛈️'], 95: ['Temporale', '⛈️'], 96: ['Temporale', '⛈️'], 99: ['Temporale', '⛈️'],
};

export async function forecast(lat: number, lng: number, startsAt: string) {
  const day = dayKey(startsAt);
  const days = (new Date(startsAt).getTime() - Date.now()) / 864e5;
  if (days < -1 || days > 15) return null;
  try {
    const q = new URLSearchParams({ latitude: lat.toFixed(3), longitude: lng.toFixed(3), daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max', timezone: 'Europe/Rome', start_date: day, end_date: day });
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?${q}`, { next: { revalidate: 3 * 3600 } });
    if (!r.ok) return null;
    const j = await r.json();
    const code = j.daily?.weather_code?.[0];
    if (code == null) return null;
    const [label, emoji] = WMO[code] ?? ['', '🌡️'];
    return { label, emoji, max: Math.round(j.daily.temperature_2m_max[0]), min: Math.round(j.daily.temperature_2m_min[0]), rain: j.daily.precipitation_probability_max?.[0] ?? null };
  } catch { return null; }
}
