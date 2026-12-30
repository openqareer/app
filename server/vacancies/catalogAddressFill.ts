/**
 * B897: открытые вакансии с текстом, у которых нет строки каталога (раньше их название не
 * складывалось в английский слаг, и карточку удаляли). Теперь адрес есть у каждой (см.
 * `shared/vacancyFallbackSlug`), а этот проход дозаполняет уже накопленные.
 *
 * Малыми окнами по rowid кластеров, курсор в `maintenance_cursors` (переживает перезапуск). Пишет
 * только открытые вакансии (строка в `vacancy_pool_index`, не истекла) с текстом — тогда B891
 * (`catalog_text_hidden`) их не скроет. `first_seen` берёт из `firstObservedAt` кластера: «новые за
 * сутки» (B890) считает только вакансии, которые и правда появились за сутки.
 */
import type { DatabaseSync } from 'node:sqlite';
import type { VacancyCluster } from '../domain/unifiedVacancy';
import { createPassCursor, type PassCursor } from '../maintenance/passCursor';
import { entryHasText } from './catalogTextHidden';
import {
  ensureCatalogFirstSeen,
  prepareCatalogProjectionStatements,
  writeCatalogEntry,
} from './catalogEntryWriter';
import { catalogEntryRowOfCluster } from './vacancyCatalogProjection';
import { poolPayload, registerPoolText } from './poolText';
import { ensureTextCheckMarks, markSigSql, prepareMarkWriter } from './textCheckMarks';
import { TEXT_NEED_TABLE } from './textNeedQueue';
import { notClosed } from './closedCards';

const POOL_ID_FROM = 'cluster-'.length + 1;
/** Ширина окна по rowid кластеров; строк с записью в нём не больше этого числа. */
export const ADDRESS_FILL_WINDOW = 1_000;
/**
 * Сколько миллисекунд шаг крутит окна подряд. Окно в начале пула даёт 30–90 записей за 50–150 мс, а
 * тик таймера в процессе обслуживания приходит раз в минуту (простои цикла событий по 1–3 минуты):
 * по одному окну на тик круг по 3,9 млн строк шёл бы дольше двух суток (B897, замер 21.12).
 */
export const ADDRESS_FILL_STEP_BUDGET_MS = 400;
/** B901: следующий круг не раньше чем через 6 часов после конца прошлого, и после перезапуска. */
export const ADDRESS_FILL_REST_MS = 6 * 3_600_000;

export interface AddressFillState {
  readonly after: number;
  readonly scanned: number;
  readonly written: number;
  readonly noText: number;
  readonly noEntry: number;
  readonly pass: number;
  /** Когда кончился прошлый круг; есть только между кругами. */
  readonly finishedAt?: number;
}

export interface AddressFillTally extends AddressFillState {
  readonly passFinished: boolean;
  /** Круг отдыхает: сколько миллисекунд до следующего. */
  readonly restingMs?: number;
}

const START: AddressFillState = {
  after: 0,
  scanned: 0,
  written: 0,
  noText: 0,
  noEntry: 0,
  pass: 0,
};

function isState(value: unknown): value is AddressFillState {
  const state = value as AddressFillState | null;
  return (
    typeof state?.after === 'number' &&
    typeof state.written === 'number' &&
    typeof state.noText === 'number' &&
    typeof state.noEntry === 'number'
  );
}

interface FillRow {
  readonly cluster_json: string;
  readonly id: string;
  readonly poolId: string;
  readonly sig: string;
}

function parseCluster(json: string): VacancyCluster | null {
  try {
    return JSON.parse(json) as VacancyCluster;
  } catch {
    return null;
  }
}

const SIG_SQL = `coalesce(${markSigSql('address', 'p')}, '') || ':' || length(c.cluster_json)`;

function prepareFill(database: DatabaseSync) {
  return {
    statements: prepareCatalogProjectionStatements(database),
    maxRowid: database.prepare('SELECT coalesce(max(rowid), 0) AS m FROM vacancy_clusters'),
    // Очередь «текст нужен» и отметки прошлых кругов отсекают строки без распаковки (B901).
    rows: database.prepare(
      `SELECT c.cluster_json AS cluster_json, c.id AS id, i.id AS poolId, ${SIG_SQL} AS sig
         FROM vacancy_clusters c
         JOIN vacancy_pool_index i ON i.id = substr(c.id, ${POOL_ID_FROM}) AND i.expired = 0 AND i.is_active = 1
         LEFT JOIN vacancy_pool p ON p.id = i.id
        WHERE c.rowid > ? AND c.rowid <= ? AND ${notClosed('c.id')}
          AND NOT EXISTS (SELECT 1 FROM catalog_entries e WHERE e.cluster_id = c.id)
          AND NOT EXISTS (SELECT 1 FROM vacancy_text_need n WHERE n.id = i.id)
          AND NOT EXISTS (SELECT 1 FROM vacancy_text_check_mark m
                           WHERE m.scope = 'address' AND m.id = c.id AND m.sig = ${SIG_SQL})`,
    ),
    payload: database.prepare(
      `SELECT ${poolPayload('p')} AS payload FROM vacancy_pool p WHERE p.id = ?`,
    ),
    mark: prepareMarkWriter(database, 'address'),
    firstSeen: database.prepare(
      'INSERT OR IGNORE INTO catalog_first_seen (cluster_id, first_seen_ms) VALUES (?, ?)',
    ),
    forget: database.prepare('DELETE FROM catalog_first_seen WHERE cluster_id = ?'),
    exists: database.prepare('SELECT 1 FROM catalog_entries WHERE cluster_id = ?'),
  };
}

