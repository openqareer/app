import { execFileSync } from 'node:child_process';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** Тот же предел, что в `deploy/openqareer-activate`: больший релиз хост не принимает. */
export const RELEASE_UNPACKED_LIMIT_BYTES = 100663296; // 96 МиБ
/** B871: меньше этого запаса сборка предупреждает в CI, но не падает. */
export const RELEASE_SIZE_WARNING_MARGIN_BYTES = 5 * 1024 * 1024;

/** Сумма размеров файлов — так же считает активация по списку архива. */
export function unpackedBytesOf(dir) {
  return readdirSync(dir, { withFileTypes: true }).reduce((total, entry) => {
    const path = join(dir, entry.name);
    return total + (entry.isDirectory() ? unpackedBytesOf(path) : statSync(path).size);
  }, 0);
}

/** Прод 08.12: перебор обнаруживался только при активации, и все выкаты вставали. */
export function assertReleaseFits(dir, limit = RELEASE_UNPACKED_LIMIT_BYTES, warn = console.warn) {
  const bytes = unpackedBytesOf(dir);
  if (bytes > limit) {
    throw new Error(`release is ${bytes} bytes unpacked, the host accepts at most ${limit}`);
  }
  const left = limit - bytes;
  if (left < RELEASE_SIZE_WARNING_MARGIN_BYTES) {
    warn(
      `::warning title=Release size::release is ${bytes} bytes unpacked, ${left} bytes left of ${limit}`,
    );
  }
  return bytes;
}

/**
 * Сервер принимает архив не больше 32 МиБ (`ulimit -f` в `deploy/openqareer-ci-command` и проверка в
 * `deploy/openqareer-activate`). PR краснеет раньше, чтобы запас не кончился уже на выкатке.
 */
export const RELEASE_ARCHIVE_CI_LIMIT_BYTES = 30 * 1024 * 1024;

/** Размер `tar.gz` каталога: тем же gzip по умолчанию, что и в задании выпуска. */
export function archiveBytesOf(dir) {
  return execFileSync('tar', ['-czf', '-', '-C', dir, '.'], { maxBuffer: 256 * 1024 * 1024 })
    .length;
}

export function assertArchiveFits(dir, limit = RELEASE_ARCHIVE_CI_LIMIT_BYTES) {
  const bytes = archiveBytesOf(dir);
  if (bytes > limit) {
    throw new Error(
      `release archive is ${bytes} bytes, the check allows ${limit}; the host refuses more than ` +
        '32 MiB and every deploy stops. Look for data bundled into server files and unused files in public/.',
    );
  }
  return bytes;
}
