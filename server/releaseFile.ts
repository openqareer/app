import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Бандл лежит в корне выпуска или в `chunks/<имя>/`, исходник — не глубже трёх папок. */
const MAX_LEVELS = 4;

/**
 * B920: файл данных, который лежит в выпуске рядом с кодом, а не внутри каждого бандла.
 * Ищется вверх от модуля, затем от рабочей папки: проверки и тесты собирают сервер во временную
 * папку и запускают из репозитория.
 * @param paths путь в выпуске; следом — путь в исходниках, если он другой.
 * @param from `import.meta.url` вызывающего модуля.
 */
export function releaseFile(paths: string | readonly string[], from: string): string {
  const wanted = typeof paths === 'string' ? [paths] : paths;
  const roots: string[] = [];
  let dir = dirname(fileURLToPath(from));
  for (let level = 0; level < MAX_LEVELS; level += 1) {
    roots.push(dir);
    dir = dirname(dir);
  }
  roots.push(process.cwd());
  for (const root of roots) {
    const found = wanted.map((path) => join(root, path)).find((path) => existsSync(path));
    if (found) return found;
  }
  throw new Error(`release_file_missing: ${wanted[0]} (искали от ${fileURLToPath(from)} вверх)`);
}
