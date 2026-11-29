/** Photo upload rules, shared by the browser (before upload) and the server (always re-checked). */
import { site } from '../../config/site';

export type PhotoCheck = { ok: true } | { ok: false; reason: 'too_many' | 'bad_type' | 'too_big' | 'empty' };

export function checkBatch(files: { type: string; size: number }[], limits = site.photos): PhotoCheck[] | { ok: false; reason: 'too_many' } {
  if (files.length > limits.maxFilesPerUpload) return { ok: false, reason: 'too_many' };
  return files.map(f => checkFile(f, limits.maxInputBytes, limits));
}

export function checkFile(f: { type: string; size: number }, maxBytes: number, limits = site.photos): PhotoCheck {
  if (f.size <= 0) return { ok: false, reason: 'empty' };
  if (!(limits.acceptedTypes as readonly string[]).includes(f.type.toLowerCase())) return { ok: false, reason: 'bad_type' };
  if (f.size > maxBytes) return { ok: false, reason: 'too_big' };
  return { ok: true };
}

/** Fit (w,h) inside a square of `max` px, never upscaling. */
export function fitWithin(w: number, h: number, max: number) {
  const k = Math.min(1, max / Math.max(w, h));
  return { width: Math.round(w * k), height: Math.round(h * k) };
}

/** Real image type from the first bytes (never trust the file name or the browser). */
export function sniffImageType(b: Uint8Array): 'image/jpeg' | 'image/png' | 'image/webp' | 'image/heic' | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  if (String.fromCharCode(...b.slice(0, 4)) === 'RIFF' && String.fromCharCode(...b.slice(8, 12)) === 'WEBP') return 'image/webp';
  if (String.fromCharCode(...b.slice(4, 8)) === 'ftyp' && /^(heic|heix|mif1|msf1|hevc)$/.test(String.fromCharCode(...b.slice(8, 12)))) return 'image/heic';
  return null;
}
