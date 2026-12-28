/**
 * B976: замер отбора карточек на настоящей базе до выпуска, только чтение.
 * Печатает строку на каждую порцию (`rows`, `candidates`, `queryMs`, `liveMb`) и итог: отчёт
 * отбора (`ms`, `maxChunkMs`) и память (`peakLiveMb` — удерживаемая, `peakMb` — с мусором).
 * Порог: всё — 5 минут, порция — 2 с, удерживаемая память — 100 МБ.
 *
 *   npx esbuild scripts/measure-sitemap-cards.ts --bundle --platform=node --format=esm \
 *     --outfile=/tmp/measure-sitemap-cards.mjs \
 *     --banner:js="import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);"
 *   scp /tmp/measure-sitemap-cards.mjs openqareer-de-1:/tmp/
 *   ssh openqareer-de-1 'cd /opt/openqareer/current && timeout 330 nice -n 19 ionice -c3 \
 *     node --expose-gc /tmp/measure-sitemap-cards.mjs /var/lib/openqareer/openqareer.db'
 */
import { DatabaseSync } from 'node:sqlite';
import { SITEMAP_CARD_PORTION_DEFAULT } from '../server/seo/catalogSitemapJob';
import { selectSitemapCards } from '../server/seo/catalogSitemapCardSelection';

const path = process.argv[2];
if (!path) throw new Error('usage: measure-sitemap-cards <database>');
const database = new DatabaseSync(path, { readOnly: true });
database.exec('PRAGMA busy_timeout = 10000;');

// С `--expose-gc` `liveMb` — занятое после сборки мусора, то есть то, что отбор держит.
const gc = (globalThis as { gc?: () => void }).gc;
const usedMb = (): number => {
  const { heapUsed, arrayBuffers } = process.memoryUsage();
  return Math.round((heapUsed + arrayBuffers) / 1_048_576);
};
let peakMb = 0;
let peakLiveMb = 0;
let liveMb = 0;
const sample = (): void => void (peakMb = Math.max(peakMb, usedMb()));
const pause = async (): Promise<void> => {
  sample();
  gc?.();
  liveMb = usedMb();
  peakLiveMb = Math.max(peakLiveMb, liveMb);
  await new Promise((resolve) => setTimeout(resolve, 50));
};
gc?.();
const startMb = usedMb();
const timer = setInterval(sample, 100);

const print = (line: object): void => void process.stdout.write(`${JSON.stringify(line)}\n`);
const { report } = await selectSitemapCards(database, new Date(), SITEMAP_CARD_PORTION_DEFAULT, {
  pause,
  onChunk: (chunk) => print({ ...chunk, liveMb }),
});
sample();
clearInterval(timer);
database.close();
const rssMb = Math.round(process.memoryUsage().rss / 1_048_576);
print({ ...report, startMb, peakLiveMb, peakMb, rssMb });
