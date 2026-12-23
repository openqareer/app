/**
 * B878: удаляет индексы-повторы, которые код уже не использует (первый PR B878).
 *
 * `DROP INDEX` читает каждую страницу индекса и всё это время держит запись. С холодного диска
 * это десятки секунд, из кэша — меньше секунды на 0,5 ГБ (замер: 94 МБ за 175 мс). Поэтому
 * индекс сначала прочитывается короткими окнами без транзакции, затем удаляется одной командой.
 * Страницы уходят в свободные, файл не уменьшается. Прерывание безопасно: удаление либо
 * прошло целиком, либо нет, и следующий запуск начинает с прогрева.
 */
import type { DatabaseSync } from 'node:sqlite';
import { SEMANTIC_COVER_INDEX } from '../data/titleParseSchema';

const WARM_ROWS = 20_000;
const FIRST_RUN_MS = 10 * 60_000;
const STEP_MS = 100;
/**
 * Окон за один ход — сколько уместится. Цикл событий обслуживания на проде занят, оборот идёт около
 * 5 с: по одному 300 окон не успевали между выкатками. Чем короче прогрев, тем меньше успевает
 * вытеснить из кэша остальная работа (первый индекс после 10 минут прогрева удалялся 34 с).
 */
const TURN_BUDGET_MS = 1_000;
const RETRY_MS = 10 * 60_000;

interface DuplicateIndex {
  readonly name: string;
  /** Без замены, которая есть и читается, индекс не удаляется. */
  readonly replacedBy: string;
  readonly table: string;
  readonly where: string;
  /** Ведущий столбец с немногими значениями, если индекс начинается не с даты. */
  readonly group?: string;
}

export const DUPLICATE_INDEXES: readonly DuplicateIndex[] = [
  {
    name: 'vacancy_semantic_match',
    replacedBy: SEMANTIC_COVER_INDEX,
    table: 'vacancy_semantic',
    where: '1',
    group: 'function_code',
  },
  {
    name: 'vacancy_pool_match_recent',
    replacedBy: 'vacancy_pool_index_fresh',
    table: 'vacancy_pool_index',
    where: 'expired = 0 AND is_active = 1',
  },
];

export interface DuplicateIndexLog {
  info(details: Record<string, unknown>, message: string): void;
  error(details: Record<string, unknown>, message: string): void;
}

function hasIndex(database: DatabaseSync, name: string): boolean {
  return (
    database.prepare("SELECT 1 FROM sqlite_master WHERE type = 'index' AND name = ?").get(name) !==
    undefined
  );
}

/**
 * Замена на месте и отвечает на то же условие, что и повтор. Ошибка чтения уходит наверх:
 * индекс остаётся, проход повторится через 10 минут.
 */
function isReplaced(database: DatabaseSync, index: DuplicateIndex): boolean {
  if (!hasIndex(database, index.replacedBy)) return false;
  const newest = (name: string) =>
    `(SELECT max(published_ms) FROM ${index.table} INDEXED BY ${name}
       WHERE ${index.group ? `${index.group} = ?1 AND` : ''} ${index.where})`;
  // Одним запросом: между двумя другой процесс успел бы записать новую вакансию.
  const same = database.prepare(
    `SELECT ${newest(index.name)} IS ${newest(index.replacedBy)} AS same`,
  );
  return groupsOf(database, index).every((group) => {
    const row = same.get(...(group === null ? [] : [group])) as { same: number };
    return row.same === 1;
  });
}

const freePages = (database: DatabaseSync): number =>
  (database.prepare('PRAGMA freelist_count').get() as { freelist_count: number }).freelist_count;

/** Значения ведущего столбца: каждое находится одним спуском по индексу. */
function groupsOf(database: DatabaseSync, index: DuplicateIndex): (string | null)[] {
  if (!index.group) return [null];
  const next = database.prepare(
    `SELECT min(${index.group}) AS value FROM ${index.table} INDEXED BY ${index.name} WHERE ${index.group} > ?`,
  );
  const groups: string[] = [];
  for (;;) {
    const { value } = next.get(groups.at(-1) ?? '') as { value: string | null };
    if (value === null) return groups;
    groups.push(value);
  }
}

/** Прочитывает индекс окнами; каждое окно — отдельный короткий запрос. */
function* warm(database: DatabaseSync, index: DuplicateIndex, rows: number): Generator<void> {
  const inGroup = index.group ? `${index.group} = ? AND` : '';
  const windowEnd = (operator: '<=' | '<') =>
    database.prepare(
      `SELECT published_ms AS ms FROM ${index.table} INDEXED BY ${index.name}
        WHERE ${inGroup} ${index.where} AND published_ms ${operator} ?
        ORDER BY published_ms DESC LIMIT 1 OFFSET ${rows}`,
    );
  const from = windowEnd('<=');
  const past = windowEnd('<');
  for (const group of groupsOf(database, index)) {
    const params = group === null ? [] : [group];
    let ms = Number.MAX_SAFE_INTEGER;
    for (;;) {
      const end = from.get(...params, ms) as { ms: number } | undefined;
      yield;
      if (!end) break;
      // Одна дата шире окна: шагнуть за неё, иначе обход стоял бы на месте.
      const next = end.ms < ms ? end : (past.get(...params, ms) as { ms: number } | undefined);
      if (!next) break;
      ms = next.ms;
    }
  }
}

/** Один проход по списку; `yield` — место, где цикл событий получает ход. */
export function* dropDuplicateIndexes(
  database: DatabaseSync,
  log: DuplicateIndexLog,
  rows: number = WARM_ROWS,
): Generator<void> {
  for (const index of DUPLICATE_INDEXES) {
    if (!hasIndex(database, index.name)) continue;
    if (!isReplaced(database, index)) {
      log.error({ index: index.name, replacedBy: index.replacedBy }, 'duplicate-index-kept');
      continue;
    }
    yield* warm(database, index, rows);
    const before = freePages(database);
    const startedAt = performance.now();
    database.exec(`DROP INDEX IF EXISTS ${index.name}`);
    log.info(
      {
        index: index.name,
        ms: Math.round(performance.now() - startedAt),
        freedPages: freePages(database) - before,
      },
      'duplicate-index-dropped',
    );
    yield;
  }
}

/** Один раз после старта обслуживания; при сбое (занятая база) — снова через 10 минут. */
export function scheduleDuplicateIndexDrop(
  database: DatabaseSync,
  log: DuplicateIndexLog,
): () => void {
  let timer: NodeJS.Timeout | undefined;
  let pass: Generator<void> | undefined;
  const plan = (ms: number) => {
    timer = setTimeout(step, ms);
    timer.unref();
  };
  function step(): void {
    try {
      pass ??= dropDuplicateIndexes(database, log);
      const until = performance.now() + TURN_BUDGET_MS;
      do {
        if (pass.next().done) return;
      } while (performance.now() < until);
      plan(STEP_MS);
    } catch (error: unknown) {
      pass = undefined;
      log.error(
        {
          errorName: error instanceof Error ? error.name : 'UnknownError',
          sqliteCode: (error as { errcode?: number }).errcode,
        },
        'duplicate-index-drop-failed',
      );
      plan(RETRY_MS);
    }
  }
  plan(FIRST_RUN_MS);
  return () => clearTimeout(timer);
}
