/**
 * B891 22.12: карточка склейки берёт текст и ссылку у вакансии, по которой склейка заведена. Когда
 * её сняли или удалили, а другая вакансия склейки жива, на странице оставался обрывок снятой
 * (около 61 тысячи открытых карточек). Здесь карточка переезжает на живую вакансию с самым полным
 * текстом; адрес и место в списках не меняются.
 *
 * Новые снятия называют триггеры пула, уже случившиеся находит круг по каталогу.
 */
import type { DatabaseSync } from 'node:sqlite';
import type { UnifiedVacancy, VacancyCluster } from '../domain/unifiedVacancy';
import { isSqliteBusy } from '../data/sqliteBusyRetry';
import { createPassCursor } from '../maintenance/passCursor';
import { meaningfulText } from './catalogMarkdown';
import { entryHasFullText, unhideCatalogText } from './catalogTextHidden';
import { readDiskCapacity } from './diskCapacity';
import { createLoopGate } from './loopGate';
import { poolPayload, registerPoolText } from './poolText';
import { createWalGate } from './textFillGuard';
import { sourceMemberKey } from './vacancyDeduplicator';

const CLUSTER_PREFIX = 'cluster-';
const WINDOW_ROWS = 500;
const DIRTY_ROWS = 100;
/** Столько живых участников читается из пула: у крупных сетей в склейке тысячи записей. */
const CANDIDATES = 40;
const SUMMARY_CHARS = 300;
/** Короче — обрывок из списка площадки; тогда выжимка берётся из полного описания. */
const SNIPPET_CHARS = 150;
const STEP_BUDGET_MS = 150;
/** Снятия называют триггеры; круг по каталогу нужен только тому, что было до них. */
const BETWEEN_PASSES_MS = 24 * 60 * 60_000;

/** Склейки записи: заведённая по ней и все, где она участник. */
const markGone = `
  INSERT OR IGNORE INTO catalog_text_record_dirty (cluster_id)
    SELECT id FROM vacancy_clusters WHERE id = 'cluster-' || OLD.id;
  INSERT OR IGNORE INTO catalog_text_record_dirty (cluster_id)
    SELECT cluster_id FROM vacancy_cluster_keys WHERE kind = 'member' AND key = OLD.id;`;

export const CATALOG_TEXT_RECORD_SCHEMA = `
CREATE TABLE IF NOT EXISTS catalog_text_record_dirty (
  cluster_id TEXT PRIMARY KEY
) STRICT, WITHOUT ROWID;
CREATE TRIGGER IF NOT EXISTS catalog_text_record_gone
AFTER UPDATE OF expired, is_active ON vacancy_pool_index
WHEN OLD.expired = 0 AND OLD.is_active = 1 AND (NEW.expired = 1 OR NEW.is_active = 0)
BEGIN${markGone}
END;
CREATE TRIGGER IF NOT EXISTS catalog_text_record_deleted
AFTER DELETE ON vacancy_pool_index
BEGIN${markGone}
END;`;

/** Запись пула, из которой карточка берёт текст и ссылку. */
export function textRecordIdOf(cluster: Pick<VacancyCluster, 'id' | 'textRecordId'>): string {
  if (cluster.textRecordId) return cluster.textRecordId;
  return cluster.id.startsWith(CLUSTER_PREFIX)
    ? cluster.id.slice(CLUSTER_PREFIX.length)
    : cluster.id;
}

function richness(record: UnifiedVacancy, title: string): number {
  return Math.max(
    meaningfulText(record.fullDescription ?? '', title).length,
    meaningfulText(record.description ?? '', title).length,
  );
}

function excerptOf(record: UnifiedVacancy): string {
  const short = record.description ?? '';
  const source = meaningfulText(short, record.title, SNIPPET_CHARS)
    ? short
    : record.fullDescription || short;
  return source.slice(0, SUMMARY_CHARS);
}

function withTextRecord(cluster: VacancyCluster, record: UnifiedVacancy): VacancyCluster {
  const founder = cluster.id.slice(CLUSTER_PREFIX.length);
  return {
    ...cluster,
    textRecordId: record.id === founder ? undefined : record.id,
    primaryUrl: record.url || cluster.primaryUrl,
    descriptionSummary: excerptOf(record) || cluster.descriptionSummary,
  };
}

function parsed<T>(json: string): T | undefined {
  try {
    return JSON.parse(json) as T;
  } catch {
    return undefined;
  }
}

