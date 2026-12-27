/**
 * B976: замер отбора карточек на настоящей базе до выпуска, только чтение.
 * Печатает отчёт (`total`, `ms`, `sortMs`, `tempBytes`, состав). Порог выпуска: 5 минут и 1 ГБ.
 *
 *   npx esbuild scripts/measure-sitemap-cards.ts --bundle --platform=node --format=esm \
 *     --outfile=/tmp/measure-sitemap-cards.mjs \
 *     --banner:js="import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);"
 *   scp /tmp/measure-sitemap-cards.mjs openqareer-de-1:/tmp/
 *   ssh openqareer-de-1 'cd /opt/openqareer/current && timeout 330 nice -n 19 ionice -c3 \
 *     node /tmp/measure-sitemap-cards.mjs /var/lib/openqareer/openqareer.db'
 */
import { DatabaseSync } from 'node:sqlite';
import { SITEMAP_CARD_PORTION_DEFAULT } from '../server/seo/catalogSitemapJob';
import { selectSitemapCards } from '../server/seo/catalogSitemapCardSelection';

const path = process.argv[2];
if (!path) throw new Error('usage: measure-sitemap-cards <database>');
const database = new DatabaseSync(path, { readOnly: true });
database.exec('PRAGMA busy_timeout = 10000;');
const { report } = selectSitemapCards(database, new Date(), SITEMAP_CARD_PORTION_DEFAULT);
database.close();
process.stdout.write(`${JSON.stringify(report)}\n`);
