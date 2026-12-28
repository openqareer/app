import type { DatabaseSync, StatementSync } from 'node:sqlite';
import { sourceMemberKeys } from './vacancyDeduplicator';
import type { VacancyCluster } from '../domain/unifiedVacancy';

/**
 * Проверка стоит в запросе посетителя, поэтому большую карточку не читаем и не разбираем.
 * Замер на проде 29.12, 20 тыс. карточек из выборки: медиана 1,2 КБ, 99,9 % до 77 КБ,
 * наибольшая 0,9 МБ; гигант cluster-src-indeed:0148b157091b6ebd — 22 МБ.
 */
export const MAX_CHECKED_CLUSTER_BYTES = 2 * 1024 * 1024;

/**
 * B941: статус карточки каталога не говорит, что у неё осталась открытая запись (прод 24.12:
 * около 1,7 тыс. «открытых» карточек, все записи которых сняты). Карточка закрыта, когда
 * хотя бы одна её запись известна снятой и ни одна не открыта. Нет ни одной известной записи —
 * ничего не доказано, такую карточку снимает проход сирот.
 */
export function createClosedClusterCheck(database: DatabaseSync): (clusterId: string) => boolean {
  let statements: Statements | undefined;
  return (clusterId) => {
    // База без пула (только карточки) ничего не доказывает о записях.
    if (!statements && !hasPoolTables(database)) return false;
    statements ??= prepare(database);
    const founder = clusterId.replace(/^cluster-/u, '');
    const own = statements.state.get(founder) as RecordState | undefined;
    if (own && own.expired === 0) return false;
    const row = statements.cluster.get(MAX_CHECKED_CLUSTER_BYTES, clusterId) as
      | { json: string | null }
      | undefined;
    // Пустое содержимое у найденной карточки — она выше предела: закрытие не доказано.
    if (row && row.json === null) return false;
    let buried = own !== undefined || statements.gone.get(founder) !== undefined;
    for (const id of memberIds(row?.json ?? undefined)) {
      const state = statements.state.get(id) as RecordState | undefined;
      if (state?.expired === 0) return false;
      buried ||= state !== undefined || statements.gone.get(id) !== undefined;
    }
    return buried;
  };
}

interface RecordState {
  readonly expired: number;
}

interface Statements {
  readonly state: StatementSync;
  readonly gone: StatementSync;
  readonly cluster: StatementSync;
}

function hasPoolTables(database: DatabaseSync): boolean {
  const found = database
    .prepare(
      `SELECT count(*) AS n FROM sqlite_master WHERE type = 'table'
         AND name IN ('vacancy_pool_index', 'vacancy_pool_gone', 'vacancy_clusters')`,
    )
    .get() as { n: number };
  return found.n === 3;
}

function prepare(database: DatabaseSync): Statements {
  return {
    state: database.prepare('SELECT expired FROM vacancy_pool_index WHERE id = ?'),
    gone: database.prepare('SELECT 1 FROM vacancy_pool_gone WHERE id = ?'),
    // octet_length берёт размер из заголовка строки и не поднимает само содержимое.
    cluster: database.prepare(
      `SELECT CASE WHEN octet_length(cluster_json) <= ? THEN cluster_json END AS json
         FROM vacancy_clusters WHERE id = ?`,
    ),
  };
}

function memberIds(clusterJson: string | undefined): Iterable<string> {
  if (!clusterJson) return [];
  try {
    return sourceMemberKeys((JSON.parse(clusterJson) as VacancyCluster).sources ?? []);
  } catch {
    // Нечитаемый кластер не доказывает, что запись снята.
    return [];
  }
}
