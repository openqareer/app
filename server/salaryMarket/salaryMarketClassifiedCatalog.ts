import type { DatabaseSync } from 'node:sqlite';
import {
  SALARY_MARKET_ROLE_LIMIT,
  type SalaryMarketGrade,
} from '../../shared/salaryMarketSnapshot';
import { classifySalaryMarketTitle } from './salaryMarketClassification';

interface SourceRow {
  readonly cluster_id: string;
  readonly title: string;
  readonly role_slug: string | null;
  readonly skills_json: string;
  readonly skills_withheld: number;
  readonly salary_json: string | null;
  readonly location: string | null;
  readonly is_remote: number;
}
export interface ClassifiedSalaryRow {
  readonly cluster_id: string;
  readonly role: string;
  readonly role_label: string;
  readonly profession_kind: 'b267' | 'unclassified_title';
  readonly profession_id: string | null;
  readonly matched_alias: string | null;
  readonly grade: SalaryMarketGrade;
  readonly marker: string | null;
  readonly skills_json: string;
  readonly skills_withheld: number;
  readonly salary_json: string | null;
  readonly location: string | null;
  readonly is_remote: number;
}

/** Maintenance-only classification: 500 public source rows in JS, the complete projection in the draft. */
export const SALARY_CLASSIFIED_SQL = `CREATE TABLE salary_market_classified (
    cluster_id TEXT NOT NULL, role TEXT NOT NULL, role_label TEXT NOT NULL,
    profession_kind TEXT NOT NULL, profession_id TEXT, matched_alias TEXT,
    grade TEXT NOT NULL, marker TEXT, skills_json TEXT NOT NULL, skills_withheld INTEGER NOT NULL, salary_json TEXT, location TEXT, is_remote INTEGER NOT NULL,
    PRIMARY KEY (role, cluster_id)
  ) WITHOUT ROWID;
  CREATE TABLE salary_market_cursor (cluster_id TEXT NOT NULL, done INTEGER NOT NULL);
  INSERT INTO salary_market_cursor VALUES ('', 0)`;

/**
 * B916: порция берётся обходом по `cluster_id`. Унарный плюс не даёт SQLite выбрать индекс по
 * статусу и дате: с ним каждая порция перебирала всё 90-дневное окно (2 млн строк) и сортировала
 * его заново. Прод 23.12: 500 строк за 114 с против 0,1 с, строки те же.
 */
const SOURCE_PAGE_SQL = `SELECT e.cluster_id, e.title, e.role_slug, e.skills_json, e.location, e.is_remote,
    json_extract(c.cluster_json, '$.salary') AS salary_json,
    EXISTS(SELECT 1 FROM json_each(c.cluster_json, '$.sources') source
      WHERE json_extract(source.value, '$.sourceId') = 'src-himalayas-api') AS skills_withheld
    FROM catalog_entries e
    LEFT JOIN vacancy_clusters c ON c.id = e.cluster_id
    WHERE e.cluster_id > ? AND +e.status = 'active' AND +e.published_ms >= ? AND +e.published_ms <= ?
    ORDER BY e.cluster_id LIMIT 500`;

function classifiedValues(row: SourceRow) {
  const value = classifySalaryMarketTitle(row.title, row.role_slug);
  const known = value.profession.kind === 'b267' ? value.profession : null;
  return [
    row.cluster_id,
    value.role,
    value.roleLabel,
    value.profession.kind,
    known?.roleId ?? null,
    known?.matchedAlias ?? null,
    value.grade.grade,
    value.grade.marker,
    row.skills_json,
    row.skills_withheld,
    row.salary_json,
    row.location,
    row.is_remote,
  ];
}

/** Порция строк и отметка о ней пишутся вместе: после остановки ничего не считается дважды. */
function savePage(draft: DatabaseSync, rows: readonly SourceRow[], cursor: string): void {
  const insert = draft.prepare(
    'INSERT INTO salary_market_classified VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
  );
  const values = rows.map(classifiedValues);
  draft.exec('BEGIN');
  for (const row of values) insert.run(...row);
  draft
    .prepare('UPDATE salary_market_cursor SET cluster_id = ?, done = ?')
    .run(cursor, rows.length ? 0 : 1);
  draft.exec('COMMIT');
}

export function prepareClassifiedSalaryCatalog(
  source: DatabaseSync,
  draft: DatabaseSync,
  now: Date,
): void {
  const saved = draft.prepare('SELECT cluster_id, done FROM salary_market_cursor').get() as {
    cluster_id: string;
    done: number;
  };
  if (saved.done) return;
  const read = source.prepare(SOURCE_PAGE_SQL);
  let cursor = saved.cluster_id;
  while (true) {
    const rows = read.all(
      cursor,
      now.getTime() - 90 * 86_400_000,
      now.getTime(),
    ) as unknown as SourceRow[];
    cursor = rows.at(-1)?.cluster_id ?? cursor;
    savePage(draft, rows, cursor);
    if (rows.length === 0) break;
  }
}

/** Canonical professions first, then sample size and slug; fallback titles never share an invented profession. */
export function selectClassifiedSalaryRoles(database: DatabaseSync): string[] {
  return (
    database
      .prepare(
        `SELECT role FROM salary_market_classified GROUP BY role
    ORDER BY (max(profession_kind) = 'b267') DESC, count(*) DESC, role ASC LIMIT ?`,
      )
      .all(SALARY_MARKET_ROLE_LIMIT) as { role: string }[]
  ).map((row) => row.role);
}

export function classifiedSalaryPage(
  database: DatabaseSync,
  role: string,
  cursor: string,
): ClassifiedSalaryRow[] {
  return database
    .prepare(
      `SELECT * FROM salary_market_classified
    WHERE role = ? AND cluster_id > ? ORDER BY cluster_id LIMIT 500`,
    )
    .all(role, cursor) as unknown as ClassifiedSalaryRow[];
}
