/**
 * B878: карточки снятых вакансий — что в них остаётся и когда вакансия,
 * которую площадка отдаёт снова, принимается обратно.
 */
import type { DatabaseSync } from 'node:sqlite';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { UNKNOWN_PUBLISHED_AT } from './jsonVacancyRecord';
import { referencedByPeople } from './expiredPurgeReferences';
import { openOnOtherOracleBoard } from './oracleTwins';

const DAY_MS = 24 * 60 * 60_000;
/** Дата ближе этого к времени чтения — подставленная. */
const SYNTHETIC_DATE_MS = 60_000;
/** Отметку «всё ещё отдают» переписываем не чаще: лишняя запись на каждом обходе не нужна. */
const LISTED_REFRESH_MS = 30 * DAY_MS;
/** Карточка снятой вакансии живёт столько после закрытия и после последнего показа площадкой. */
export const CARD_KEEP_DAYS = 180;
const CARD_WINDOW_ROWS = 1_000;

const CARD_FIELDS = [
  'id',
  'fingerprint',
  'title',
  'company',
  'location',
  'url',
  'publishedAt',
  'status',
] as const;
const PROVENANCE_FIELDS = ['sourceType', 'sourceId', 'externalId', 'sourceUrl', 'observedAt'];

export function cardRecord(payload: string): string {
  const record = JSON.parse(payload) as Record<string, unknown>;
  const provenance = (record.provenance ?? {}) as Record<string, unknown>;
  const pick = (source: Record<string, unknown>, keys: readonly string[]) =>
    Object.fromEntries(keys.filter((key) => key in source).map((key) => [key, source[key]]));
  return JSON.stringify({
    ...pick(record, CARD_FIELDS),
    // Сравнение склейки ждёт список, а не его отсутствие.
    requiredSkills: [],
    provenance: pick(provenance, PROVENANCE_FIELDS),
  });
}

/** Площадка даты не дала: читатель подставил время чтения или нулевую дату. */
export function publishedDateUnknown(vacancy: UnifiedVacancy): boolean {
  if (vacancy.publishedAt === UNKNOWN_PUBLISHED_AT) return true;
  const published = Date.parse(vacancy.publishedAt);
  const observed = Date.parse(vacancy.provenance?.observedAt ?? '');
  return Math.abs(published - observed) <= SYNTHETIC_DATE_MS;
}

/** Работодатель открыл заново: у площадки своя дата позже закрытия. */
export function reopenedAfter(vacancy: UnifiedVacancy, expiredAt: string): boolean {
  return Date.parse(vacancy.publishedAt) > Date.parse(expiredAt) && !publishedDateUnknown(vacancy);
}

/** Таблицу скрытых заводит кураторство: в базе, где его не было, её нет. */
export function hasHiddenTable(database: DatabaseSync): boolean {
  const found = database
    .prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'vacancy_hidden'`)
    .get();
  return found !== undefined;
}

/** Окно карточек: старше срока и без ссылок людей уходят. Возвращает место; -1 — карточки пройдены. */
export function dropOldCards(database: DatabaseSync, after: number, now: number): number {
  const cutoffMs = now - CARD_KEEP_DAYS * DAY_MS;
  // Карточка скрытой не стареет: по ней приём отказывает, пока компанию не показали снова.
  const shown = hasHiddenTable(database)
    ? 'AND NOT EXISTS (SELECT 1 FROM vacancy_hidden h WHERE h.vacancy_id = g.id)'
    : '';
  const rows = database
    .prepare(
      `SELECT g.rowid AS row, g.id AS id,
              g.expired_at < ? AND coalesce(g.listed_ms, 0) < ? ${shown} AS old
         FROM vacancy_pool_gone g WHERE g.rowid > ? ORDER BY g.rowid LIMIT ?`,
    )
    .all(new Date(cutoffMs).toISOString(), cutoffMs, after, CARD_WINDOW_ROWS) as unknown as {
    row: number;
    id: string;
    old: number;
  }[];
  const old = rows.filter((row) => row.old === 1).map((row) => row.id);
  const referenced = referencedByPeople(database, old);
  database
    .prepare('DELETE FROM vacancy_pool_gone WHERE id IN (SELECT value FROM json_each(?))')
    .run(JSON.stringify(old.filter((id) => !referenced.has(id))));
  return rows.length < CARD_WINDOW_ROWS ? -1 : rows.at(-1)!.row;
}

export interface IntakeRefusal {
  /** Вычищенные и не открытые заново или скрытые: площадка их показывает, но их нет и не будет. */
  readonly closed: ReadonlySet<string>;
  /** Новые на полном диске: их не пишут, но в улове они считаются. */
  readonly noRoom: ReadonlySet<string>;
  /** B910: новые, что уже открыты под другой доской того же узла Oracle; в улове они считаются. */
  readonly elsewhere: ReadonlySet<string>;
  /** B973: записи других досок, под которыми открыты `elsewhere`: их пора отметить виденными. */
  readonly holders: readonly string[];
}

/** Что из улова не писать и почему. */
export function refusedIntake(
  database: DatabaseSync,
  vacancies: readonly UnifiedVacancy[],
  diskCritical: boolean,
  now: number,
): IntakeRefusal {
  const byId = new Map(vacancies.map((vacancy) => [vacancy.id, vacancy]));
  // B891: скрытую куратором не возвращает ни новая дата площадки, ни лента.
  const hidden = hasHiddenTable(database)
    ? 'EXISTS (SELECT 1 FROM vacancy_hidden h WHERE h.vacancy_id = j.value)'
    : '0';
  const unknown = database
    .prepare(
      `SELECT j.value AS id, g.expired_at AS expiredAt, r.id IS NOT NULL AS relisted,
              ${hidden} AS hidden
         FROM json_each(?) j
         LEFT JOIN vacancy_pool_gone g ON g.id = j.value
         LEFT JOIN vacancy_pool_relisted r ON r.id = j.value
        WHERE NOT EXISTS (SELECT 1 FROM vacancy_pool p WHERE p.id = j.value)`,
    )
    .all(JSON.stringify([...byId.keys()])) as {
    id: string;
    expiredAt: string | null;
    relisted: number;
    hidden: number;
  }[];
  // B891: показанную официальной лентой (`markRelisted`) берём без даты открытия.
  const stillClosed = unknown.filter(
    (row) =>
      row.expiredAt !== null &&
      (row.hidden === 1 || (!row.relisted && !reopenedAfter(byId.get(row.id)!, row.expiredAt))),
  );
  if (stillClosed.length > 0) {
    database
      .prepare(
        `UPDATE vacancy_pool_gone SET listed_ms = ?1
          WHERE id IN (SELECT value FROM json_each(?2)) AND coalesce(listed_ms, 0) < ?3`,
      )
      .run(now, JSON.stringify(stillClosed.map((row) => row.id)), now - LISTED_REFRESH_MS);
  }
  const closed = new Set(stillClosed.map((row) => row.id));
  const fresh = unknown.filter((row) => !closed.has(row.id)).map((row) => row.id);
  const sourceId = vacancies[0]?.provenance.sourceId ?? '';
  const held = openOnOtherOracleBoard(database, sourceId, fresh, now);
  return {
    closed,
    noRoom: new Set(diskCritical ? fresh : []),
    elsewhere: held.skipped,
    holders: held.unmarkedHolders,
  };
}
