/**
 * B996: что из партии идёт в сведение, пока есть закрытые карточки. Запись, которая есть только в
 * закрытой, получает свою карточку, если площадка подтвердила её за неделю и предел часа не
 * выбран; остальные остаются в закрытой до следующего чтения.
 */
import type { DatabaseSync } from 'node:sqlite';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { closedCardIds, notClosed } from './closedCards';
import { UNKNOWN_PUBLISHED_AT } from './jsonVacancyRecord';
import { memberKeysOf } from './vacancyDeduplicator';

const HOUR_MS = 60 * 60_000;
export const CONFIRMED_WITHIN_MS = 7 * 24 * HOUR_MS;

function roomThisHour(database: DatabaseSync, nowMs: number): number {
  const { room } = database
    .prepare(
      `SELECT (SELECT min(hourly_limit) FROM closed_cards)
            - (SELECT count(*) FROM closed_card_new WHERE created_at > ?) AS room`,
    )
    .get(nowMs - HOUR_MS) as { room: number };
  return room;
}

/** Есть ли запись в закрытой карточке и нет ли у неё своей. */
function heldOnlyByClosed(database: DatabaseSync): (vacancy: UnifiedVacancy) => boolean {
  const cards = database.prepare(
    `SELECT ${notClosed('k.cluster_id')} AS open FROM vacancy_cluster_keys k
      WHERE k.kind = 'member' AND k.key IN (SELECT value FROM json_each(?))`,
  );
  return (vacancy) => {
    const rows = cards.all(JSON.stringify(memberKeysOf(vacancy))) as { open: number }[];
    return rows.length > 0 && rows.every((row) => row.open === 0);
  };
}

/**
 * Без даты площадки сведение берёт время чтения, и вакансия, которой месяцы, встала бы сегодняшней.
 * Дата такой записи: первое её чтение.
 */
function datedByFirstReading(database: DatabaseSync): (vacancy: UnifiedVacancy) => UnifiedVacancy {
  const firstSeen = database.prepare(
    'SELECT first_seen_ms AS ms FROM vacancy_pool_index WHERE id = ?',
  );
  return (vacancy) => {
    const published = Date.parse(vacancy.publishedAt);
    const known =
      vacancy.publishedAt !== UNKNOWN_PUBLISHED_AT &&
      published <= Date.parse(vacancy.provenance.observedAt);
    if (known) return vacancy;
    const row = firstSeen.get(vacancy.id) as { ms: number | null } | undefined;
    return row?.ms ? { ...vacancy, publishedAt: new Date(row.ms).toISOString() } : vacancy;
  };
}

export function closedCardIntake(
  database: DatabaseSync,
  batch: readonly UnifiedVacancy[],
  nowMs: number,
): readonly UnifiedVacancy[] {
  const closed = closedCardIds(database);
  if (closed.size === 0) return batch;
  const held = heldOnlyByClosed(database);
  const dated = datedByFirstReading(database);
  let room = roomThisHour(database, nowMs);
  return batch.flatMap((vacancy) => {
    // Запись, по которой заведена закрытая карточка, остаётся в ней: новая заняла бы тот же id.
    if (closed.has(`cluster-${vacancy.id}`)) return [];
    if (!held(vacancy)) return [vacancy];
    const confirmed = nowMs - Date.parse(vacancy.provenance.observedAt) < CONFIRMED_WITHIN_MS;
    if (!confirmed || room <= 0) return [];
    room -= 1;
    return [dated(vacancy)];
  });
}
