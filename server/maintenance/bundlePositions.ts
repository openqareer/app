import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';

/**
 * Бандл обслуживания склеен в один файл: номер строки в нём исходников не
 * называет. Сборка кладёт рядом сжатый `<бандл>.positions`
 * (scripts/bundlePositions.mjs): длина заголовка, JSON со списком файлов, затем
 * четыре столбца разностей Int32 «строка, колонка бандла, файл, строка исходника».
 */
interface Positions {
  readonly sources: readonly string[];
  readonly table: Int32Array;
}

function load(url: string): Positions | undefined {
  try {
    const raw = gunzipSync(readFileSync(`${fileURLToPath(url)}.positions`));
    const headerBytes = raw.readUInt32LE(0);
    const { sources } = JSON.parse(raw.subarray(4, 4 + headerBytes).toString('utf8')) as {
      sources: string[];
    };
    // Копия нужна ради выравнивания на 4 байта.
    const columns = new Int32Array(new Uint8Array(raw.subarray(4 + headerBytes)).buffer);
    const count = columns.length / 4;
    const table = new Int32Array(columns.length);
    for (let field = 0; field < 4; field += 1) {
      let value = 0;
      for (let row = 0; row < count; row += 1) {
        value += columns[field * count + row]!;
        table[row * 4 + field] = value;
      }
    }
    return { sources, table };
  } catch {
    return undefined;
  }
}

function find({ sources, table }: Positions, line: number, column: number): string | undefined {
  let low = 0;
  let high = table.length / 4 - 1;
  let found = -1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    const at = mid * 4;
    if (table[at]! < line || (table[at] === line && table[at + 1]! <= column)) {
      found = at;
      low = mid + 1;
    } else high = mid - 1;
  }
  return found < 0 ? undefined : `${sources[table[found + 2]!]}:${table[found + 3]! + 1}`;
}

/** Файл и строка исходника по кадру бандла; строки и колонки с нуля, как у V8. */
export function bundlePositions(): (
  url: string,
  line: number,
  column: number,
) => string | undefined {
  const cache = new Map<string, Positions | undefined>();
  return (url, line, column) => {
    if (!url.startsWith('file:')) return undefined;
    if (!cache.has(url)) cache.set(url, load(url));
    const positions = cache.get(url);
    return positions ? find(positions, line, column) : undefined;
  };
}
