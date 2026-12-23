import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * B859: таблица пользователей при флаге `OPENQAREER_USERS_DB` лежит в PostgreSQL. Новое чтение `users`
 * из кода вне UserDirectory молча увидит пустую или устаревшую SQLite-таблицу, поэтому сборка краснеет.
 * Читать пользователей — через `server/auth/userDirectory.ts`.
 */
const ROOT = join(__dirname, '..', '..');
const SQL = /\b(?:FROM|JOIN|INTO|UPDATE)\s+users\b/iu;

/** Хранилища входа и сам UserDirectory: это и есть реализации на своей базе. */
const STORES = [
  // B845: миграция самой SQLite-таблицы, переносит значения из столбца в столбец.
  'server/auth/accountSchemaMigrations.ts',
  'server/auth/userDirectory.ts',
  'server/auth/exportIdentity.ts',
  'server/auth/sqliteAccountOpsStore.ts',
  'server/auth/sqliteAccountSecurityOps.ts',
  'server/auth/sqliteAdminAccessPersistence.ts',
  'server/auth/sqliteAdminUserPersistence.ts',
  'server/auth/sqlitePasskeyPersistence.ts',
  'server/auth/sqliteUserAccountStore.ts',
  'server/auth/adminUserManager.ts',
  'server/auth/authServiceCoreQueries.ts',
  'server/auth/capabilityConsentStore.ts',
  'server/auth/legalConsentStore.ts',
  'server/auth/revokeAccountSession.ts',
];

/** Хранилища PostgreSQL: читают свою базу. */
const PG_STORES = ['server/auth/postgres/', 'server/billing/postgres/'];

/** Остаётся до следующих частей шага 6; каждая строка должна исчезнуть вместе со своей частью. */
const PENDING: Readonly<Record<string, string>> = {
  'server/billing/sqliteBillingRepository.ts': 'ветка SQLite за портом BillingStore; чтения тарифа переедут в 5d-2',
  'server/billing/paymentEventStore.ts': 'B875: журнал оплат рядом со счетами, переезжает вместе с биллингом (5d-2)',
  'server/data/seoGoalRepository.ts': 'ветка SQLite; при флаге тестовые учётки приходят из UserDirectory',
  'scripts/count-email-collisions.mjs': 'разовый отчёт по SQLite',
  'scripts/count-orphan-candidate-rows.ts': 'разовый отчёт по SQLite',
  'scripts/mvpBaseline.mjs': 'разовый отчёт по SQLite',
  'scripts/user-region-census.ts': 'разовый отчёт по SQLite',
};

function sources(directory: string): string[] {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) {
      return name === '__fixtures__' || name === 'testHelpers' || name === 'node_modules' ? [] : sources(path);
    }
    return /\.(?:ts|mjs)$/u.test(name) && !/\.(?:test|contract)\.(?:ts|mjs)$/u.test(name) ? [path] : [];
  });
}

const found = [...sources(join(ROOT, 'server')), ...sources(join(ROOT, 'scripts'))]
  .filter((path) => SQL.test(readFileSync(path, 'utf8')))
  .map((path) => relative(ROOT, path).split(sep).join('/'));

const allowed = (path: string) =>
  STORES.includes(path) || PG_STORES.some((prefix) => path.startsWith(prefix)) || path in PENDING;

describe('B859: чтение users только через UserDirectory', () => {
  it('нет чтения таблицы users вне перечисленных мест', () => {
    expect(found.filter((path) => !allowed(path))).toEqual([]);
  });

  it('список исключений не держит лишнего', () => {
    expect([...STORES, ...Object.keys(PENDING)].filter((path) => !found.includes(path))).toEqual([]);
  });
});
