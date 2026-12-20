import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * B859: тариф и лестница читаются только через ворота (`gateAccess`, `billingFor`, `AccountBoundBilling`) и
 * репозитории самого биллинга. Новый код, который берёт `billingRepository.ladder` и подобное напрямую,
 * при PostgreSQL прочитал бы тариф из старой базы. Команда поиска из теста:
 *   grep -rnE "(billingRepository|billing|repository)\??\.(ladder|consultation)\b" server
 */
const DIRECT_READ = /(billingRepository|billing|repository)\??\.(ladder|consultation)\b|billingRepository\??\.(getEffectivePlan|getEffectivePlanForCandidate|getQuotaSummary|getApplicationPeriod|consumeQuota|canCandidateUseLlm|candidateAccount)/;

/** Берут аккаунт значением: из `gateAccess` или `billingFor`. */
const THROUGH_GATES = new Set([
  'server/routes/consultationGate.ts',
  'server/routes/campaignRoleGuard.ts',
  'server/billing/quotaRoutes.ts',
  'server/billing/gateBilling.ts',
]);

/** Ещё читают SQLite напрямую: убираются следующими PR шага (б); новых сюда не добавлять. */
const STILL_DIRECT = new Set([
  'server/app.ts',
  // requireLinkedinPlan: переведён в #2063; убрать после его слияния.
  'server/routes/tariffQuotaGuard.ts',
  'server/routes/fitCalculationGate.ts',
  'server/vacancies/ownVacancy/ownVacancyComparison.ts',
]);

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === 'node_modules' ? [] : sources(path);
    return name.endsWith('.ts') && !name.endsWith('.test.ts') ? [path] : [];
  });
}

describe('B859: тариф читается только через ворота', () => {
  it('нет чтений тарифа из SQLite в файлах вне списков', () => {
    const root = join(__dirname, '..', '..');
    const offenders = sources(join(root, 'server'))
      .map((path) => relative(root, path))
      .filter((path) => !path.startsWith('server/billing/sqlite') && !path.startsWith('server/billing/postgres/')
        && !path.startsWith('server/billing/billingStore') && !path.endsWith('Repository.ts'))
      .filter((path) => DIRECT_READ.test(readFileSync(join(root, path), 'utf8')))
      .filter((path) => !THROUGH_GATES.has(path) && !STILL_DIRECT.has(path));
    expect(offenders).toEqual([]);
  });
});
