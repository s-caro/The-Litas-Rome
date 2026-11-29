/** First letter of a name for avatars, skipping emoji ("🚛 Novella" -> "N"). Never splits an emoji in half. */
export function initial(...names: (string | null | undefined)[]): string {
  for (const n of names) { const m = n?.match(/\p{L}|\p{N}/u); if (m) return m[0].toUpperCase(); }
  return '?';
}