type Prepared = ReturnType<typeof prepareFill>;
type Outcome = 'written' | 'noText' | 'noEntry';

/** Заголовка и выжимки кластера хватает без чтения пула; иначе текст распаковывается один раз. */
function hasText(prepared: Prepared, cluster: VacancyCluster, poolId: string): boolean {
  const card = {
    title: cluster.canonicalTitle ?? '',
    summary: cluster.descriptionSummary ?? '',
  };
  if (entryHasText({ ...card, full: null, short: null })) return true;
  const row = prepared.payload.get(poolId) as { payload: string } | undefined;
  const pool = row ? (JSON.parse(row.payload) as Record<string, unknown>) : {};
  const text = (value: unknown) => (typeof value === 'string' ? value : null);
  return entryHasText({ ...card, full: text(pool.fullDescription), short: text(pool.description) });
}

function fillRow(prepared: Prepared, row: FillRow, dryRun: boolean, now: () => number): Outcome {
  const cluster = parseCluster(row.cluster_json);
  if (!cluster || cluster.status !== 'active') return 'noEntry';
  if (!hasText(prepared, cluster, row.poolId)) return 'noText';
  const entry = catalogEntryRowOfCluster(cluster);
  if (!entry) return 'noEntry';
  if (dryRun) return 'written';
  const observed = Date.parse(entry.publishedAt);
  prepared.firstSeen.run(cluster.id, Number.isFinite(observed) ? Math.min(observed, now()) : now());
  writeCatalogEntry(cluster, prepared.statements, entry);
  if (prepared.exists.get(cluster.id)) return 'written';
  // Ключ занят другой вакансией: строки нет, и строка first_seen не нужна.
  prepared.forget.run(cluster.id);
  return 'noEntry';
}

interface FillContext {
  readonly database: DatabaseSync;
  readonly prepared: Prepared;
  readonly saved: PassCursor<AddressFillState>;
  readonly window: number;
  readonly dryRun: boolean;
  readonly now: () => number;
}

/** Одно окно; в конце круга курсор возвращается к началу — новые кластеры возьмёт следующий круг. */
function fillWindow(ctx: FillContext): AddressFillTally {
  const { database, prepared, saved } = ctx;
  const { finishedAt: _finished, ...state } = saved.load() ?? START;
  const upper = state.after + ctx.window;
  const passFinished = upper >= (prepared.maxRowid.get() as { m: number }).m;
  const found = prepared.rows.all(state.after, upper) as unknown as FillRow[];
  database.exec('BEGIN IMMEDIATE');
  try {
    const counts = { written: 0, noText: 0, noEntry: 0 };
    for (const row of found) {
      const outcome = fillRow(prepared, row, ctx.dryRun, ctx.now);
      counts[outcome] += 1;
      if (outcome !== 'written' && !ctx.dryRun) prepared.mark(row.id, row.sig);
    }
    const tally: AddressFillState = {
      after: upper,
      scanned: state.scanned + found.length,
      written: state.written + counts.written,
      noText: state.noText + counts.noText,
      noEntry: state.noEntry + counts.noEntry,
      pass: state.pass,
    };
    saved.save(passFinished ? { ...START, pass: state.pass + 1, finishedAt: ctx.now() } : tally);
    database.exec('COMMIT');
    return { ...tally, passFinished };
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

/** Отдых между кругами; `null` — пора идти. */
function restingFor(ctx: FillContext): AddressFillTally | null {
  const state = ctx.saved.load();
  if (!state?.finishedAt) return null;
  const restingMs = state.finishedAt + ADDRESS_FILL_REST_MS - ctx.now();
  return restingMs > 0 ? { ...state, passFinished: false, restingMs } : null;
}

export function createCatalogAddressFill(
  database: DatabaseSync,
  options: {
    readonly dryRun?: boolean;
    readonly window?: number;
    readonly now?: () => number;
    /** Шаг берёт следующие окна, пока не истёк бюджет; 0 — ровно одно окно. */
    readonly budgetMs?: number;
    readonly clock?: () => number;
  } = {},
) {
  const { budgetMs = 0, clock = () => performance.now() } = options;
  registerPoolText(database);
  ensureCatalogFirstSeen(database);
  ensureTextCheckMarks(database);
  database.exec(TEXT_NEED_TABLE);
  const ctx: FillContext = {
    database,
    prepared: prepareFill(database),
    saved: createPassCursor(database, {
      name: 'catalog-address-fill',
      version: '1',
      accepts: isState,
    }),
    window: options.window ?? ADDRESS_FILL_WINDOW,
    dryRun: options.dryRun ?? false,
    now: options.now ?? Date.now,
  };
  return {
    /** Окна подряд, пока не кончился бюджет времени или круг; каждое окно — своя транзакция. */
    step(): AddressFillTally {
      const resting = restingFor(ctx);
      if (resting) return resting;
      const startedAt = clock();
      let tally = fillWindow(ctx);
      while (!tally.passFinished && clock() - startedAt < budgetMs) tally = fillWindow(ctx);
      return tally;
    },
  };
}
