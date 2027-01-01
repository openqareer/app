import { isCaseTwin } from './caseTwinBoards';
import {
  confirmsLiveness,
  holdsByOwnWalk,
  isConfirmingPlatform,
  NOT_SEEN_PRUNE_DAYS,
} from './poolLiveness';
import { confirmsAbsence } from './absentCards';
import { closesByPageOnly } from './pageConfirmedRemoval';
import { isCareerPlugSource } from './redirectEvidence';
import { OldListTwins } from './oldListTwins';
import { sourceQueueOn } from './sourceQueueFlag';
import { createPruneTally, type PruneReason, type PruneReasons } from './pruneTally';
import type { DatabaseSync, SQLInputValue } from 'node:sqlite';
import { createPassCursor } from '../maintenance/passCursor';

/** Одна порция за проход: остальное снимет следующий запуск, как и до разбивки. */
const PRUNE_PORTION_ROWS = 1000;

export interface PruneLimits {
  /** Строк на транзакцию. */
  readonly chunkRows: number;
  /** Работы на транзакцию: дольше неё другой процесс ждёт запись. */
  readonly budgetMs: number;
  /** Кластеров ключей на одно чтение при поиске сирот (B759); по умолчанию KEY_WINDOW_ROWS. */
  readonly keyWindowRows?: number;
  /** Строк по rowid на одно чтение при поиске сирот (B901); по умолчанию ORPHAN_WINDOW_ROWS. */
  readonly orphanWindowRows?: number;
}

/**
 * B759: ключи без кластера искались одним LEFT JOIN по всем ключам (47 с на
 * проде). Теперь окна по индексу vacancy_cluster_keys_by_cluster с курсором.
 */
const KEY_WINDOW_ROWS = 5_000;

export interface PruneReport {
  readonly scope: 'pool' | 'clusters';
  readonly removed: number;
  readonly transactions: number;
  readonly maxTransactionMs: number;
  /** Поиск строк: идёт без блокировки записи и в удержание не входит. */
  readonly readMs: number;
  readonly totalMs: number;
  /** Снятые строки по причинам; `removed` — их сумма, не только вакансии. */
  readonly reasons: PruneReasons;
  /** Снятые вакансии по площадкам: двадцать крупнейших и `other`. */
  readonly platforms: Readonly<Record<string, number>>;
  /** Чистка неизвестных источников пропущена: реестр неполон. */
  readonly unknownSkipped?: { readonly known: number; readonly stateSources: number };
}

type RowKey = string | number;
type FoundRow = { key: RowKey; source?: string };

/** Шаги чистки: каждый `yield` — граница, на которой можно отпустить цикл событий. */
type PruneSteps<T = void> = Generator<void, T, void>;

/**
 * Список источников идёт одним параметром-JSON: с 12.11 их больше предела
 * SQLite в 32 766 переменных, и `IN (?, ?, …)` ронял старт обслуживания.
 */
const SOURCE_SET = '(SELECT value FROM json_each(?))';

interface PrunePass {
  find(sql: string, ...params: SQLInputValue[]): RowKey[];
  /** Уступает после каждой транзакции: между ними цикл событий свободен (B649-2). */
  remove(
    reason: PruneReason,
    sql: string,
    keys: readonly RowKey[],
    ...params: SQLInputValue[]
  ): PruneSteps<number>;
  report(): PruneReport;
  skipUnknown(known: number, stateSources: number): void;
}