function prepare(database: DatabaseSync) {
  return {
    cluster: database.prepare('SELECT cluster_json AS json FROM vacancy_clusters WHERE id = ?'),
    live: database.prepare(
      'SELECT 1 FROM vacancy_pool_index WHERE id = ? AND expired = 0 AND is_active = 1',
    ),
    liveOf: database.prepare(
      `SELECT i.id AS id FROM json_each(?) k CROSS JOIN vacancy_pool_index i ON i.id = k.value
        WHERE i.expired = 0 AND i.is_active = 1 LIMIT ${CANDIDATES}`,
    ),
    payload: database.prepare(`SELECT ${poolPayload()} AS payload FROM vacancy_pool WHERE id = ?`),
    dirty: database.prepare(
      `SELECT cluster_id AS id FROM catalog_text_record_dirty LIMIT ${DIRTY_ROWS}`,
    ),
    done: database.prepare('DELETE FROM catalog_text_record_dirty WHERE cluster_id = ?'),
    again: database.prepare(
      'INSERT OR IGNORE INTO catalog_text_record_dirty (cluster_id) VALUES (?)',
    ),
    window: database.prepare(
      `SELECT e.rowid AS rowid, e.cluster_id AS id, i.id IS NOT NULL AS live
         FROM catalog_entries e NOT INDEXED
         LEFT JOIN vacancy_pool_index i ON i.id = substr(e.cluster_id, ${CLUSTER_PREFIX.length + 1})
          AND i.expired = 0 AND i.is_active = 1
        WHERE e.rowid > ? AND e.status = 'active' AND e.path <> ''
        ORDER BY e.rowid LIMIT ?`,
    ),
  };
}

type Statements = ReturnType<typeof prepare>;

function liveMembers(sql: Statements, cluster: VacancyCluster, current: string): UnifiedVacancy[] {
  const founder = cluster.id.slice(CLUSTER_PREFIX.length);
  const ids = [...new Set([founder, ...cluster.sources.map(sourceMemberKey)])].filter(
    (id) => id && id !== current,
  );
  return (sql.liveOf.all(JSON.stringify(ids)) as { id: string }[]).flatMap(({ id }) => {
    const row = sql.payload.get(id) as { payload: string } | undefined;
    const record = row ? parsed<UnifiedVacancy>(row.payload) : undefined;
    return record?.status === 'active' ? [record] : [];
  });
}

export interface TextRecordTally {
  readonly checked: number;
  readonly replaced: number;
  readonly passFinished: boolean;
}

interface PassState {
  readonly after: number;
  readonly pass: number;
  readonly finishedAtMs: number;
}

const START: PassState = { after: 0, pass: 0, finishedAtMs: 0 };

function isPassState(value: unknown): value is PassState {
  const state = value as PassState | null;
  return typeof state?.after === 'number' && typeof state.finishedAtMs === 'number';
}

export interface TextRecordOptions {
  readonly windowRows?: number;
  readonly budgetMs?: number;
  readonly now?: () => number;
}

interface Replacer {
  readonly database: DatabaseSync;
  readonly sql: Statements;
  readonly write: (cluster: VacancyCluster) => void;
}

/** Переносит карточку склейки на живую вакансию с самым полным текстом. */
function retarget({ database, sql, write }: Replacer, clusterId: string): boolean {
  const row = sql.cluster.get(clusterId) as { json: string } | undefined;
  const cluster = row ? parsed<VacancyCluster>(row.json) : undefined;
  if (!cluster || cluster.status !== 'active') return false;
  const current = textRecordIdOf(cluster);
  if (sql.live.get(current)) return false;
  const title = cluster.canonicalTitle;
  const best = liveMembers(sql, cluster, current).reduce<UnifiedVacancy | undefined>(
    (chosen, next) => (!chosen || richness(next, title) > richness(chosen, title) ? next : chosen),
    undefined,
  );
  if (!best) return false;
  write(withTextRecord(cluster, best));
  const texts = { full: best.fullDescription ?? null, short: best.description ?? null };
  if (entryHasFullText({ title, summary: '', ...texts })) {
    unhideCatalogText(database, cluster.id.slice(CLUSTER_PREFIX.length));
  }
  return true;
}

