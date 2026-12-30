/**
 * B962: когда площадка в последний раз подтвердила, что вакансия склейки открыта.
 * `observed_ms` пишется только по ответу площадки (чтение списка или записи, открытая
 * страница); обход страниц и проверка ссылок карточку и склейку не переписывают.
 * Один запрос по первичному ключу на соединении только для чтения; сбой чтения
 * оставляет прежнюю дату карточки и страницу не роняет.
 */
import { DatabaseSync, type StatementSync } from 'node:sqlite';
import { applySqliteBusyTimeout, SQLITE_HTTP_BUSY_TIMEOUT_MS } from '../data/sqliteBusyTimeout';
import type { VacancyCluster } from '../domain/unifiedVacancy';
import { textRecordIdOf } from './catalogTextRecord';
import { sourceMemberKey } from './vacancyDeduplicator';

interface Reader {
  readonly database: DatabaseSync;
  readonly statement: StatementSync;
}

const readers = new Map<string, Reader>();
let failureLogged = false;

function reader(databasePath: string): Reader {
  const open = readers.get(databasePath);
  if (open?.database.isOpen) return open;
  const database = new DatabaseSync(databasePath, { readOnly: true });
  applySqliteBusyTimeout(database, SQLITE_HTTP_BUSY_TIMEOUT_MS);
  const statement = database.prepare(
    `SELECT max(observed_ms) AS ms FROM vacancy_pool_index
      WHERE id IN (SELECT value FROM json_each(?)) AND expired = 0`,
  );
  const created = { database, statement };
  readers.set(databasePath, created);
  return created;
}

function dropReader(databasePath: string): void {
  const stale = readers.get(databasePath);
  if (stale?.database.isOpen) stale.database.close();
  readers.delete(databasePath);
}

/** Test seam: tests delete their database files between cases. */
export function closeConfirmedOpenReaders(): void {
  for (const path of [...readers.keys()]) dropReader(path);
}

/**
 * Сколько номеров записей уходит в один запрос. Запрос идёт в главном потоке сайта, а у
 * склеек бывают десятки тысяч участников (30.12, прод: 54 873 участника читались 9,7 с).
 * У большой склейки подтверждение может не найтись — тогда остаётся дата карточки.
 */
export const CONFIRMED_IDS_LIMIT = 50;

/**
 * Своя запись карточки и участники с конца списка (добавленные последними). Дальше предела
 * список не читается: ключ участника — это и есть номер записи.
 */
export function confirmedRecordIds(cluster: VacancyCluster): readonly string[] {
  const ids = new Set([textRecordIdOf(cluster)]);
  for (let i = cluster.sources.length - 1; i >= 0 && ids.size < CONFIRMED_IDS_LIMIT; i -= 1) {
    const member = sourceMemberKey(cluster.sources[i]!);
    if (member) ids.add(member);
  }
  return [...ids];
}

export function readConfirmedOpenMs(
  databasePath: string,
  cluster: VacancyCluster,
): number | undefined {
  if (databasePath === ':memory:') return undefined;
  try {
    const ids = JSON.stringify(confirmedRecordIds(cluster));
    const row = reader(databasePath).statement.get(ids) as { ms: number | null } | undefined;
    return row?.ms ?? undefined;
  } catch (error: unknown) {
    dropReader(databasePath);
    const missingTable = error instanceof Error && /no such table/u.test(error.message);
    if (!missingTable && !failureLogged) {
      failureLogged = true;
      const errorName = error instanceof Error ? error.name : 'UnknownError';
      process.stderr.write(
        `${JSON.stringify({ level: 40, time: Date.now(), msg: 'confirmed-open-read-failed', errorName })}\n`,
      );
    }
    return undefined;
  }
}
