/**
 * B901: постоянные страницы обслуживания из файла релиза `current`. Файл пишет сборка; читается при каждой
 * сборке карты и рассылке, пока не изменился размер или время файла. Файла нет или он повреждён: предупреждение
 * и прошлый снимок; если прошлого нет, ошибка (сборка карты не запишет карту без постоянных страниц).
 */
import { readFileSync, statSync } from 'node:fs';
import { isMainThread } from 'node:worker_threads';
import { dirname, join, resolve } from 'node:path';
import {
  PERMANENT_PAGES_FILE,
  PERMANENT_PAGES_VERSION,
  type PermanentPages,
  type PermanentPagesManifest,
} from './permanentPagesTypes';

interface Loaded {
  readonly stamp: string;
  readonly pages: PermanentPages;
}

let last: Loaded | undefined;
let configuredPath: string | undefined;

/**
 * Путь задаёт запускающий процесс и передаёт потоку в аргументах задания. Поток запускается от import.meta.url,
 * который Node раскрывает до `releases/<sha>`, поэтому `process.argv[1]` в потоке — не путь ссылки обслуживания.
 */
export function setPermanentPagesPath(path: string): void {
  configuredPath = path;
}

function resolvedPath(): string {
  if (configuredPath) return configuredPath;
  if (!isMainThread) {
    throw new Error('permanent pages path was not passed to the worker thread');
  }
  return permanentPagesPath();
}

/** Каталог `current` рядом со ссылкой, с которой запущено обслуживание: `<корень>/maintenance/maintenance.mjs`. */
export function permanentPagesPath(
  env: NodeJS.ProcessEnv = process.env,
  entry: string = process.argv[1] ?? '',
): string {
  const explicit = env.OPENQAREER_PERMANENT_PAGES;
  if (explicit) return explicit;
  const root = env.OPENQAREER_RELEASE_ROOT ?? dirname(dirname(resolve(entry)));
  return join(root, 'current', PERMANENT_PAGES_FILE);
}

function isManifest(value: unknown): value is PermanentPagesManifest {
  const manifest = value as Partial<PermanentPagesManifest> | null;
  return (
    manifest?.version === PERMANENT_PAGES_VERSION &&
    Array.isArray(manifest.pages) &&
    manifest.pages.every(
      (page) => typeof page?.path === 'string' && typeof page.title === 'string',
    ) &&
    Array.isArray(manifest.localizedArticles)
  );
}

function warn(message: string): void {
  process.emitWarning(message, 'PermanentPagesWarning');
}

export function resetPermanentPagesForTest(): void {
  last = undefined;
  configuredPath = undefined;
}

export function readPermanentPages(path: string = resolvedPath()): PermanentPages {
  try {
    const stat = statSync(path);
    const stamp = `${stat.size}:${stat.mtimeMs}`;
    if (last?.stamp === stamp) return last.pages;
    const parsed: unknown = JSON.parse(readFileSync(path, 'utf8'));
    if (!isManifest(parsed)) throw new Error('unexpected format');
    last = { stamp, pages: { pages: parsed.pages, localizedArticles: parsed.localizedArticles } };
    return last.pages;
  } catch (error: unknown) {
    const reason = error instanceof Error ? error.message : String(error);
    if (last) {
      warn(`permanent pages file ${path} is unusable (${reason}); using the previous pages`);
      return last.pages;
    }
    throw new Error(
      `permanent pages file ${path} is unusable (${reason}) and there are no earlier pages`,
    );
  }
}
