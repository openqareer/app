/**
 * B921: зарплаты профессий США для страницы на английском — из тех же срезов, что читает
 * обновление веб-процесса (B788, `countrySlices`). Только доллары за год и выборка от
 * MIN_COUNTRY_SALARY_SAMPLE; ниже порога профессии на странице нет.
 */
import type { DatabaseSync } from 'node:sqlite';
import { ontology } from '../../shared/roleOntology';
import type { CountryRole, CountryRoleFigure } from '../../shared/foreignSalary';
import {
  MIN_COUNTRY_SALARY_SAMPLE,
  type SalaryMarketGrade,
  type SalaryMarketSnapshot,
} from '../../shared/salaryMarketSnapshot';
import { readSalaryMarketSnapshot } from './salaryMarketSnapshot';

export type { CountryRole, CountryRoleFigure };

const GRADE_ORDER: readonly (SalaryMarketGrade | 'all')[] = [
  'all',
  'junior',
  'middle',
  'senior',
  'lead',
];

export function usRoleOf(snapshot: SalaryMarketSnapshot): CountryRole | null {
  if (snapshot.profession?.kind !== 'b267') return null;
  const title = ontology.rolesById.get(snapshot.profession.roleId)?.titleEn;
  if (!title) return null;
  const figures = GRADE_ORDER.flatMap((grade): CountryRoleFigure[] => {
    const best = (snapshot.countrySlices ?? [])
      .filter((slice) => slice.country === 'US' && slice.grade === grade)
      .flatMap((slice) => slice.groups)
      .filter((group) => group.currency === 'USD' && group.period === 'year')
      .sort((a, b) => b.sampleSize - a.sampleSize)[0];
    if (!best || best.sampleSize < MIN_COUNTRY_SALARY_SAMPLE) return [];
    const { sampleSize, taxBasis, lower, upper } = best;
    return [{ grade, sampleSize, taxBasis, lower, upper }];
  });
  if (figures[0]?.grade !== 'all') return null;
  return { role: snapshot.role, label: title, updatedAt: snapshot.updatedAt, figures };
}

export function readUsRoles(database: DatabaseSync): CountryRole[] {
  const table = database
    .prepare(
      "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'salary_market_snapshots'",
    )
    .get();
  if (!table) return [];
  const rows = database.prepare('SELECT role FROM salary_market_snapshots').all() as Array<{
    role: string;
  }>;
  return rows.flatMap(({ role }) => {
    const snapshot = readSalaryMarketSnapshot(database, role);
    const value = snapshot ? usRoleOf(snapshot) : null;
    return value ? [value] : [];
  });
}

let roles: ReadonlyMap<string, CountryRole> | null = null;

/** Обновление заменяет весь набор: выпавшая ниже порога профессия пропадает. */
export function setUsRoles(next: readonly CountryRole[]): void {
  roles = new Map(next.map((row) => [row.role, row]));
}

/** `undefined` — обновления ещё не было. */
export function cachedUsRoles(): readonly CountryRole[] | undefined {
  return roles
    ? [...roles.values()].sort((a, b) => b.figures[0]!.sampleSize - a.figures[0]!.sampleSize)
    : undefined;
}

export function resetUsRoles(): void {
  roles = null;
}
