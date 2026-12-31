/**
 * B978: карточка в разделе каждого своего города. `catalog_entries` хранит один, главный город;
 * здесь — все города карточки из `vacancy_city_places`. Раздел читает свои строки по главному
 * городу и добавляет эти: карточка остаётся одна, в общем числе она считается один раз.
 *
 * Имена колонок не повторяют `catalog_entries`: условия каталога написаны без псевдонима таблицы.
 * `shown` — карточка открыта и это не её главный город; его, роль и дату ведут триггеры.
 */
import type { DatabaseSync, StatementSync } from 'node:sqlite';
import { sameCompany, sameTitle } from '../../domain/applyTarget/sameVacancy';
import { createPassCursor } from '../../maintenance/passCursor';
import { catalogPlaceOf, REMOTE_PLACE } from '../vacancyCatalogFacets';
import type { CatalogEntryRow } from '../vacancyCatalogProjection';

const SHOWN = (row: string, city: string): string =>
  `(${row}.status = 'active' AND ${row}.path <> '' AND ${row}.place_slug IS NOT ${city})`;

const CHANGED = ['entry_key', 'status', 'path', 'place_slug', 'role_slug', 'published_ms'];
const differs = (columns: readonly string[]): string =>
  columns.map((column) => `OLD.${column} IS NOT NEW.${column}`).join(' OR ');

/** Города карточки пересчитает очередь `vacancy_city_dirty`, если они у неё есть. */
const MARK = `INSERT INTO vacancy_city_dirty (cluster_id) SELECT NEW.cluster_id
   WHERE EXISTS (SELECT 1 FROM vacancy_city_places WHERE cluster_id = NEW.cluster_id);`;

export const CITY_ENTRIES_SCHEMA = `
CREATE TABLE IF NOT EXISTS catalog_city_entries (
  city TEXT NOT NULL,
  ms INTEGER NOT NULL,
  entry TEXT NOT NULL,
  role TEXT,
  shown INTEGER NOT NULL,
  PRIMARY KEY (city, ms DESC, entry)
) STRICT, WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS catalog_city_entries_by_entry ON catalog_city_entries(entry);
CREATE TRIGGER IF NOT EXISTS catalog_city_entries_deleted AFTER DELETE ON catalog_entries
BEGIN DELETE FROM catalog_city_entries WHERE entry = OLD.entry_key; END;
CREATE TRIGGER IF NOT EXISTS catalog_city_entries_changed
AFTER UPDATE OF ${CHANGED.join(', ')} ON catalog_entries WHEN ${differs(CHANGED)}
BEGIN UPDATE OR REPLACE catalog_city_entries SET entry = NEW.entry_key, ms = NEW.published_ms,
  role = NEW.role_slug, shown = ${SHOWN('NEW', 'city')} WHERE entry = OLD.entry_key; END;
CREATE TRIGGER IF NOT EXISTS catalog_city_entries_renamed
AFTER UPDATE OF title, company ON catalog_entries WHEN ${differs(['title', 'company'])}
BEGIN ${MARK} END;
CREATE TRIGGER IF NOT EXISTS catalog_city_entries_added AFTER INSERT ON catalog_entries
BEGIN ${MARK} END;
`;

const statements = new WeakMap<DatabaseSync, Map<string, StatementSync>>();

/** Под замком порции тысяча карточек: операторы готовятся один раз на соединение. */
function prepared(database: DatabaseSync, sql: string): StatementSync {
  const known = statements.get(database) ?? new Map<string, StatementSync>();
  statements.set(database, known);
  const statement = known.get(sql) ?? database.prepare(sql);
  known.set(sql, statement);
  return statement;
}

const created = new WeakSet<DatabaseSync>();

/**
 * Таблицу создаёт обслуживание по ключу; создана — дальше ведётся и при `off`, иначе устарела бы.
 * Ведут её триггеры и пересчёт городов: нет триггеров (`stop`, `drop`) — не пишет никто.
 */
export function hasCityEntries(database: DatabaseSync): boolean {
  if (created.has(database)) return true;
  const found = database
    .prepare(
      "SELECT 1 FROM sqlite_master WHERE type = 'trigger' AND name = 'catalog_city_entries_added'",
    )
    .get();
  if (found) created.add(database);
  return Boolean(found);
}

const TRIGGERS = ['deleted', 'changed', 'renamed', 'added'];

/**
 * Полная остановка: триггеры сняты, строки лежат. Пока таблицу не ведут, они устаревают, поэтому
 * следующее заполнение начнёт с чистой таблицы, а до его конца раздел читает только главный город.
 * Перед откатом на выпуск без этой таблицы — `drop`: тот выпуск вести её не умеет.
 */
export function stopCityEntries(database: DatabaseSync): boolean {
  if (!hasCityEntries(database)) return false;
  const cursor = fillCursor(database);
  database.exec('BEGIN IMMEDIATE');
  try {
    for (const name of TRIGGERS)
      database.exec(`DROP TRIGGER IF EXISTS catalog_city_entries_${name}`);
    cursor.save({ after: '', cards: 0, rows: 0, done: false, clear: true });
    database.exec('COMMIT');
  } catch (error: unknown) {
    database.exec('ROLLBACK');
    throw error;
  }
  created.delete(database);
  filled.delete(database);
  return true;
}

export function cityEntriesTableExists(database: DatabaseSync): boolean {
  return Boolean(
    database
      .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'catalog_city_entries'")
      .get(),
  );
}

interface Opening {
  readonly title: string;
  readonly company: string;
  readonly places: string;
}

interface OpeningPlace {
  readonly title: string;
  readonly company: string;
  /** Место, как его назвала запись, по разделу каталога. */
  readonly byCity: ReadonlyMap<string, string>;
}

