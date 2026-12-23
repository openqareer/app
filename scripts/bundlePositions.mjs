import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Переводит карту исходников в компактную таблицу мест (читает bundlePositions.ts). */
export function encodePositions(map) {
  const rows = [];
  let source = 0;
  let sourceLine = 0;
  let sourceColumn = 0;
  let lastKey = '';
  map.mappings.split(';').forEach((group, line) => {
    let column = 0;
    for (const segment of group.split(',')) {
      if (!segment) continue;
      const values = [];
      let value = 0;
      let shift = 0;
      for (const char of segment) {
        const digit = BASE64.indexOf(char);
        value += (digit & 31) << shift;
        if (digit & 32) shift += 5;
        else {
          values.push(value & 1 ? -(value >>> 1) : value >>> 1);
          value = 0;
          shift = 0;
        }
      }
      column += values[0];
      if (values.length < 4) continue;
      source += values[1];
      sourceLine += values[2];
      sourceColumn += values[3];
      // Внутри зависимостей хватает файла: строки удвоили бы таблицу.
      const key = map.sources[source].includes('node_modules/')
        ? `${source}`
        : `${source}:${sourceLine}`;
      if (key !== lastKey) rows.push([line, column, source, sourceLine]);
      lastKey = key;
    }
  });
  const sources = map.sources.map((path) => path.replace(/^(\.\.\/)+/, ''));
  const header = Buffer.from(JSON.stringify({ sources }), 'utf8');
  const length = Buffer.alloc(4);
  length.writeUInt32LE(header.length);
  // Четыре столбца разностей подряд: так таблица сжимается в разы.
  const deltas = new Int32Array(rows.length * 4);
  for (let field = 0; field < 4; field += 1)
    rows.forEach((row, index) => {
      deltas[field * rows.length + index] = row[field] - (rows[index - 1]?.[field] ?? 0);
    });
  return gzipSync(Buffer.concat([length, header, Buffer.from(deltas.buffer)]), { level: 9 });
}

/** `<бандл>.map` → `<бандл>.positions`; сама карта в релиз не идёт. */
export function writePositions(bundle) {
  const map = JSON.parse(readFileSync(`${bundle}.map`, 'utf8'));
  writeFileSync(`${bundle}.positions`, encodePositions(map));
  rmSync(`${bundle}.map`);
}
