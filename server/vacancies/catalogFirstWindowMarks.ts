/**
 * B891: отметка «текста нет» для карточек первых окон (общий список, русский список, лента главной).
 * Считает обслуживание, а не запрос страницы: чтение пула на холодном диске стоит 0,14–0,5 с на строку.
 * Страница читает только готовую отметку (`catalog_text_hidden`), без пула и без записей.
 */
import type { DatabaseSync } from 'node:sqlite';
import { requestDetailTextPriority } from './detailTextPriority';
import {
  CATALOG_TEXT_HIDDEN_TABLE_SQL,
  cardHasText,
  entryHasText,
  POOL_ID_FROM,
  readyRuSummarySql,
  type PoolTexts,
  type ScanRow,
} from './catalogTextHidden';
import { poolPayload, registerPoolText } from './poolText';

/** Ранг ниже открытой человеком карточки (−1): та идёт раньше. */
export const FIRST_WINDOW_TEXT_RANK = 0;
const WINDOWS = [
  { where: '1 = 1', rows: 400 },
  { where: "salary_label <> '' AND title GLOB '*[А-Яа-яЁё]*'", rows: 200 },
  { where: "salary_label <> ''", rows: 300 },
];
const STEP_BUDGET_MS = 400;
const RECHECK_MS = 30 * 60_000;
const MAX_REMEMBERED = 5_000;

export interface FirstWindowTally {
  readonly checked: number;
  readonly marked: number;
  readonly requested: number;
}

function prepareStatements(database: DatabaseSync) {
  const ru = readyRuSummarySql(database);
  return {
    windows: WINDOWS.map(({ where, rows }) =>
      database.prepare(
        `SELECT e.rowid AS rowid, e.cluster_id, e.title, e.summary, ${ru} AS ru
           FROM catalog_entries e
          WHERE e.status = 'active' AND e.path <> '' AND ${where}
          ORDER BY e.published_ms DESC LIMIT ${rows}`,
      ),
    ),
    pool: database.prepare(
      `SELECT json_extract(${poolPayload('p')}, '$.fullDescription') AS full,
              json_extract(${poolPayload('p')}, '$.description') AS short
         FROM vacancy_pool p WHERE p.id = ?`,
    ),
    hidden: database.prepare('SELECT 1 FROM catalog_text_hidden WHERE cluster_id = ?'),
    hide: database.prepare('INSERT OR IGNORE INTO catalog_text_hidden (cluster_id) VALUES (?)'),
  };
}

/** Уже разобранные карточки: заново не читаем полчаса. Размер ограничен. */
/** Отметка и запрос текста одной короткой транзакцией. */
function writeMarks(
  database: DatabaseSync,
  hide: ReturnType<typeof prepareStatements>['hide'],
  missing: readonly string[],
  at: number,
): void {
  database.exec('BEGIN IMMEDIATE');
  try {
    missing.forEach((id) => hide.run(id));
    requestDetailTextPriority(
      database,
      missing.map((id) => id.slice(POOL_ID_FROM - 1)),
      FIRST_WINDOW_TEXT_RANK,
      at,
    );
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

function createSeenMemory() {
  const seen = new Map<string, number>();
  return {
    fresh: (id: string, at: number): boolean => {
      const checkedAt = seen.get(id);
      return checkedAt !== undefined && at - checkedAt < RECHECK_MS;
    },
    remember: (id: string, at: number): void => {
      seen.delete(id);
      seen.set(id, at);
      if (seen.size > MAX_REMEMBERED) seen.delete(seen.keys().next().value as string);
    },
  };
}

export function createFirstWindowMarks(
  database: DatabaseSync,
  options: { readonly budgetMs?: number; readonly now?: () => number } = {},
) {
  const budgetMs = options.budgetMs ?? STEP_BUDGET_MS;
  const clock = options.now ?? (() => performance.now());
  registerPoolText(database);
  database.exec(CATALOG_TEXT_HIDDEN_TABLE_SQL);
  const { windows, pool, hidden, hide } = prepareStatements(database);
  const { fresh, remember } = createSeenMemory();

  const candidates = (at: number): ScanRow[] => {
    const found = new Map<string, ScanRow>();
    for (const statement of windows) {
      for (const row of statement.all() as unknown as ScanRow[]) {
        if (found.has(row.cluster_id) || fresh(row.cluster_id, at)) continue;
        if (cardHasText({ title: row.title, texts: [row.summary], hasRuSummary: row.ru === 1 }))
          continue;
        if (hidden.get(row.cluster_id)) continue;
        found.set(row.cluster_id, row);
      }
    }
    return [...found.values()];
  };

  return {
    /** Один шаг: карточки без выжимки читаются из пула, пока не вышло время; отметка и запрос текста пишутся одной короткой транзакцией. */
    step(at: number = Date.now()): FirstWindowTally {
      const startedAt = clock();
      const missing: string[] = [];
      let checked = 0;
      for (const row of candidates(at)) {
        if (checked > 0 && clock() - startedAt >= budgetMs) break;
        checked += 1;
        const texts = pool.get(row.cluster_id.slice(POOL_ID_FROM - 1)) as PoolTexts | undefined;
        if (entryHasText({ ...row, full: texts?.full ?? null, short: texts?.short ?? null })) {
          remember(row.cluster_id, at);
        } else {
          missing.push(row.cluster_id);
        }
      }
      if (missing.length === 0) return { checked, marked: 0, requested: 0 };
      writeMarks(database, hide, missing, at);
      missing.forEach((id) => remember(id, at));
      return { checked, marked: missing.length, requested: missing.length };
    },
  };
}

const BETWEEN_STEPS_MS = 5 * 60_000;
const FIRST_STEP_MS = 4 * 60_000;
const AFTER_FAILURE_MS = 15 * 60_000;
const WAITING_MS = 60_000;

/** Шаг раз в пять минут в потоке обслуживания; при раздутом WAL ждёт минуту. */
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
        if (tally.marked > 0) log.info({ ...tally }, 'catalog-first-window-marks');
      }
    } catch (error: unknown) {
      log.error({ errorName: (error as Error).name }, 'catalog-first-window-marks-failed');
      delay = AFTER_FAILURE_MS;
    }
    setTimeout(run, delay).unref();
  };
  setTimeout(run, FIRST_STEP_MS).unref();
}