/** Вакансии склейки с разделами их городов: чтение и разбор, без записи. */
function openingPlaces(database: DatabaseSync, clusterId: string): OpeningPlace[] {
  const openings = prepared(
    database,
    'SELECT title, company, places FROM vacancy_city_places WHERE cluster_id = ?',
  ).all(clusterId) as unknown as Opening[];
  return openings.map(({ title, company, places }) => {
    const byCity = new Map<string, string>();
    for (const [, location] of JSON.parse(places) as [string, string][]) {
      const slug = sectionOf(location);
      if (slug && !byCity.has(slug)) byCity.set(slug, location);
    }
    return { title, company, byCity };
  });
}

function sectionOf(location: string): string | undefined {
  const slug = catalogPlaceOf({ location, isRemote: false } as CatalogEntryRow)?.slug;
  return slug === REMOTE_PLACE ? undefined : slug;
}

/** Города вакансии карточки; чужая должность или работодатель в склейке — не её города. */
function citiesOf(
  card: { readonly title: string; readonly company: string },
  openings: readonly OpeningPlace[],
): Map<string, string> {
  const own = openings.filter(
    (opening) => sameTitle(card.title, opening.title) && sameCompany(card.company, opening.company),
  );
  return new Map(own.flatMap((opening) => [...opening.byCity]));
}

/** Что изменить в строках городов одной карточки. */
export interface CityChange {
  readonly clusterId: string;
  readonly entry: string;
  readonly gone: readonly string[];
  readonly fresh: readonly string[];
}

/** Разница между городами карточки и её строками: только чтение, заполнение зовёт его до замка. */
export function cityChangeOf(database: DatabaseSync, clusterId: string): CityChange | undefined {
  const card = prepared(
    database,
    'SELECT entry_key AS entry, title, company FROM catalog_entries WHERE cluster_id = ?',
  ).get(clusterId) as { entry: string; title: string; company: string } | undefined;
  if (!card) return undefined;
  const wanted = citiesOf(card, openingPlaces(database, clusterId));
  const stored = prepared(database, 'SELECT city FROM catalog_city_entries WHERE entry = ?').all(
    card.entry,
  ) as unknown as { city: string }[];
  const known = new Set(stored.map((row) => row.city));
  return {
    clusterId,
    entry: card.entry,
    gone: [...known].filter((city) => !wanted.has(city)),
    fresh: [...wanted.keys()].filter((city) => !known.has(city)),
  };
}

/**
 * Записывает разницу внутри транзакции. Дата, роль и видимость берутся из карточки здесь же: сайт
 * мог изменить её после чтения, а страница с ней уже в памяти.
 */
export function applyCityChange(
  database: DatabaseSync,
  { clusterId, entry, gone, fresh }: CityChange,
): number {
  if (gone.length > 0) {
    prepared(
      database,
      `DELETE FROM catalog_city_entries
        WHERE entry = ? AND city IN (SELECT value FROM json_each(?))`,
    ).run(entry, JSON.stringify(gone));
  }
  if (fresh.length > 0) {
    prepared(
      database,
      `INSERT INTO catalog_city_entries (city, ms, entry, role, shown)
       SELECT j.value, e.published_ms, e.entry_key, e.role_slug, ${SHOWN('e', 'j.value')}
         FROM json_each(?) j CROSS JOIN catalog_entries e WHERE e.cluster_id = ?`,
    ).run(JSON.stringify(fresh), clusterId);
  }
  return gone.length + fresh.length;
}

/** Строки городов одной карточки; зовётся внутри транзакции, пишет только разницу. */
export function writeCityEntries(database: DatabaseSync, clusterId: string): number {
  const change = cityChangeOf(database, clusterId);
  return change ? applyCityChange(database, change) : 0;
}

/** Карточка в разделе не главного своего города называет этот город, а не главный. */
export function inOwnCity(
  database: DatabaseSync,
  card: CatalogEntryRow,
  city: string,
): CatalogEntryRow {
  if (card.placeSlug === city) return card;
  const location = citiesOf(card, openingPlaces(database, card.clusterId)).get(city);
  const place = location && catalogPlaceOf({ location, isRemote: false } as CatalogEntryRow);
  if (!place) return card;
  return { ...card, location, placeSlug: place.slug, placeLabel: place.label };
}

/** Где остановилось заполнение; `done` — раздел можно читать. */
export interface FillPosition {
  readonly after: string;
  readonly cards: number;
  readonly rows: number;
  readonly done: boolean;
  /** Таблицу не вели: прежние строки сначала убираются порциями. */
  readonly clear?: boolean;
}

const isPosition = (value: unknown): value is FillPosition => {
  const at = value as FillPosition | null;
  return (
    typeof at?.after === 'string' &&
    typeof at.cards === 'number' &&
    typeof at.rows === 'number' &&
    typeof at.done === 'boolean'
  );
};

export const fillCursor = (database: DatabaseSync) =>
  createPassCursor<FillPosition>(database, {
    name: 'city-entries-fill',
    version: '1',
    accepts: isPosition,
  });

const filled = new WeakSet<DatabaseSync>();

/** Раздел читает дополнительные города: ключ `on`, таблица есть и заполнена до конца. */
export function citySectionsOn(database: DatabaseSync): boolean {
  if (process.env.OPENQAREER_CITY_SECTIONS !== 'on') return false;
  if (filled.has(database)) return true;
  if (!hasCityEntries(database)) return false;
  // Веб-сервер только читает: курсор здесь не создаётся.
  const row = database
    .prepare("SELECT value FROM maintenance_cursors WHERE name = 'city-entries-fill'")
    .get() as { value: string } | undefined;
  const done = row !== undefined && (JSON.parse(row.value) as FillPosition).done;
  if (done) filled.add(database);
  return done;
}
