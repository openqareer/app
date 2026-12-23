/**
 * INC-026 / B168: стиль первой отрисовки должен помещаться в одну часть доставки.
 * Выкатка меряет это на проде (`Verify public release`); здесь то же самое до
 * слияния. gzip прода (Caddy) жмёт на ~80 байт слабее, чем уровень 4 в Node,
 * поэтому предел здесь ниже прода.
 */
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const PART_BYTES = 12_288;
const EDGE_GAP_BYTES = 128;
const LIMIT = PART_BYTES - EDGE_GAP_BYTES;

const dist = process.argv[2] ?? 'dist';
const index = readFileSync(`${dist}/index.html`, 'utf8');
const sheets = [...index.matchAll(/<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"/gu)].map(
  (match) => match[1],
);
if (sheets.length === 0) throw new Error(`${dist}/index.html declares no stylesheet`);

for (const sheet of sheets) {
  const bytes = gzipSync(readFileSync(`${dist}${sheet}`), { level: 4 }).length;
  console.log(`first-paint stylesheet ${sheet}: ${bytes} bytes gzip, limit ${LIMIT}`);
  if (bytes > LIMIT) process.exitCode = 1;
}
