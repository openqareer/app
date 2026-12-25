/**
 * B910: одна вакансия Oracle под несколькими досками узла. На неизвестный раздел Oracle отдаёт
 * общий список узла, поэтому `CX_1`, `cx_1` и `jobsearch` приносят одни и те же номера (24.12:
 * 780 760 лишних строк из 1,17 млн). Номер заявки един для узла: 194 пары из 194 совпали вживую.
 */
import type { DatabaseSync } from 'node:sqlite';

/** Узел только на домене Oracle: у своего домена работодателя слаг `src-fh-` не проверить. */
const ORACLE_BOARD =
  /^(?:ats-oracle-([^/]+\.oraclecloud\.com)\/|src-fh-oracle-([a-z0-9-]+?-oraclecloud-com)-)/;

/** Узел доски в одном написании для `ats-oracle-…` и `src-fh-oracle-…`. */
export function oracleNodeOf(sourceId: string): string | undefined {
  const match = ORACLE_BOARD.exec(sourceId);
  return match ? (match[1]?.toLowerCase().replaceAll('.', '-') ?? match[2]) : undefined;
}

export const otherBoardsOf = (database: DatabaseSync, sourceId: string, node: string): string[] =>
  (
    database
      .prepare(
        `SELECT source_id AS id FROM vacancy_source_state
          WHERE (source_id >= 'ats-oracle-' AND source_id < 'ats-oracle.')
             OR (source_id >= 'src-fh-oracle-' AND source_id < 'src-fh-oracle.')`,
      )
      .all() as { id: string }[]
  )
    .map((row) => row.id)
    .filter((id) => id !== sourceId && oracleNodeOf(id) === node);

/**
 * Какие из новых записей доски уже открыты под другой доской того же узла. Строка индекса без самой
 * записи не считается (25.12: 493 такие в 6 узлах): за ней нет вакансии, и новую ждали бы вечно.
 */
export function openOnOtherOracleBoard(
  database: DatabaseSync,
  sourceId: string,
  newIds: readonly string[],
): ReadonlySet<string> {
  const node = oracleNodeOf(sourceId);
  if (node === undefined || newIds.length === 0) return new Set();
  const boards = otherBoardsOf(database, sourceId, node);
  if (boards.length === 0) return new Set();
  const numberAt = sourceId.length + 1;
  const held = database
    .prepare(
      `SELECT n.value AS number FROM json_each(?) n
        WHERE EXISTS (
          SELECT 1 FROM json_each(?) b
            CROSS JOIN vacancy_pool_index i ON i.id = b.value || ':' || n.value
           WHERE i.expired = 0 AND i.is_active = 1
             AND EXISTS (SELECT 1 FROM vacancy_pool p WHERE p.id = i.id))`,
    )
    .all(JSON.stringify(newIds.map((id) => id.slice(numberAt))), JSON.stringify(boards)) as {
    number: string;
  }[];
  if (held.length > 0) {
    console.info(
      JSON.stringify({
        level: 'info',
        event: 'oracle_twins_skipped',
        sourceId,
        skipped: held.length,
        taken: newIds.length - held.length,
      }),
    );
  }
  return new Set(held.map((row) => `${sourceId}:${row.number}`));
}
