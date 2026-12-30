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

/** Не чаще: лишняя запись на каждом обходе не нужна. */
export const HOLDER_REMARK_MS = 24 * 60 * 60_000;

export interface HeldElsewhere {
  /** Новые записи доски, которые не пишутся. */
  readonly skipped: ReadonlySet<string>;
  /** Записи других досок, под которыми эти вакансии открыты и давно не отмечались виденными. */
  readonly unmarkedHolders: readonly string[];
}

/**
 * Какие из новых записей доски уже открыты под другой доской того же узла. Строка индекса без самой
 * записи не считается (25.12: 493 такие в 6 узлах): за ней нет вакансии, и новую ждали бы вечно.
 */
export function openOnOtherOracleBoard(
  database: DatabaseSync,
  sourceId: string,
  newIds: readonly string[],
  now: number,
): HeldElsewhere {
  const none: HeldElsewhere = { skipped: new Set(), unmarkedHolders: [] };
  const node = oracleNodeOf(sourceId);
  if (node === undefined || newIds.length === 0) return none;
  const boards = otherBoardsOf(database, sourceId, node);
  if (boards.length === 0) return none;
  const numberAt = sourceId.length + 1;
  // Держателей у накопленных повторов несколько: `max` отдаёт строку, которую видели последней.
  const held = database
    .prepare(
      `SELECT n.value AS number, i.id AS holder, max(coalesce(i.observed_ms, 0)) AS seenMs
         FROM json_each(?) n
         CROSS JOIN json_each(?) b
         CROSS JOIN vacancy_pool_index i ON i.id = b.value || ':' || n.value
        WHERE i.expired = 0 AND i.is_active = 1
          AND EXISTS (SELECT 1 FROM vacancy_pool p WHERE p.id = i.id)
        GROUP BY n.value`,
    )
    .all(JSON.stringify(newIds.map((id) => id.slice(numberAt))), JSON.stringify(boards)) as {
    number: string;
    holder: string;
    seenMs: number;
  }[];
  const unmarkedHolders = held
    .filter((row) => row.seenMs < now - HOLDER_REMARK_MS)
    .map((row) => row.holder);
  if (held.length > 0) {
    console.info(
      JSON.stringify({
        level: 'info',
        event: 'oracle_twins_skipped',
        sourceId,
        skipped: held.length,
        taken: newIds.length - held.length,
        holdersToMark: unmarkedHolders.length,
      }),
    );
  }
  return { skipped: new Set(held.map((row) => `${sourceId}:${row.number}`)), unmarkedHolders };
}
