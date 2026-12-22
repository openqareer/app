/**
 * B891: отметка «текста нет» для карточек первых окон: общий список, русский список, лента главной и
 * города. Считает обслуживание, а не запрос страницы: чтение пула на холодном диске стоит 0,14–0,5 с
 * на строку. Страница читает только готовую отметку (`catalog_text_hidden`), без пула и без записей.
 *
 * Круг: общие окна, затем города с главной, затем следующие `WALK_PLACES` остальных городов. Место
 * обхода лежит в `maintenance_cursors` и переживает перезапуск: выкаты идут чаще, чем круг кончается.
 */
import type { DatabaseSync } from 'node:sqlite';
import { createPassCursor } from '../maintenance/passCursor';
import { requestDetailTextPriority } from './detailTextPriority';
import {
  CATALOG_TEXT_HIDDEN_TABLE_SQL,
  entryHasFullText,
  entryHasText,
  POOL_ID_FROM,
  readyRuSummarySql,
  type PoolTexts,
  type ScanRow,
} from './catalogTextHidden';
import { poolPayload, registerPoolText } from './poolText';

/** Ранг ниже открытой человеком карточки (−1): та идёт раньше. */
export const FIRST_WINDOW_TEXT_RANK = 0;
const HEAD_WINDOWS = [
  { where: '1 = 1', rows: 400 },
  { where: "salary_label <> '' AND title GLOB '*[А-Яа-яЁё]*'", rows: 200 },
  { where: "salary_label <> ''", rows: 300 },
];
/** Города, на которые ведут ссылки с главной и из корня каталога. */
const MAIN_PLACES = [
  'moscow',
  'saint-petersburg',
  'london',
  'new-york',
  'san-francisco',
  'berlin',
  'dubai',
  'tashkent',
  'remote',
];
/** Четыре первые страницы списка города. */
const PLACE_ROWS = 96;
const WALK_PLACES = 20;
/** Пустые и уже отмеченные окна не читают пул: без предела один шаг прошёл бы весь круг. */
const WINDOWS_PER_STEP = 20;
const STEP_BUDGET_MS = 400;

export interface FirstWindowTally {
  readonly checked: number;
  readonly marked: number;
  readonly requested: number;
  readonly passFinished: boolean;
}

interface Position {
  /** Номер окна в круге: общие, города с главной, дальше — по счёту обхода остальных. */
  readonly stage: number;
  readonly offset: number;
  /** Последний разобранный город из остальных. */
  readonly after: string;
}

const START: Position = { stage: 0, offset: 0, after: '' };
const FIXED_WINDOWS = HEAD_WINDOWS.length + MAIN_PLACES.length;

function isPosition(value: unknown): value is Position {
  const at = value as Position | null;
  return (
    typeof at?.stage === 'number' && typeof at.offset === 'number' && typeof at.after === 'string'
  );
}

function prepareStatements(database: DatabaseSync) {
  const select = `SELECT e.rowid AS rowid, e.cluster_id, e.title, e.summary, ${readyRuSummarySql(database)} AS ru
       FROM catalog_entries e
      WHERE e.status = 'active' AND e.path <> ''`;
  return {
    head: HEAD_WINDOWS.map(({ where, rows }) =>
      database.prepare(`${select} AND ${where} ORDER BY e.published_ms DESC LIMIT ${rows}`),
    ),
    place: database.prepare(
      `${select} AND e.place_slug = ? ORDER BY e.published_ms DESC LIMIT ${PLACE_ROWS}`,
    ),
    nextPlace: database.prepare(
      `SELECT place_slug AS place FROM catalog_entries
        WHERE status = 'active' AND place_slug > ? ORDER BY place_slug LIMIT 1`,
    ),
    pool: database.prepare(
      `SELECT json_extract(${poolPayload('p')}, '$.fullDescription') AS full,
              json_extract(${poolPayload('p')}, '$.description') AS short
         FROM vacancy_pool p WHERE p.id = ?`,
    ),
    marked: database.prepare(
      `SELECT 1 FROM catalog_text_hidden WHERE cluster_id = ?1
       UNION ALL SELECT 1 FROM catalog_text_short WHERE cluster_id = ?1`,
    ),
    hide: database.prepare('INSERT OR IGNORE INTO catalog_text_hidden (cluster_id) VALUES (?)'),
    short: database.prepare('INSERT OR IGNORE INTO catalog_text_short (cluster_id) VALUES (?)'),
  };
}

type Statements = ReturnType<typeof prepareStatements>;

interface Window {
  readonly rows: readonly ScanRow[];
  /** Город окна вне списка главной: после него обход идёт дальше. */
  readonly walked?: string;
}

/** Окно по месту в круге; `undefined` — круг кончился. */
function windowAt(sql: Statements, at: Position): Window | undefined {
  const rows = (found: unknown) => found as ScanRow[];
  const head = sql.head[at.stage];
  if (head) return { rows: rows(head.all()) };
  const main = MAIN_PLACES[at.stage - HEAD_WINDOWS.length];
  if (main) return { rows: rows(sql.place.all(main)) };
  if (at.stage >= FIXED_WINDOWS + WALK_PLACES) return undefined;
  const next = sql.nextPlace.get(at.after) as { place: string } | undefined;
  return next && { rows: rows(sql.place.all(next.place)), walked: next.place };
}

