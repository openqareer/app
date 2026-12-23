import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Бандл лежит в корне выпуска или в `chunks/<имя>/`, исходник — не глубже трёх папок. */
const MAX_LEVELS = 4;

/**
 * B920: файл данных, который лежит в выпуске рядом с кодом, а не внутри каждого бандла.
 * Поиск вверх от модуля: путь один и тот же в выпуске и в исходниках.
 * @param from `import.meta.url` вызывающего модуля.
 */
export function releaseFile(path: string, from: string): string {
  let dir = dirname(fileURLToPath(from));
  for (let level = 0; level < MAX_LEVELS; level += 1) {
    const candidate = join(dir, path);
    if (existsSync(candidate)) return candidate;
    dir = dirname(dir);
  }
  throw new Error(`release_file_missing: ${path} (искали от ${fileURLToPath(from)} вверх)`);
}
