/**
 * B891 (владелец 20.12): карточка без текста вакансии не видна в каталоге, поиске и sitemap.
 *
 * Признак хранится, а не считается при чтении каталога: таблица `catalog_text_hidden` (строка =
 * скрыта). Её ведёт обход обслуживания (`scanCatalogText`), а запись текста в пул снимает скрытие
 * сразу (`unhideCatalogText`): карточка сама возвращается в каталог. Данные пула не удаляются.
 *
 * Флаг `OPENQAREER_HIDE_NO_TEXT`: `off` — ничего; `count` — обход заполняет таблицу, каталог
 * прежний (по ней считают, на сколько упадёт число вакансий); `on` — каталог скрывает.
 */
import type { DatabaseSync } from 'node:sqlite';
import { createPassCursor } from '../maintenance/passCursor';
import { meaningfulText } from './catalogMarkdown';
import { CATALOG_RU_SUMMARY_VERSION } from '../seo/catalogRuSummary';
import { PUBLIC_CATALOG_ENTRY } from './publicCatalogEntry';
import { poolPayload, registerPoolText } from './poolText';

/**
 * Строка = карточка скрыта. Триггер уносит строку вместе с карточкой на любом
 * пути удаления из catalog_entries, поэтому сирот здесь не бывает.
 */
export const CATALOG_TEXT_HIDDEN_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS catalog_text_hidden (
  cluster_id TEXT PRIMARY KEY
) STRICT, WITHOUT ROWID;
CREATE TRIGGER IF NOT EXISTS catalog_text_hidden_with_entry
  AFTER DELETE ON catalog_entries
  BEGIN
    DELETE FROM catalog_text_hidden WHERE cluster_id = old.cluster_id;
  END;
