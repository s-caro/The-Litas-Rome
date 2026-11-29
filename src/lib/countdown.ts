/**
 * Homepage rule: the animated countdown appears from EXACTLY `days` before
 * the next upcoming event (inclusive) until it starts. Before that, a calm
 * "next event" card is shown.
 */
export const DAY_MS = 24 * 60 * 60 * 1000;

export function showCountdown(startsAt: Date, now: Date, days = 7): boolean {
  const start = startsAt.getTime(), t = now.getTime();
  return t >= start - days * DAY_MS && t < start;
}

export function remaining(startsAt: Date, now: Date) {
  const s = Math.max(0, Math.floor((startsAt.getTime() - now.getTime()) / 1000));
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60, total: s };
}

/** The next event that has not started yet (published only, cancelled ones skipped). */
export function nextEvent<T extends { starts_at: string; status: string }>(events: T[], now: Date): T | undefined {
  return events
    .filter(e => e.status === 'published' && new Date(e.starts_at).getTime() > now.getTime())
    .sort((a, b) => +new Date(a.starts_at) - +new Date(b.starts_at))[0];
}
