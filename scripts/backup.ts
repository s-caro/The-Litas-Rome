/**
 * Backup of the data (tables as JSON) and of all the photos, into ./backups/<date>/.
 *   npm run backup            (data + photos)
 *   npm run backup -- --data  (only data, fast)
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { admin } from './_env';

async function main() {
  const sb = admin();
  const dir = path.join('backups', new Date().toISOString().replace(/[:.]/g, '-'));
  mkdirSync(dir, { recursive: true });
  for (const table of ['profiles', 'invites', 'events', 'event_stops', 'signups', 'photos']) {
    const rows: unknown[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await sb.from(table).select('*').range(from, from + 999);
      if (error) throw error;
      rows.push(...data); if (data.length < 1000) break;
    }
    writeFileSync(path.join(dir, `${table}.json`), JSON.stringify(rows, null, 2));
    console.log(`${table}: ${rows.length}`);
  }
  if (process.argv.includes('--data')) return console.log('✓ Dati salvati in', dir);
  const { data: photos } = await sb.from('photos').select('path,thumb_path');
  const { data: profiles } = await sb.from('profiles').select('avatar_path');
  const files = [...(photos ?? []).flatMap(p => [p.path, p.thumb_path]), ...(profiles ?? []).map(p => p.avatar_path).filter(Boolean)] as string[];
  for (const f of files) {
    const { data } = await sb.storage.from('photos').download(f);
    if (!data) continue;
    const out = path.join(dir, 'photos', f); mkdirSync(path.dirname(out), { recursive: true });
    writeFileSync(out, Buffer.from(await data.arrayBuffer()));
  }
  console.log(`✓ Backup completo in ${dir} (${files.length} file)`);
}
main().catch(e => { console.error(e.message ?? e); process.exit(1); });
