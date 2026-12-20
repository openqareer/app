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

const POOL_ID_FROM = 'cluster-'.length + 1;
const WINDOW_ROWS = 500;

interface ScanRow {
  readonly rowid: number;
  readonly cluster_id: string;
  readonly title: string;
  readonly summary: string;
  readonly full: string | null;
  readonly short: string | null;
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
  row: Pick<ScanRow, 'title' | 'summary' | 'full' | 'short'> & { readonly ru?: number },
): boolean {
  return cardHasText({
    title: row.title,
    texts: [row.full, row.short, row.summary],
    hasRuSummary: row.ru === 1,
  });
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

function prepareScan(database: DatabaseSync) {
  const hasSummaries = database
    .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'catalog_ru_summaries'")
    .get();
  const ru = hasSummaries
    ? `EXISTS (SELECT 1 FROM catalog_ru_summaries s WHERE s.cluster_id = e.cluster_id
                      AND s.status = 'ready' AND s.version = ${CATALOG_RU_SUMMARY_VERSION})`
    : '0';
  return {
    window: database.prepare(
      `SELECT e.rowid AS rowid, e.cluster_id, e.title, e.summary,
            json_extract(${poolPayload('p')}, '$.fullDescription') AS full,
            json_extract(${poolPayload('p')}, '$.description') AS short,
            ${ru} AS ru
       FROM catalog_entries e
       LEFT JOIN vacancy_pool p ON p.id = substr(e.cluster_id, ${POOL_ID_FROM})
      WHERE e.rowid > ? AND e.status = 'active' AND e.path <> ''
      ORDER BY e.rowid LIMIT ?`,
    ),
    hide: database.prepare('INSERT OR IGNORE INTO catalog_text_hidden (cluster_id) VALUES (?)'),
    show: database.prepare('DELETE FROM catalog_text_hidden WHERE cluster_id = ?'),
  };
}

export function createCatalogTextScan(database: DatabaseSync, windowRows: number = WINDOW_ROWS) {
  registerPoolText(database);
  database.exec(CATALOG_TEXT_HIDDEN_TABLE_SQL);
  const saved = createPassCursor(database, {
    name: 'catalog-text-hidden',
    version: '1',
    accepts: isState,
  });
  const { window, hide, show } = prepareScan(database);

  return {
    /** Одно окно; в конце круга курсор возвращается к началу, новые карточки проверит следующий круг. */
    step(): TextScanState & { readonly passFinished: boolean } {
      const state = saved.load() ?? START;
      const rows = window.all(state.after, windowRows) as unknown as ScanRow[];
      const passFinished = rows.length < windowRows;
      database.exec('BEGIN IMMEDIATE');
      try {
        const hidden = rows.filter((row) => !entryHasText(row));
        rows.filter(entryHasText).forEach((row) => show.run(row.cluster_id));
        hidden.forEach((row) => hide.run(row.cluster_id));
        const tally: TextScanState = {
          after: rows.at(-1)?.rowid ?? state.after,
          scanned: state.scanned + rows.length,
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
}

/** Текст пришёл в пул: карточка возвращается в каталог без ожидания круга обхода. */
export function unhideCatalogText(database: DatabaseSync, poolId: string): void {
  database.prepare('DELETE FROM catalog_text_hidden WHERE cluster_id = ?').run(`cluster-${poolId}`);
}