CREATE TABLE IF NOT EXISTS catalog_text_short (
  cluster_id TEXT PRIMARY KEY
) STRICT, WITHOUT ROWID;
CREATE TRIGGER IF NOT EXISTS catalog_text_short_with_entry
  AFTER DELETE ON catalog_entries
  BEGIN
    DELETE FROM catalog_text_short WHERE cluster_id = old.cluster_id;
  END;`;

export type HideNoTextMode = 'off' | 'count' | 'on';

export function hideNoTextMode(value: string | undefined): HideNoTextMode {
  return value === 'count' || value === 'on' ? value : 'off';
}

/** Условие «карточка не скрыта»; ставится рядом с `status = 'active' AND path <> ''`. */
export const CATALOG_TEXT_VISIBLE_SQL =
  'NOT EXISTS (SELECT 1 FROM catalog_text_hidden h WHERE h.cluster_id = catalog_entries.cluster_id)';

/** Одно общее правило открытого каталога: и страницы, и счётчик берут его отсюда. */
export function publicCatalogEntrySql(
  mode: HideNoTextMode = hideNoTextMode(process.env.OPENQAREER_HIDE_NO_TEXT),
): string {
  const base = PUBLIC_CATALOG_ENTRY;
  return mode === 'on' ? `${base} AND ${CATALOG_TEXT_VISIBLE_SQL}` : base;
}

/** Открытых карточек всего; при `on` — минус скрытые активные, без пробы по двум миллионам строк. */
export function catalogEntriesTotalSql(
  mode: HideNoTextMode = hideNoTextMode(process.env.OPENQAREER_HIDE_NO_TEXT),
): string {
  const all = "SELECT count(*) FROM catalog_entries WHERE status = 'active' AND path <> ''";
  if (mode !== 'on') return `SELECT (${all}) AS n`;
  return `SELECT (${all}) - (SELECT count(*) FROM catalog_text_hidden h
      CROSS JOIN catalog_entries e ON e.cluster_id = h.cluster_id
     WHERE e.status = 'active' AND e.path <> '') AS n`;
}

/**
 * Букв и цифр сверх названия, с которых выдержка — текст. Прод 22.12: у paycom выдержка из списка —
 * 149–153 знака оборванной фразы, и страница с ней пустая.
 */
const MIN_EXCERPT_CHARS = 150;

export const POOL_ID_FROM = 'cluster-'.length + 1;
const WINDOW_ROWS = 500;
// B901 22.12: шаг 150 мс раз в 10 с — не больше 10 с за 10 минут (было 39–79 с).
const STEP_BUDGET_MS = 150;

export interface ScanRow {
  readonly rowid: number;
  readonly cluster_id: string;
  readonly title: string;
  readonly summary: string;
  readonly ru: number;
}

/**
 * Единое правило «у карточки есть текст»: его читают и страница (`catalogCardHasText`: noindex), и
 * обход (скрытие). Текст даёт полное описание, короткое описание, выжимка кластера или наша
 * русская сводка.
 */
export function cardHasText(card: {
  readonly title: string;
  readonly texts: ReadonlyArray<string | null | undefined>;
  readonly hasRuSummary?: boolean;
}): boolean {
  return (
    card.hasRuSummary === true ||
    card.texts.some((text) => meaningfulText(text ?? '', card.title) !== '')
  );
}

export function entryHasText(
  row: Pick<ScanRow, 'title' | 'summary'> & PoolTexts & { readonly ru?: number },
): boolean {
  return cardHasText({
    title: row.title,
    texts: [row.full, row.short, row.summary],
    hasRuSummary: row.ru === 1,
  });
}

/**
 * Порядок списков и очередь дочитки: выдержка из списка площадки — ещё не полный текст. Скрытия это
 * правило не касается. Полный текст годится и короткий.
 */
export function entryHasFullText(
  row: Pick<ScanRow, 'title' | 'summary'> & Partial<PoolTexts> & { readonly ru?: number },
): boolean {
  return (
    row.ru === 1 ||
    meaningfulText(row.full ?? '', row.title) !== '' ||
    [row.short, row.summary].some(
      (text) => meaningfulText(text ?? '', row.title, MIN_EXCERPT_CHARS) !== '',
    )
  );
}

export interface TextScanState {
  readonly after: number;
  readonly scanned: number;
  readonly hidden: number;
  readonly pass: number;
}

const START: TextScanState = { after: 0, scanned: 0, hidden: 0, pass: 0 };

function isState(value: unknown): value is TextScanState {
  const state = value as TextScanState | null;
  return typeof state?.after === 'number' && typeof state.hidden === 'number';
}

/** SQL «есть готовая русская сводка» для строки `e` каталога. */
export function readyRuSummarySql(database: DatabaseSync): string {
  const hasSummaries = database
    .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'catalog_ru_summaries'")
    .get();
  return hasSummaries
    ? `EXISTS (SELECT 1 FROM catalog_ru_summaries s WHERE s.cluster_id = e.cluster_id
                      AND s.status = 'ready' AND s.version = ${CATALOG_RU_SUMMARY_VERSION})`
    : '0';
}

/**
 * `NOT INDEXED`: иначе план идёт по `catalog_entries_path (status)` и на каждом шаге сортирует все
 * открытые карточки (прод 22.12: 530–600 мс на 200 строк против 11–19 мс на 500 по rowid).
 */
export function textScanWindowSql(ru: string): string {
  return `SELECT e.rowid AS rowid, e.cluster_id, e.title, e.summary, ${ru} AS ru
       FROM catalog_entries e NOT INDEXED
      WHERE e.rowid > ? AND e.status = 'active' AND e.path <> ''
      ORDER BY e.rowid LIMIT ?`;
}

function prepareScan(database: DatabaseSync) {
  const ru = readyRuSummarySql(database);
  return {
    // Только каталог: пул (87 ГБ, случайные чтения) открывают лишь для карточек без текста в выжимке.
    window: database.prepare(textScanWindowSql(ru)),
    pool: database.prepare(
      `SELECT json_extract(${poolPayload('p')}, '$.fullDescription') AS full,
            json_extract(${poolPayload('p')}, '$.description') AS short
       FROM vacancy_pool p WHERE p.id = ?`,
    ),
    hide: database.prepare('INSERT OR IGNORE INTO catalog_text_hidden (cluster_id) VALUES (?)'),
    show: database.prepare('DELETE FROM catalog_text_hidden WHERE cluster_id = ?'),
  };
}

export interface PoolTexts {
  readonly full: string | null;
  readonly short: string | null;
}

export interface TextScanOptions {
  /** Сколько один шаг держит цикл: на холодном диске 500 строк пула стояли 70–250 с. */
  readonly budgetMs?: number;
  readonly now?: () => number;
}

/** Разбирает строки по порядку, пока не вышло время; одну строку берёт всегда. */
function sortWithinBudget(
  rows: readonly ScanRow[],
  hasText: (row: ScanRow) => boolean,
  budgetMs: number,
  now: () => number,
): { checked: ScanRow[]; hidden: ScanRow[]; shown: ScanRow[] } {
  const startedAt = now();
  const out = { checked: [] as ScanRow[], hidden: [] as ScanRow[], shown: [] as ScanRow[] };
  for (const row of rows) {
    if (out.checked.length > 0 && now() - startedAt >= budgetMs) break;
    out.checked.push(row);
    (hasText(row) ? out.shown : out.hidden).push(row);
  }
  return out;
}

const textScanCursor = (database: DatabaseSync) =>
  createPassCursor(database, { name: 'catalog-text-hidden', version: '1', accepts: isState });

/** Окна подряд, пока не вышло время или круг: окно по rowid стоит 10–50 мс (B901). */
function runWindows<T extends { readonly passFinished: boolean }>(
  step: () => T,
  budgetMs: number,
  now: () => number,
): T {
  const startedAt = now();
  let tally = step();
  while (!tally.passFinished && now() - startedAt < budgetMs) tally = step();
  return tally;
}

export function createCatalogTextScan(
  database: DatabaseSync,
  windowRows: number = WINDOW_ROWS,
  options: TextScanOptions = {},
) {
  const budgetMs = options.budgetMs ?? STEP_BUDGET_MS;
  const now = options.now ?? (() => performance.now());
  registerPoolText(database);
  database.exec(CATALOG_TEXT_HIDDEN_TABLE_SQL);
  const saved = textScanCursor(database);
  const { window, pool, hide, show } = prepareScan(database);

  const hasText = (row: ScanRow): boolean => {
    if (cardHasText({ title: row.title, texts: [row.summary], hasRuSummary: row.ru === 1 })) {
      return true;
    }
    const texts = pool.get(row.cluster_id.slice(POOL_ID_FROM - 1)) as PoolTexts | undefined;
    return entryHasText({ ...row, full: texts?.full ?? null, short: texts?.short ?? null });
  };

  const stepper = {
    /** Одно окно или его начало, пока не вышло время; курсор встаёт после последней разобранной строки. */
    step(): TextScanState & { readonly passFinished: boolean } {
      const state = saved.load() ?? START;
      const rows = window.all(state.after, windowRows) as unknown as ScanRow[];
      const { checked, hidden, shown } = sortWithinBudget(rows, hasText, budgetMs, now);
      const passFinished = rows.length < windowRows && checked.length === rows.length;
      database.exec('BEGIN IMMEDIATE');
      try {
        shown.forEach((row) => show.run(row.cluster_id));
        hidden.forEach((row) => hide.run(row.cluster_id));
        const tally: TextScanState = {
          after: checked.at(-1)?.rowid ?? state.after,
          scanned: state.scanned + checked.length,
          hidden: state.hidden + hidden.length,
          pass: state.pass,
        };
        saved.save(
          passFinished ? { after: 0, scanned: 0, hidden: 0, pass: state.pass + 1 } : tally,
        );
        database.exec('COMMIT');
        return { ...tally, passFinished };
      } catch (error) {
        database.exec('ROLLBACK');
        throw error;
      }
    },
  };
  return { ...stepper, run: () => runWindows(stepper.step, budgetMs, now) };
}

/** Текст пришёл в пул: карточка возвращается в каталог без ожидания круга обхода. */
export function unhideCatalogText(database: DatabaseSync, poolId: string): void {
  database.prepare('DELETE FROM catalog_text_hidden WHERE cluster_id = ?').run(`cluster-${poolId}`);
  if (hasTable(database, 'catalog_text_short')) {
    database
      .prepare('DELETE FROM catalog_text_short WHERE cluster_id = ?')
      .run(`cluster-${poolId}`);
  }
}

function hasTable(database: DatabaseSync, name: string): boolean {
  return Boolean(
    database.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(name),
  );
}

/** Есть ли у карточки любая из двух отметок (`?1` — id кластера). */
export const CATALOG_TEXT_MARKED_SQL = `SELECT 1 FROM catalog_text_hidden WHERE cluster_id = ?1
  UNION ALL SELECT 1 FROM catalog_text_short WHERE cluster_id = ?1`;

/**
 * Запись пула: если у отмеченной карточки появился полный текст, отметки снимаются сразу. Обычное
 * чтение источника выжимку карточки не меняет (`descriptionSummary` пишется при создании кластера),
 * поэтому по изменению карточки это не заметить.
 */
export function prepareTextArrival(database: DatabaseSync) {
  const marked = database.prepare(CATALOG_TEXT_MARKED_SQL);
  return (record: {
    readonly id: string;
    readonly title: string;
    readonly description?: string;
    readonly fullDescription?: string;
  }): void => {
    // Сначала поиск по ключу: текст разбирается только у отмеченных.
    if (!marked.get(`cluster-${record.id}`)) return;
    const texts = { full: record.fullDescription ?? null, short: record.description ?? null };
    if (entryHasFullText({ title: record.title, summary: '', ...texts })) {
      unhideCatalogText(database, record.id);
    }
  };
}

/** Свежая карточка без строки текста ждёт отметки обслуживания не дольше этого. */
const FRESH_BARE_MS = 30 * 60_000;

/**
 * Только что появившиеся карточки, в строке которых нет текста: пачка из источника приходит раньше,
 * чем обслуживание ставит отметки, и несколько минут стояла наверху списков (hh, 22.12).
 */
function freshBare(database: DatabaseSync, ids: string): { id: string }[] {
  if (!hasTable(database, 'catalog_first_seen')) return [];
  return database
    .prepare(
      // `+` не даёт идти по индексу даты: нужны только заданные id.
      `SELECT f.cluster_id AS id FROM catalog_first_seen f
         JOIN catalog_entries e ON e.cluster_id = f.cluster_id
        WHERE f.cluster_id IN (SELECT value FROM json_each(?)) AND +f.first_seen_ms > ?
          AND e.summary = ''`,
    )
    .all(ids, Date.now() - FRESH_BARE_MS) as { id: string }[];
}

/**
 * B891: кого ставить в конец списка: «текста нет» или только выдержка. Только каталог: запрос страницы
 * пула не читает. Отметки ведут обход каталога и шаг первых окон; нет отметки — карточка остаётся на
 * своём месте по дате, кроме свежей без строки текста (`freshBare`).
 */
export function readCatalogTextMarks(
  database: DatabaseSync,
  clusterIds: readonly string[],
): ReadonlySet<string> {
  if (clusterIds.length === 0) return new Set();
  const ids = JSON.stringify(clusterIds);
  const rows = ['catalog_text_hidden', 'catalog_text_short']
    .filter((table) => hasTable(database, table))
    .flatMap(
      (table) =>
        database
          .prepare(
            `SELECT cluster_id AS id FROM ${table} WHERE cluster_id IN (SELECT value FROM json_each(?))`,
          )
          .all(ids) as { id: string }[],
    );
  return new Set([...rows, ...freshBare(database, ids)].map((row) => row.id));
}