/** Названные триггерами — первыми: замена после снятия не ждёт круга. */
function drainDirty(
  replacer: Replacer,
  spent: () => boolean,
): { checked: number; replaced: number } {
  const { sql } = replacer;
  let checked = 0;
  let replaced = 0;
  for (const { id } of sql.dirty.all() as { id: string }[]) {
    if (checked > 0 && spent()) break;
    // Отметка уходит до разбора: сбой на одной склейке не держит очередь, круг найдёт её снова.
    sql.done.run(id);
    checked += 1;
    try {
      if (retarget(replacer, id)) replaced += 1;
    } catch (error) {
      // База занята — не сбой склейки: замена не ждёт суточного круга.
      if (isSqliteBusy(error)) sql.again.run(id);
      throw error;
    }
  }
  return { checked, replaced };
}

/** Окно каталога: то, что сняли до появления триггеров. */
function sweep(
  replacer: Replacer,
  saved: ReturnType<typeof createPassCursor<PassState>>,
  windowRows: number,
  spent: () => boolean,
): TextRecordTally {
  const state = saved.load() ?? START;
  if (state.after === 0 && Date.now() - state.finishedAtMs < BETWEEN_PASSES_MS) {
    return { checked: 0, replaced: 0, passFinished: false };
  }
  const rows = replacer.sql.window.all(state.after, windowRows) as unknown as {
    rowid: number;
    id: string;
    live: number;
  }[];
  let after = state.after;
  let checked = 0;
  let replaced = 0;
  const finished = () => rows.length < windowRows && checked === rows.length;
  try {
    for (const row of rows) {
      if (checked > 0 && spent()) break;
      after = row.rowid;
      checked += 1;
      if (!row.live && retarget(replacer, row.id)) replaced += 1;
    }
  } finally {
    saved.save(
      finished()
        ? { after: 0, pass: state.pass + 1, finishedAtMs: Date.now() }
        : { ...state, after },
    );
  }
  return { checked, replaced, passFinished: finished() };
}

/** `write` — запись склейки и её карточки без смены адреса (`retargetClusterText` пула). */
export function createCatalogTextRecords(
  database: DatabaseSync,
  write: (cluster: VacancyCluster) => void,
  options: TextRecordOptions = {},
) {
  const windowRows = options.windowRows ?? WINDOW_ROWS;
  const budgetMs = options.budgetMs ?? STEP_BUDGET_MS;
  const now = options.now ?? (() => performance.now());
  registerPoolText(database);
  database.exec(CATALOG_TEXT_RECORD_SCHEMA);
  const saved = createPassCursor<PassState>(database, {
    name: 'catalog-text-record',
    version: '1',
    accepts: isPassState,
  });
  const replacer: Replacer = { database, sql: prepare(database), write };

  return {
    step(): TextRecordTally {
      const startedAt = now();
      const spent = () => now() - startedAt >= budgetMs;
      const named = drainDirty(replacer, spent);
      const swept = sweep(replacer, saved, windowRows, spent);
      return {
        checked: named.checked + swept.checked,
        replaced: named.replaced + swept.replaced,
        passFinished: swept.passFinished,
      };
    },
  };
}

const BETWEEN_STEPS_MS = 3_000;
const AFTER_FAILURE_MS = 60_000;
/** Обслуживание перезапускается каждой выкаткой: первый шаг не откладывается надолго. */
const FIRST_STEP_MS = 90_000;
const WAITING_MS = 60_000;
const REPORT_EVERY_REPLACED = 500;

export function scheduleCatalogTextRecords(
  database: DatabaseSync,
  write: (cluster: VacancyCluster) => void,
  log: {
    info(context: Record<string, unknown>, message: string): void;
    error(context: Record<string, unknown>, message: string): void;
  },
): void {
  const records = createCatalogTextRecords(database, write);
  const walOpen = createWalGate();
  const loopFree = createLoopGate();
  let replaced = 0;
  let reported = 0;
  const run = (): void => {
    let delay = BETWEEN_STEPS_MS;
    try {
      const wal = readDiskCapacity(database.location() ?? undefined)?.walSizeMb ?? 0;
      if (!walOpen(wal)) {
        delay = WAITING_MS;
      } else if (loopFree()) {
        const tally = records.step();
        replaced += tally.replaced;
        if (tally.passFinished || replaced - reported >= REPORT_EVERY_REPLACED) {
          reported = replaced;
          log.info({ replaced, passFinished: tally.passFinished }, 'catalog-text-record-progress');
        }
      }
    } catch (error: unknown) {
      log.error({ errorName: (error as Error).name }, 'catalog-text-record-failed');
      delay = AFTER_FAILURE_MS;
    }
    setTimeout(run, delay).unref();
  };
  setTimeout(run, FIRST_STEP_MS).unref();
}
