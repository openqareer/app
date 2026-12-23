#!/usr/bin/env node
// Прод 23.12: архив выпуска перерос предел сервера, и это стало видно только при выкатке.
// Запускается после сборки на каждой проверке PR: node scripts/check-release-archive.mjs [dist]
import { assertArchiveFits, RELEASE_ARCHIVE_CI_LIMIT_BYTES } from './releaseSize.mjs';

try {
  const bytes = assertArchiveFits(process.argv[2] ?? 'dist');
  const mib = (value) => (value / 1024 / 1024).toFixed(2);
  console.log(
    `release-archive: ok, ${mib(bytes)} MiB of ${mib(RELEASE_ARCHIVE_CI_LIMIT_BYTES)} MiB`,
  );
} catch (error) {
  console.error(`::error title=Release archive size::${error.message}`);
  process.exit(1);
}