/** Удаляет, пока есть строки и не вышло время; возвращает, сколько держал запись. */
function removeInOneTransaction(
  database: DatabaseSync,
  budgetMs: number,
  removeNext: () => boolean,
): number {
  database.exec('BEGIN IMMEDIATE');
  const lockedAt = performance.now();
  try {
    while (removeNext() && performance.now() - lockedAt < budgetMs);
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
  return performance.now() - lockedAt;
}

/**
 * Ключи порциями по транзакциям. `visit(key)` идёт внутри транзакции, `visit(undefined, ms)` —
 * после неё, перед уступкой циклу событий.
 */
function* inTransactions(
  database: DatabaseSync,
  limits: PruneLimits,
  keys: readonly RowKey[],
  visit: (key: RowKey | undefined, heldMs: number) => void,
): PruneSteps {
  let next = 0;
  while (next < keys.length) {
    const end = Math.min(next + limits.chunkRows, keys.length);
    const heldMs = removeInOneTransaction(database, limits.budgetMs, () => {
      visit(keys[next]!, 0);
      next += 1;
      return next < end;
    });
    visit(undefined, heldMs);
    yield;
  }
}

/**
 * PRB-041 (прод 04.11): поиск строк шёл внутри транзакции, и обслуживатель на
 * старте держал запись 6,9 с, а HTTP всё это время ждал. Теперь поиск идёт до
 * транзакции, а удаление короткими транзакциями. Между поиском и удалением
 * другой писатель мог изменить строку, поэтому условие проверяется ещё раз там,
 * где ошибка стоила бы живых данных.
 */
function startPass(
  database: DatabaseSync,
  limits: PruneLimits,
  scope: PruneReport['scope'],
): PrunePass {
  const startedAt = performance.now();
  let removed = 0;
  let transactions = 0;
  let maxTransactionMs = 0;
  let readMs = 0;
  let unknownSkipped: PruneReport['unknownSkipped'];
  const tally = createPruneTally();
  return {
    skipUnknown: (known, stateSources) => void (unknownSkipped = { known, stateSources }),
    find(sql, ...params) {
      const readAt = performance.now();
      const rows = database.prepare(sql).all(...params) as FoundRow[];
      readMs += performance.now() - readAt;
      return tally.remember(rows);
    },
    *remove(reason, sql, keys, ...params) {
      const statement = database.prepare(sql);
      let changed = 0;
      yield* inTransactions(database, limits, keys, (key, done) => {
        if (key === undefined) {
          transactions += 1;
          maxTransactionMs = Math.max(maxTransactionMs, done);
          return;
        }
        const changes = Number(statement.run(key, ...params).changes);
        tally.add(reason, changes, key);
        changed += changes;
      });
      removed += changed;
      return changed;
    },
    report: () => ({
      scope,
      removed,
      transactions,
      maxTransactionMs,
      readMs,
      totalMs: performance.now() - startedAt,
      ...tally.summary(),
      ...(unknownSkipped ? { unknownSkipped } : {}),
    }),
  };
}

/**
 * B643-6: «не видели» значит «снято», только если доску после этого прочли
 * целиком. Частичное чтение, пауза квоты или предохранитель полного чтения не
 * дают — такая запись остаётся, сколько бы ей ни было лет (B941).
 */
const FULL_READ_AFTER_SEEN = `EXISTS (SELECT 1 FROM company_placement p
  WHERE p.source_id = i.source_id AND p.last_full_read_at > i.observed_ms)`;

/** Источников в одном поиске невиденных: весь список (248 тыс.) держал цикл 7 с одним запросом. */
const NOT_SEEN_SOURCE_WINDOW = 1_000;

function* findNotSeen(
  pass: PrunePass,
  confirming: readonly string[],
  cutoffMs: number,
): PruneSteps<RowKey[]> {
  let stale: RowKey[] = [];
  for (let start = 0; start < confirming.length; start += NOT_SEEN_SOURCE_WINDOW) {
    const rows = pass.find(
      `SELECT i.id AS key, i.source_id AS source
         FROM vacancy_pool_index i INDEXED BY vacancy_pool_index_source
        WHERE i.expired = 0 AND i.source_id IN ${SOURCE_SET} AND i.observed_ms < ?
          AND ${FULL_READ_AFTER_SEEN}
        LIMIT ?`,
      JSON.stringify(confirming.slice(start, start + NOT_SEEN_SOURCE_WINDOW)),
      cutoffMs,
      PRUNE_PORTION_ROWS - stale.length,
    );
    stale = [...stale, ...rows];
    yield;
    if (stale.length >= PRUNE_PORTION_ROWS) break;
  }
  return stale;
}

/**
 * B911, временный стоп (31.12): уборка снимала эти площадки без ответа страницы, а открыты ли
 * снимаемые, ещё не проверено. Убрать после проверки.
 */
const HELD_FROM_NOT_SEEN = /^(ats|src-fh)-(breezy|ashby|smartrecruiters)(-|$)/;

/**
 * B642: запись доски работодателя живёт, пока её видно; невиденная
 * `NOT_SEEN_PRUNE_DAYS` дней (источник перестал читаться) снимается.
 */
function* pruneNotSeenVacancies(pass: PrunePass, knownSourceIds: readonly string[]): PruneSteps {
  // B878: двойника не читают, поэтому «не видели» про его строки ничего не значит.
  // B911: при общей очереди старый список под доской не перечитывается: «не видели» про него
  // ничего не значит. Его страницы спрашивает обход ссылок пропавших (`unseenLinkCheck.ts`).
  const twins = sourceQueueOn() ? new OldListTwins(knownSourceIds) : undefined;
  const confirming = knownSourceIds.filter(
    (id) =>
      confirmsLiveness(id) &&
      !isCaseTwin(id) &&
      !isConfirmingPlatform(id) &&
      !holdsByOwnWalk(id) &&
      // B911: эти записи снимает только ответ их страницы или карточки.
      !closesByPageOnly(id) &&
      !confirmsAbsence(id) &&
      !isCareerPlugSource(id) &&
      !twins?.hasBoard(id),
  );
  if (confirming.length === 0) return;
  const cutoffMs = Date.now() - NOT_SEEN_PRUNE_DAYS * 24 * 60 * 60 * 1000;
  const asked = confirming.filter((id) => !HELD_FROM_NOT_SEEN.test(id));
  const stale = yield* findNotSeen(pass, asked, cutoffMs);
  yield* pass.remove(
    'not_seen',
    `DELETE FROM vacancy_pool WHERE id = ?
       AND EXISTS (
         SELECT 1 FROM vacancy_pool_index i
          WHERE i.id = vacancy_pool.id AND i.expired = 0 AND i.observed_ms < ?
            AND ${FULL_READ_AFTER_SEEN}
       )`,
    stale,
    cutoffMs,
  );
}

/**
 * B901: сироты искались одним LEFT JOIN по всей таблице — 17–21 с одним запросом (прод 22.12).
 * Теперь окна по rowid; где остановились, помнится в базе.
 */
const ORPHAN_WINDOW_ROWS = 20_000;
/** Позиция пишется раз в столько окон: запись ждёт чужую блокировку и держит цикл. */
const ORPHAN_SAVE_EVERY = 10;

interface OrphanTable {
  readonly table: string;
  /** Параметры: rowid от, rowid до, предел строк. */
  readonly find: string;
  readonly remove: string;
}

const orphanFind = (table: string, parent: string, on: string): string =>
  `SELECT c.rowid AS key FROM ${table} c LEFT JOIN ${parent} ON ${on}
    WHERE c.rowid > ? AND c.rowid <= ? AND p.id IS NULL LIMIT ?`;

const orphanRemove = (table: string, parent: string, link: string): string =>
  `DELETE FROM ${table} WHERE rowid = ?
     AND NOT EXISTS (SELECT 1 FROM ${parent} p WHERE p.id = ${table}.${link})`;

/** Индекс первым: остальные таблицы следуют уже за ним. */
const ORPHAN_TABLES: readonly OrphanTable[] = [
  // Индекс следует за таблицей: строка без записи — это не запись.
  {
    table: 'vacancy_pool_index',
    find: orphanFind('vacancy_pool_index', 'vacancy_pool p', 'p.id = c.id'),
    remove: orphanRemove('vacancy_pool_index', 'vacancy_pool', 'id'),
  },
  {
    table: 'vacancy_cluster_input',
    find: orphanFind('vacancy_cluster_input', 'vacancy_pool_index p', 'p.id = c.id'),
    remove: orphanRemove('vacancy_cluster_input', 'vacancy_pool_index', 'id'),
  },
  {
    table: 'vacancy_match_row',
    find: orphanFind('vacancy_match_row', 'vacancy_pool_index p', 'p.id = c.id'),
    remove: orphanRemove('vacancy_match_row', 'vacancy_pool_index', 'id'),
  },
  // B643: связь записи агрегатора с компанией живёт, пока жива запись.
  {
    table: 'vacancy_company',
    find: orphanFind('vacancy_company', 'vacancy_pool_index p', 'p.id = c.vacancy_id'),
    remove: orphanRemove('vacancy_company', 'vacancy_pool_index', 'vacancy_id'),
  },
];

const isRowid = (value: unknown): value is number => typeof value === 'number';

function* pruneOrphanTable(
  database: DatabaseSync,
  pass: PrunePass,
  orphans: OrphanTable,
  window: number,
): PruneSteps {
  const cursor = createPassCursor(database, {
    name: `prune-orphans:${orphans.table}`,
    version: '1',
    accepts: isRowid,
  });
  const { last } = database
    .prepare(`SELECT coalesce(max(rowid), 0) AS last FROM ${orphans.table}`)
    .get() as { last: number };
  const saved = cursor.load() ?? 0;
  let left = PRUNE_PORTION_ROWS;
  for (let from = saved < last ? saved : 0, done = 1; from < last; from += window, done += 1) {
    const rows = pass.find(orphans.find, from, from + window, left);
    yield;
    if (rows.length > 0) yield* pass.remove('orphan_rows', orphans.remove, rows);
    left -= rows.length;
    // Порция набрана: в этом окне могли остаться ещё, следующий проход начнёт с него.
    if (left <= 0) return cursor.save(from);
    if (done % ORPHAN_SAVE_EVERY === 0) cursor.save(from + window);
  }
  cursor.save(0);
}

function* pruneOrphanIndexes(
  database: DatabaseSync,
  pass: PrunePass,
  window = ORPHAN_WINDOW_ROWS,
): PruneSteps {
  for (const orphans of ORPHAN_TABLES) {
    yield* pruneOrphanTable(database, pass, orphans, Math.max(1, window));
  }
}

/** Доля источников, которой реестру позволено не хватать до полного. */
const UNKNOWN_PRUNE_TOLERANCE = 0.02;

/**
 * Удалять «чужие» источники можно, только если реестр полон: источники
 * справочника регистрируются после старта, и неполный список стёр бы живые
 * доски необратимо. Мерило полноты — источники, которые пул уже знает.
 */
function registryLooksComplete(
  database: DatabaseSync,
  knownSourceIds: readonly string[],
): number | null {
  const row = database
    .prepare('SELECT count(DISTINCT source_id) AS n FROM vacancy_source_state')
    .get() as { n: number };
  // B911: состояния, которые уборка держит и вне реестра, полноту реестра не занижают.
  const retained = database
    .prepare(
      `SELECT source_id AS id FROM vacancy_source_state WHERE source_id NOT IN ${SOURCE_SET}`,
    )
    .all(JSON.stringify(knownSourceIds))
    .filter(({ id }) => closesByPageOnly(String(id))).length;
  const known = knownSourceIds.length;
  const stateSources = Number(row.n) - retained;
  if (known === 0) return stateSources;
  return known >= stateSources * (1 - UNKNOWN_PRUNE_TOLERANCE) ? null : stateSources;
}

/** Источников за одно чтение: по шагу индекса на каждый, цикл событий между чтениями свободен. */
const SOURCE_WINDOW_ROWS = 1_000;
const SOURCES_AFTER_SQL = `WITH RECURSIVE s(id) AS (
    SELECT min(source_id) FROM vacancy_pool WHERE source_id > ?
    UNION ALL
    SELECT (SELECT min(source_id) FROM vacancy_pool WHERE source_id > s.id) FROM s
     WHERE s.id IS NOT NULL
  ) SELECT id AS key FROM s WHERE id IS NOT NULL LIMIT ${SOURCE_WINDOW_ROWS}`;

/**
 * Источников в списке одного удаления: SQLite разбирает его заново на каждую строку. С полным
 * списком (248 тыс. имён, 9 МБ) прод 22.12 держал запись 0,2–0,4 с на строку, до 6 минут за чистку.
 */
const UNKNOWN_PER_DELETE = 100;

function* findUnknownSources(pass: PrunePass, known: ReadonlySet<string>): PruneSteps<string[]> {
  let unknown: string[] = [];
  let after = '';
  for (;;) {
    const ids = pass.find(SOURCES_AFTER_SQL, after).map(String);
    // B911: сайт компании и LinkedIn вне реестра — не повод удалять: снимает только страница.
    unknown = [...unknown, ...ids.filter((id) => !known.has(id) && !closesByPageOnly(id))];
    if (ids.length < SOURCE_WINDOW_ROWS || unknown.length >= PRUNE_PORTION_ROWS) return unknown;
    after = ids.at(-1)!;
    yield;
  }
}

function* pruneUnknownSources(pass: PrunePass, knownSourceIds: readonly string[]): PruneSteps {
  const unknown = yield* findUnknownSources(pass, new Set(knownSourceIds));
  let left = PRUNE_PORTION_ROWS;
  for (let index = 0; index < unknown.length && left > 0; index += UNKNOWN_PER_DELETE) {
    const sources = JSON.stringify(unknown.slice(index, index + UNKNOWN_PER_DELETE));
    const rows = pass.find(
      `SELECT rowid AS key, source_id AS source FROM vacancy_pool WHERE source_id IN ${SOURCE_SET} LIMIT ?`,
      sources,
      left,
    );
    left -= rows.length;
    yield;
    yield* pass.remove(
      'unknown_source',
      `DELETE FROM vacancy_pool WHERE rowid = ? AND source_id IN ${SOURCE_SET}`,
      rows,
      sources,
    );
  }
  const lostStates = pass.find(
    `SELECT source_id AS key FROM vacancy_source_state WHERE source_id NOT IN ${SOURCE_SET}`,
    JSON.stringify(knownSourceIds),
  );
  yield;
  yield* pass.remove(
    'source_state',
    'DELETE FROM vacancy_source_state WHERE source_id = ?',
    lostStates.filter((id) => !closesByPageOnly(String(id))),
  );
}

function* poolPruneSteps(
  database: DatabaseSync,
  knownSourceIds: readonly string[],
  limits: PruneLimits,
): PruneSteps<PruneReport> {
  const pass = startPass(database, limits, 'pool');
  yield* pruneNotSeenVacancies(pass, knownSourceIds);
  const incomplete = registryLooksComplete(database, knownSourceIds);
  if (incomplete === null) yield* pruneUnknownSources(pass, knownSourceIds);
  else pass.skipUnknown(knownSourceIds.length, incomplete);
  yield* pruneOrphanIndexes(database, pass, limits.orphanWindowRows);
  return pass.report();
}

function drain<T>(steps: PruneSteps<T>): T {
  for (;;) {
    const next = steps.next();
    if (next.done) return next.value;
  }
}

/** Как идёт чистка после готовности (B759): пауза между шагами и остановка процесса. */
export interface PruneControl {
  /** Пауза между шагами, мс: фоновая чистка не держит диск подряд. 0 — только уступка. */
  readonly pauseMs?: number;
  readonly shouldStop?: () => boolean;
}

/** Чистку прервала остановка процесса; удалённое до неё уже записано. */
export class PrunePassStopped extends Error {
  constructor() {
    super('prune pass stopped');
    this.name = 'PrunePassStopped';
  }
}

/** Отпускает цикл событий на каждой границе шага: для чистки после готовности. */
async function drainYielding<T>(steps: PruneSteps<T>, control: PruneControl = {}): Promise<T> {
  const pauseMs = Math.max(0, control.pauseMs ?? 0);
  for (;;) {
    if (control.shouldStop?.()) {
      steps.return(undefined as T);
      throw new PrunePassStopped();
    }
    const next = steps.next();
    if (next.done) return next.value;
    await new Promise((resolve) =>
      pauseMs > 0 ? setTimeout(resolve, pauseMs) : setImmediate(resolve),
    );
  }
}

export function prunePoolInBatches(
  database: DatabaseSync,
  knownSourceIds: readonly string[],
  limits: PruneLimits,
): PruneReport {
  return drain(poolPruneSteps(database, knownSourceIds, limits));
}

export function prunePoolInBatchesAsync(
  database: DatabaseSync,
  knownSourceIds: readonly string[],
  limits: PruneLimits,
  control?: PruneControl,
): Promise<PruneReport> {
  return drainYielding(poolPruneSteps(database, knownSourceIds, limits), control);
}

/**
 * Ключи карточек, которых уже нет. Сами карточки по возрасту не удаляются (B878): их снимает
 * `removeOrphanClustersStep`, когда у карточки не осталось ни одной записи.
 */
export function pruneClusterKeysInBatches(
  database: DatabaseSync,
  limits: PruneLimits,
): PruneReport {
  return drain(clusterKeyPruneSteps(database, limits));
}

export function pruneClusterKeysInBatchesAsync(
  database: DatabaseSync,
  limits: PruneLimits,
  control?: PruneControl,
): Promise<PruneReport> {
  return drainYielding(clusterKeyPruneSteps(database, limits), control);
}

function* clusterKeyPruneSteps(
  database: DatabaseSync,
  limits: PruneLimits,
): PruneSteps<PruneReport> {
  const pass = startPass(database, limits, 'clusters');
  yield* removeOrphanKeys(pass, limits);
  return pass.report();
}

/** Ключи без кластера — не соседи (B230): окнами по cluster_id, без чтения всех ключей. */
function* removeOrphanKeys(pass: PrunePass, limits: PruneLimits): PruneSteps<void> {
  const window = Math.max(1, limits.keyWindowRows ?? KEY_WINDOW_ROWS);
  let after = '';
  for (;;) {
    const ids = pass.find(
      `SELECT DISTINCT cluster_id AS key FROM vacancy_cluster_keys
        WHERE cluster_id > ? ORDER BY cluster_id LIMIT ?`,
      after,
      window,
    );
    if (ids.length === 0) return;
    after = String(ids.at(-1));
    const lost = pass.find(
      `SELECT value AS key FROM json_each(?)
        WHERE NOT EXISTS (SELECT 1 FROM vacancy_clusters c WHERE c.id = json_each.value)`,
      JSON.stringify(ids),
    );
    yield;
    yield* pass.remove(
      'orphan_rows',
      `DELETE FROM vacancy_cluster_keys WHERE cluster_id = ?1
         AND NOT EXISTS (SELECT 1 FROM vacancy_clusters c WHERE c.id = ?1)`,
      lost,
    );
    if (ids.length < window) return;
  }
}
