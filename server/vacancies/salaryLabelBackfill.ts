/**
 * B866: подпись зарплаты с периодом для строк, записанных до него.
 *
 * Новые строки получают «15 $ в час» при записи (`salaryLabelOf`); старые подписи
 * («15 $», «157 500 — 283 500 $») дописывает этот проход: пачками по ключу строки, с курсором
 * в таблице состояния, поэтому после перезапуска он идёт дальше, а не сначала. Подписи
 * считаются вне транзакции; под блокировкой записи только `UPDATE` изменившихся строк, с
 * проверкой, что строку не успели переписать. Схема не меняется, ни одной долгой транзакции.
 *
 * Откат на прежнюю версию безопасен: она читает подпись как текст, а хвост «в год» её
 * разборщики видят как неизвестный знак и пропускают строку, не падая.
 *
 * Как увидеть конец на проде: обе строки таблицы `salary_label_backfill_state`
 * (`…:entries`, `…:archive`) имеют `completed = 1`; в журнале — `salary-label-backfill-completed`.
 */
import type { DatabaseSync } from 'node:sqlite';
import type { VacancySalary } from '../domain/unifiedVacancy';
import { parseSalaryLabel } from './catalogSalaryStats';
import { labelPeriodOf, SALARY_PERIOD_TAIL, salaryLabelOf, splitSalaryLabel } from './salaryLabel';

export const SALARY_LABEL_BACKFILL_KEY = 'salary-label-period-v1';

const STATE_TABLE_SQL = `CREATE TABLE IF NOT EXISTS salary_label_backfill_state (
  key TEXT PRIMARY KEY,
  cursor TEXT NOT NULL,
  completed INTEGER NOT NULL CHECK (completed IN (0, 1)),
  updated_at INTEGER NOT NULL
) STRICT`;

const CODE_OF_SIGN: Readonly<Record<string, string>> = {
  '₽': 'RUR',
  $: 'USD',
  '€': 'EUR',
  '£': 'GBP',
};

/** Подпись прежнего выпуска без периода получает хвост по правилу периода; прочие — как есть. */
export function labelWithPeriod(label: string, cluster?: ClusterSalary): string {
  if (splitSalaryLabel(label).period) return label;
  const parsed = parseSalaryLabel(label);
  if (!parsed) return label;
  if (cluster?.salary) {
    const fresh = salaryLabelOf(cluster.salary, cluster.sources ?? []);
    if (fresh && splitSalaryLabel(fresh).body === label) return fresh;
  }
  const currency = CODE_OF_SIGN[parsed.sign] ?? (parsed.sign === '' ? 'RUR' : undefined);
  if (!currency) return label;
  const period = labelPeriodOf({ from: parsed.from, to: parsed.to, currency });
  // Архив и строки без кластера: час подписывается (замер прода 16.12: потеря «k» — доли процента,
  // без этого шесть тысяч архивных страниц остались бы «53 — 55 $» без периода).
  return period ? `${label} ${SALARY_PERIOD_TAIL[period]}` : label;
}

function readState(database: DatabaseSync, key: string): { cursor: string; completed: boolean } {
  database.exec(STATE_TABLE_SQL);
  const row = database
    .prepare('SELECT cursor, completed FROM salary_label_backfill_state WHERE key = ?')
    .get(key) as { cursor: string; completed: number } | undefined;
  return { cursor: row?.cursor ?? '', completed: row?.completed === 1 };
}

function writeState(database: DatabaseSync, key: string, cursor: string, done: boolean): void {
  database
    .prepare(
      `INSERT INTO salary_label_backfill_state (key, cursor, completed, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET cursor = excluded.cursor,
         completed = excluded.completed, updated_at = excluded.updated_at`,
    )
    .run(key, cursor, done ? 1 : 0, Math.floor(Date.now() / 1000));
}

export interface SalaryLabelBatchResult {
  readonly scanned: number;
  readonly updated: number;
  readonly completed: boolean;
}

interface Target {
  readonly table: 'catalog_entries' | 'catalog_archive_cards';
  readonly keyColumn: 'cluster_id' | 'entry_key';
  readonly suffix: 'entries' | 'archive';
}

const TARGETS: readonly Target[] = [
  { table: 'catalog_entries', keyColumn: 'cluster_id', suffix: 'entries' },
  { table: 'catalog_archive_cards', keyColumn: 'entry_key', suffix: 'archive' },
];

function tableExists(database: DatabaseSync, table: string): boolean {
  return Boolean(
    database.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(table),
  );
}

/** Зарплата кластера и виды его источников (текстовый разбор терял «k»). */
export interface ClusterSalary {
  readonly salary?: VacancySalary;
  readonly sources?: readonly string[];
}

function clusterSalary(database: DatabaseSync, id: string): ClusterSalary | undefined {
  const row = database.prepare('SELECT cluster_json FROM vacancy_clusters WHERE id = ?').get(id) as
    { cluster_json: string } | undefined;
  if (!row) return undefined;
  try {
    const parsed = JSON.parse(row.cluster_json) as {
      salary?: VacancySalary;
      sources?: Array<{ sourceType?: string }>;
    };
    return {
      salary: parsed.salary,
      sources: (parsed.sources ?? []).flatMap((source) =>
        source.sourceType ? [source.sourceType] : [],
      ),
    };
  } catch {
    return undefined;
  }
}

function runTarget(database: DatabaseSync, target: Target, limit: number, key: string) {
  const stateKey = `${key}:${target.suffix}`;
  const state = readState(database, stateKey);
  if (state.completed || !tableExists(database, target.table))
    return { scanned: 0, updated: 0, completed: true };
  const rows = database
    .prepare(
      `SELECT ${target.keyColumn} AS id, salary_label AS label FROM ${target.table}
        WHERE ${target.keyColumn} > ? AND salary_label IS NOT NULL AND salary_label <> ''
        ORDER BY ${target.keyColumn} LIMIT ?`,
    )
    .all(state.cursor, limit) as unknown as Array<{ id: string; label: string }>;
  if (rows.length === 0) {
    writeState(database, stateKey, state.cursor, true);
    return { scanned: 0, updated: 0, completed: true };
  }
  const withClusters =
    target.table === 'catalog_entries' && tableExists(database, 'vacancy_clusters');
  const changes = rows.flatMap((row) => {
    const next = labelWithPeriod(
      row.label,
      withClusters ? clusterSalary(database, row.id) : undefined,
    );
    return next === row.label ? [] : [{ ...row, next }];
  });
  const update = database.prepare(
    `UPDATE ${target.table} SET salary_label = ? WHERE ${target.keyColumn} = ? AND salary_label = ?`,
  );
  database.exec('BEGIN IMMEDIATE');
  try {
    for (const change of changes) update.run(change.next, change.id, change.label);
    writeState(database, stateKey, rows[rows.length - 1]!.id, false);
    database.exec('COMMIT');
  } catch (error: unknown) {
    database.exec('ROLLBACK');
    throw error;
  }
  return { scanned: rows.length, updated: changes.length, completed: false };
}

/** Одна пачка: сначала строки каталога, потом архивные карточки. */
export function runSalaryLabelBackfillBatch(
  database: DatabaseSync,
  limit: number,
  key = SALARY_LABEL_BACKFILL_KEY,
): SalaryLabelBatchResult {
  let scanned = 0;
  let updated = 0;
  for (const target of TARGETS) {
    const result = runTarget(database, target, limit, key);
    scanned += result.scanned;
    updated += result.updated;
    if (!result.completed) return { scanned, updated, completed: false };
  }
  return { scanned, updated, completed: true };
}
