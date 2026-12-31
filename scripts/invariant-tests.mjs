#!/usr/bin/env node
// Tests that read the source tree instead of importing it: `vitest --changed`
// never selects them, so the light run always runs them (B804).
// A new test that walks a directory goes into one of the two lists.
import { fileURLToPath } from 'node:url';

export const INVARIANT_TESTS = [
  // B912: walks the tree to see that only the catalog routes import the Yandex switch.
  'server/yandexIndexingRoute.test.ts',
  // B911: читает весь server/: новый прямой markExpired оставляет карточку в каталоге.
  'server/vacancies/markExpiredGuard.test.ts',
  // Reads the workflow file, which `--changed` cannot follow.
  'scripts/ci-diff-base.test.mjs',
  'scripts/ci-plan.test.mjs',
  'scripts/desktop-retry.test.mjs',
  // B845: словари против всех вызовов t().
  'scripts/i18n/catalogs.test.ts',
  'scripts/vite/logicalVarToPhysical.test.ts',
  // 23.12: читает граф импортов фоновых бандлов и public/og; архив выпуска перерос предел сервера.
  'scripts/releaseArchiveContents.test.ts',
  // B859: читают весь server/ по типам; пропущенный await у проверки входа.
  // B859: ищет по всему server/ чтения тарифа мимо ворот.
  'server/billing/tariffReadGuard.test.ts',
  'server/auth/asyncMisuseRepo.test.ts',
  'server/data/noAwaitInTransaction.test.ts',
  'server/data/usersReadBoundary.test.ts',
  'server/data/candidateExportCoverage.test.ts',
  // B878: ни один ADD COLUMN на большой таблице во всём server/.
  'server/data/bigTableAlter.test.ts',
  'server/data/databaseBoundary.test.ts',
  'server/routes/routeTableAccess.test.ts',
  // B878: сверяет таблицы со ссылками людей с CREATE TABLE по всему server/.
  'server/vacancies/expiredPurge.test.ts',
  'server/vacancies/expiredPurgeCoverage.test.ts',
  // B878: ищет по всему server/ чтения описаний пула в обход распаковки.
  'server/vacancies/poolText.test.ts',
  // B878: чтения сжатых карточек компаний и журнала разбиений мимо общего модуля.
  'server/storePack/packedFieldsGuard.test.ts',
  'server/routes/accountPurgeCoverage.test.ts',
  'src/features/admin/sourceCountLabel.test.ts',
  'src/features/b640/noSourceMark.test.ts',
  'src/features/shell/brandPalette.test.ts',
  'src/features/shell/copyBoundaries.test.ts',
  'src/features/shell/cssContract.test.ts',
  'src/features/shell/cssTokenContract.test.ts',
  'src/features/shell/productVocabulary.test.ts',
];

/** Walk only their own temporary or build folders. */
export const NOT_INVARIANT = [
  'scripts/build-desktop-dist.test.ts',
  'scripts/google-seo-snapshot.integration.test.mjs',
  'scripts/og-images.test.ts',
  'scripts/route-asset-budget.test.mjs',
  'scripts/seo-prepared-projection.test.ts',
  'src/features/site/vacancyCountSurfaces.test.tsx',
  'server/candidateMail/sqliteMailStore.test.ts',
  'server/observability/cpuProfileOnSignal.test.ts',
  'server/vacancies/collectorBuffer.test.ts',
  'server/vacancies/collectorIntake.test.ts',
];

const TEST_FILE = /^(src|server|shared|scripts)\/.*\.test\.(ts|tsx|mjs)$/;
const WALKS = /readdir(Sync)?\(|globSync\(|import\.meta\.glob/;

/** A test that walks a directory and is in neither list: CI and pre-commit both stop on it. */
export function isUnlistedWalker(file, read) {
  if (!TEST_FILE.test(file)) return false;
  if (INVARIANT_TESTS.includes(file) || NOT_INVARIANT.includes(file)) return false;
  return WALKS.test(read(file));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(INVARIANT_TESTS.join('\n'));