/** Конец круга: обход остальных городов продолжается с места, после последнего — сначала. */
function newPass(sql: Statements, at: Position): Position {
  return { ...START, after: sql.nextPlace.get(at.after) ? at.after : '' };
}

/** `bare` — текста нет совсем (скрываемые), `short` — только выдержка (в конец списка). */
interface Missing {
  readonly bare: string[];
  readonly short: string[];
}

/** Отметка, запрос текста и место обхода одной короткой транзакцией. */
function writeMarks(
  database: DatabaseSync,
  sql: Statements,
  missing: Missing,
  at: number,
  save: () => void,
): void {
  database.exec('BEGIN IMMEDIATE');
  try {
    missing.bare.forEach((id) => sql.hide.run(id));
    missing.short.forEach((id) => sql.short.run(id));
    requestDetailTextPriority(
      database,
      [...missing.bare, ...missing.short].map((id) => id.slice(POOL_ID_FROM - 1)),
      FIRST_WINDOW_TEXT_RANK,
      at,
    );
    save();
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

/** Есть ли у карточки без текста в выжимке текст в пуле; `undefined` — читать нечего. */
function needsPool(sql: Statements, row: ScanRow): boolean {
  return !entryHasFullText(row) && !sql.marked.get(row.cluster_id);
}

/** Разбирает окна с сохранённого места, пока не вышло время. */
function walkWindows(
  sql: Statements,
  from: Position,
  { budgetMs, clock }: { readonly budgetMs: number; readonly clock: () => number },
) {
  const startedAt = clock();
  const missing: Missing = { bare: [], short: [] };
  let position = from;
  let checked = 0;
  for (let windows = 0; windows < WINDOWS_PER_STEP; windows += 1) {
    const window = windowAt(sql, position);
    if (!window) {
      return { position: newPass(sql, position), missing, checked, passFinished: true };
    }
    let offset = position.offset;
    for (; offset < window.rows.length; offset += 1) {
      const row = window.rows[offset]!;
      const seen = missing.bare.includes(row.cluster_id) || missing.short.includes(row.cluster_id);
      if (seen || !needsPool(sql, row)) continue;
      if (checked > 0 && clock() - startedAt >= budgetMs) {
        return { position: { ...position, offset }, missing, checked, passFinished: false };
      }
      checked += 1;
      const texts = sql.pool.get(row.cluster_id.slice(POOL_ID_FROM - 1)) as PoolTexts | undefined;
      const found = { ...row, full: texts?.full ?? null, short: texts?.short ?? null };
      if (!entryHasText(found)) missing.bare.push(row.cluster_id);
      else if (!entryHasFullText(found)) missing.short.push(row.cluster_id);
    }
    position = { stage: position.stage + 1, offset: 0, after: window.walked ?? position.after };
  }
  return { position, missing, checked, passFinished: false };
}

export function createFirstWindowMarks(
  database: DatabaseSync,
  options: { readonly budgetMs?: number; readonly now?: () => number } = {},
) {
  const budgetMs = options.budgetMs ?? STEP_BUDGET_MS;
  const clock = options.now ?? (() => performance.now());
  registerPoolText(database);
  database.exec(CATALOG_TEXT_HIDDEN_TABLE_SQL);
  const saved = createPassCursor(database, {
    name: 'catalog-first-window',
    version: '1',
    accepts: isPosition,
  });
  const sql = prepareStatements(database);

  return {
    /** Один шаг: карточки без выжимки читаются из пула, пока не вышло время; отметки и место пишутся вместе. */
    step(at: number = Date.now()): FirstWindowTally {
      const { position, missing, checked, passFinished } = walkWindows(sql, saved.load() ?? START, {
        budgetMs,
        clock,
      });
      writeMarks(database, sql, missing, at, () => saved.save(position));
      const marked = missing.bare.length + missing.short.length;
      return { checked, marked, requested: marked, passFinished };
    },
  };
}

const BETWEEN_STEPS_MS = 15_000;
const BETWEEN_PASSES_MS = 5 * 60_000;
const FIRST_STEP_MS = 60_000;
const AFTER_FAILURE_MS = 15 * 60_000;
const WAITING_MS = 60_000;

/** Короткий шаг раз в 15 с в потоке обслуживания, после круга — пауза; при раздутом WAL ждёт минуту. */
export function scheduleFirstWindowMarks(
  database: DatabaseSync,
  walOpen: (walSizeMb: number) => boolean,
  walSizeMb: () => number,
  log: {
    info(context: Record<string, unknown>, message: string): void;
    error(context: Record<string, unknown>, message: string): void;
  },
): void {
  const marks = createFirstWindowMarks(database);
  const run = (): void => {
    let delay = BETWEEN_STEPS_MS;
    try {
      if (!walOpen(walSizeMb())) {
        delay = WAITING_MS;
      } else {
        const tally = marks.step();
        if (tally.marked > 0 || tally.passFinished) {
          log.info({ ...tally }, 'catalog-first-window-marks');
        }
        if (tally.passFinished) delay = BETWEEN_PASSES_MS;
      }
    } catch (error: unknown) {
      log.error({ errorName: (error as Error).name }, 'catalog-first-window-marks-failed');
      delay = AFTER_FAILURE_MS;
    }
    setTimeout(run, delay).unref();
  };
  setTimeout(run, FIRST_STEP_MS).unref();
}
