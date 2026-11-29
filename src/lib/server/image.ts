/**
 * Server-side photo processing (always runs, even if the browser already compressed):
 * - checks the real type from the bytes
 * - rotates according to EXIF orientation, then DROPS all metadata (GPS included)
 * - resizes to max 2048 px and makes a 480 px thumbnail, as JPEG
 */
import 'server-only';
import sharp from 'sharp';
import { site } from '../../../config/site';
import { sniffImageType } from '../photo-limits';

export async function processPhoto(input: Buffer, limits = site.photos) {
  const type = sniffImageType(new Uint8Array(input.subarray(0, 16)));
  if (!type) throw new Error('bad_type');
  if (input.length > limits.maxInputBytes) throw new Error('too_big');
  // sharp drops metadata unless .withMetadata()/.keepExif() is called; .rotate() applies orientation first
  const base = sharp(input, { failOn: 'error', limitInputPixels: 80_000_000 }).rotate();
  const full = await base.clone()
    .resize({ width: limits.maxSide, height: limits.maxSide, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: limits.quality, mozjpeg: true }).toBuffer({ resolveWithObject: true });
  const thumb = await base.clone()
    .resize({ width: limits.thumbSide, height: limits.thumbSide, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 72, mozjpeg: true }).toBuffer();
  return { full: full.data, thumb, width: full.info.width, height: full.info.height };
}
