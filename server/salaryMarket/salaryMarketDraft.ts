/**
 * B916: черновик расчёта зарплатных снимков. Хранит разобранный каталог, выбранные роли и готовые
 * снимки ролей: перезапуск продолжает с отметки. Черновик удаляется, когда снимки записаны.
 */
import type { DatabaseSync } from 'node:sqlite';
import type { SalaryMarketSnapshot } from '../../shared/salaryMarketSnapshot';
import { dropScratch, openScratch, type Scratch } from '../maintenance/scratchDb';
import { SALARY_CLASSIFIED_SQL } from './salaryMarketClassifiedCatalog';
import { publishedSalaryRoles, selectSalaryRolesToPublish } from './salaryMarketRetention';

const DRAFT_NAME = 'salary-scratch';
/** Начатый ночью расчёт доживает до следующей ночи; дальше данные уже старые. */
const DRAFT_MAX_AGE_MS = 48 * 60 * 60_000;
const DRAFT_SQL = `${SALARY_CLASSIFIED_SQL};
  CREATE TABLE salary_market_roles (
    position INTEGER PRIMARY KEY, role TEXT NOT NULL, opened INTEGER, payload TEXT
  )`;

export interface DraftRole {
  readonly position: number;
  readonly role: string;
  readonly opened: number | null;
  readonly payload: string | null;
}

export function openSalaryDraft(database: DatabaseSync, now: Date): Scratch {
  return openScratch(database, {
    name: DRAFT_NAME,
    shape: DRAFT_SQL,
    nowMs: now.getTime(),
    maxAgeMs: DRAFT_MAX_AGE_MS,
  });
}

export function dropSalaryDraft(database: DatabaseSync): void {
  dropScratch(database, DRAFT_NAME);
}

function storedRoles(draft: DatabaseSync): DraftRole[] {
  return draft
    .prepare('SELECT position, role, opened, payload FROM salary_market_roles ORDER BY position')
    .all() as unknown as DraftRole[];
}

/** Роли выбираются один раз на черновик: список не меняется между перезапусками. */
export function draftRoles(source: DatabaseSync, draft: DatabaseSync): DraftRole[] {
  const stored = storedRoles(draft);
  if (stored.length > 0) return stored;
  const { roles, openedSampleSizes } = selectSalaryRolesToPublish(
    draft,
    publishedSalaryRoles(source),
  );
  const insert = draft.prepare('INSERT INTO salary_market_roles VALUES (?, ?, ?, NULL)');
  draft.exec('BEGIN');
  roles.forEach((role, position) =>
    insert.run(position, role, openedSampleSizes.get(role) ?? null),
  );
  draft.exec('COMMIT');
  return storedRoles(draft);
}

export function saveRoleSnapshot(
  draft: DatabaseSync,
  position: number,
  snapshot: SalaryMarketSnapshot,
): void {
  draft
    .prepare('UPDATE salary_market_roles SET payload = ? WHERE position = ?')
    .run(JSON.stringify(snapshot), position);
}
