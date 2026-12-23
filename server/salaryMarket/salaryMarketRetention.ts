/**
 * B912: a salary page that has opened does not answer 404 the next night.
 * Publication takes the largest `SALARY_MARKET_ROLE_LIMIT` roles, so a role could
 * drop out while its sample barely changed. A published role now stays until its
 * sample falls below half of the sample it last had inside that limit.
 */
import type { DatabaseSync } from 'node:sqlite';
import { MIN_SALARY_MARKET_SAMPLE } from '../../shared/salaryMarketSnapshot';
import { selectClassifiedSalaryRoles } from './salaryMarketClassifiedCatalog';

export interface PublishedSalaryRole {
  readonly role: string;
  readonly openedSampleSize: number;
}

export interface SalaryRoleSelection {
  readonly roles: readonly string[];
  /** Only the roles held outside the limit: their baseline must survive the rewrite. */
  readonly openedSampleSizes: ReadonlyMap<string, number>;
}

export function publishedSalaryRoles(database: DatabaseSync): PublishedSalaryRole[] {
  const hasTable = database
    .prepare(
      "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'salary_market_snapshots'",
    )
    .get();
  if (!hasTable) return [];
  return database
    .prepare(
      `SELECT role, coalesce(json_extract(payload, '$.openedSampleSize'),
                             json_extract(payload, '$.sampleSize')) AS openedSampleSize
         FROM salary_market_snapshots ORDER BY role`,
    )
    .all()
    .map((row) => ({ role: String(row.role), openedSampleSize: Number(row.openedSampleSize) }));
}

export function selectSalaryRolesToPublish(
  database: DatabaseSync,
  published: readonly PublishedSalaryRole[],
): SalaryRoleSelection {
  const top = selectClassifiedSalaryRoles(database);
  const inTop = new Set(top);
  const count = database.prepare(
    'SELECT count(*) AS n FROM salary_market_classified WHERE role = ?',
  );
  const held = published.filter(({ role, openedSampleSize }) => {
    if (inTop.has(role)) return false;
    const current = Number(count.get(role)?.n ?? 0);
    return current >= MIN_SALARY_MARKET_SAMPLE && current * 2 >= openedSampleSize;
  });
  return {
    roles: [...top, ...held.map((entry) => entry.role)],
    openedSampleSizes: new Map(held.map((entry) => [entry.role, entry.openedSampleSize])),
  };
}
