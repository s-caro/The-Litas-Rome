import { describe, it, expect } from 'vitest';
import { checkBatch, checkFile, fitWithin, sniffImageType } from '@/lib/photo-limits';
import { csvCell, participantsCsv, totals, eventIcs, rideGpx } from '@/lib/exports';
import { site } from '../config/site';
import sharp from 'sharp';
import { processPhoto } from '@/lib/server/image';

const MB = 1024 * 1024;
describe('limiti caricamento foto', () => {
  it('accetta jpeg/png/webp/heic e rifiuta altri tipi', () => {
    for (const type of ['image/jpeg', 'image/png', 'image/webp', 'image/heic']) expect(checkFile({ type, size: MB }, 25 * MB)).toEqual({ ok: true });
    for (const type of ['image/gif', 'application/pdf', 'image/svg+xml', 'video/mp4']) expect(checkFile({ type, size: MB }, 25 * MB)).toEqual({ ok: false, reason: 'bad_type' });
  });
  it('rifiuta file troppo grandi o vuoti', () => {
    expect(checkFile({ type: 'image/jpeg', size: site.photos.maxInputBytes + 1 }, site.photos.maxInputBytes)).toEqual({ ok: false, reason: 'too_big' });
    expect(checkFile({ type: 'image/jpeg', size: 0 }, 10)).toEqual({ ok: false, reason: 'empty' });
  });
  it('limita il numero di foto per caricamento', () => {
    const f = { type: 'image/jpeg', size: MB };
    expect(Array.isArray(checkBatch(Array(site.photos.maxFilesPerUpload).fill(f)))).toBe(true);
    expect(checkBatch(Array(site.photos.maxFilesPerUpload + 1).fill(f))).toEqual({ ok: false, reason: 'too_many' });
  });
  it('ridimensiona senza ingrandire', () => {
    expect(fitWithin(4032, 3024, 2048)).toEqual({ width: 2048, height: 1536 });
    expect(fitWithin(800, 600, 2048)).toEqual({ width: 800, height: 600 });
  });
  it('riconosce il tipo vero dai byte, non dal nome', () => {
    expect(sniffImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg');
    expect(sniffImageType(new TextEncoder().encode('<svg onload=alert(1)>'))).toBeNull();
  });
  it('il server comprime, crea la miniatura e RIMUOVE i dati GPS (EXIF)', async () => {
    const input = await sharp({ create: { width: 3000, height: 2000, channels: 3, background: '#c33' } })
      .jpeg().withExif({ IFD0: { Make: 'Phone', Model: 'X' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '41/1 54/1 0/1' } }).toBuffer();
    expect((await sharp(input).metadata()).exif).toBeDefined();
    const out = await processPhoto(input);
    const meta = await sharp(out.full).metadata();
    expect(meta.exif).toBeUndefined();
    expect(Math.max(meta.width!, meta.height!)).toBe(site.photos.maxSide);
    const t = await sharp(out.thumb).metadata();
    expect(Math.max(t.width!, t.height!)).toBe(site.photos.thumbSide);
    expect(out.full.length).toBeLessThan(input.length);
  });
  it('il server rifiuta file che non sono immagini', async () => {
    await expect(processPhoto(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>'))).rejects.toThrow(/bad_type/);
  });
});

describe('esportazioni', () => {
  const rows = [
    { status: 'confirmed', full_name: 'Giulia', nickname: 'G', bike_model: 'Ducati', guest_name: 'Sara', lunch: true, guest_lunch: true, notes: 'veg; no glutine' },
    { status: 'confirmed', full_name: '=HYPERLINK("x")', nickname: '', bike_model: '', guest_name: null, lunch: false, guest_lunch: false, notes: '' },
    { status: 'waitlist', full_name: 'Bea', nickname: '', bike_model: '', guest_name: null, lunch: true, guest_lunch: false, notes: '' },
  ] as never[];
  it('totali: partecipanti, ospiti e pranzo (solo confermate)', () => {
    expect(totals(rows)).toEqual({ members: 2, guests: 1, total: 3, lunch: 2, waitlist: 1 });
  });
  it('CSV sicuro per Excel', () => {
    expect(csvCell('=1+1')).toBe("'=1+1");
    expect(csvCell('a;b')).toBe('"a;b"');
    const csv = participantsCsv(rows);
    expect(csv.startsWith('﻿Stato;Nome')).toBe(true);
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
  });
  it('file .ics valido', () => {
    const ics = eventIcs({ id: 'e1', title: 'Giro, Castelli', description: 'Ci vediamo', starts_at: '2026-12-13T08:00:00Z', type: 'ride', place: null, meeting_point: 'Piramide', duration_s: 7200 }, 'https://x.it/eventi/e1', new Date('2026-11-29T00:00:00Z'));
    expect(ics).toContain('DTSTART:20261213T080000Z');
    expect(ics).toContain('SUMMARY:Giro\\, Castelli');
    expect(ics.split('\r\n').every(l => l.length <= 75)).toBe(true);
  });
  it('GPX con tappe ordinate e caratteri speciali protetti', () => {
    const gpx = rideGpx('Giro <1>', [{ position: 1, kind: 'finish', name: 'B & B', lat: 2, lng: 2 }, { position: 0, kind: 'start', name: 'A', lat: 1, lng: 1 }]);
    expect(gpx.indexOf('name>A<')).toBeLessThan(gpx.indexOf('B &amp; B'));
    expect(gpx).toContain('Giro &lt;1&gt;');
  });
});
