/**
 * B891 22.12: карточка склейки берёт текст и ссылку у вакансии, по которой склейка заведена. Когда
 * её сняли или удалили, а другая вакансия склейки жива, на странице оставался обрывок снятой
 * (около 61 тысячи открытых карточек). Здесь карточка переезжает на живую вакансию с самым полным
 * текстом; адрес и место в списках не меняются. Когда сняты все вакансии склейки, она только
 * отмечается: закрывает `deadCardCloser.ts`, спросив страницы (у записей, вычищенных до защиты
 * чистки, снятие бывало ложным).
 *
 * Новые снятия называют триггеры пула, уже случившиеся находит круг по каталогу. Карточки первых
 * страниц списков встают в ту же срочную очередь раз в 10 минут: их видит человек.
 *
 * Выжимка пишется при сведении; если текст записи пришёл позже, карточка остаётся без неё. Такую
 * переписывает сразу приход текста (`clustersWithArrivedExcerpt`), а прежние у Oracle берёт круг.
 */
import type { DatabaseSync } from 'node:sqlite';
import type { UnifiedVacancy, VacancyCluster } from '../domain/unifiedVacancy';
import { isSqliteBusy } from '../data/sqliteBusyRetry';
import { createPassCursor } from '../maintenance/passCursor';
import { HEAD_WINDOWS, MAIN_PLACES, PLACE_ROWS } from './catalogFirstWindowMarks';
import { meaningfulText } from './catalogMarkdown';
import { entryHasFullText, unhideCatalogText } from './catalogTextHidden';
import { expireClusterSources } from './clusterExpiry';
import { readDiskCapacity } from './diskCapacity';
import { createLoopGate } from './loopGate';
import { confirmsLiveness } from './poolLiveness';
import { poolPayload, registerPoolText } from './poolText';
import { compareWork, sameWorkMode, triplesOf, type SameWorkMode } from './sameWork';
import { createWalGate } from './textFillGuard';
import { sourceMemberKey } from './vacancyDeduplicator';
import { notClosed } from './closedCards';
import { titleCore } from './vacancyTitleCore';

const CLUSTER_PREFIX = 'cluster-';
/** Окно чтения круга: 500 строк читались 85 мс из 150, а разбирались в среднем 42 (замер 23.12). */
const WINDOW_ROWS = 150;
const DIRTY_ROWS = 100;
/** Столько живых участников читается из пула: у крупных сетей в склейке тысячи записей. */
const CANDIDATES = 40;
const SUMMARY_CHARS = 300;
/** Короче — обрывок из списка площадки; тогда выжимка берётся из полного описания. */
const SNIPPET_CHARS = 150;
const STEP_BUDGET_MS = 150;
/** Как часто первые страницы списков встают в срочную очередь заново. */
const HEAD_EVERY_MS = 10 * 60_000;
/** Снятия называют триггеры; круг по каталогу нужен только тому, что было до них. */
const BETWEEN_PASSES_MS = 24 * 60 * 60_000;

/** Склейки записи: заведённая по ней и все, где она участник. */
const markGone = `
  INSERT OR IGNORE INTO catalog_text_record_dirty (cluster_id)
    SELECT id FROM vacancy_clusters WHERE id = 'cluster-' || OLD.id;
  INSERT OR IGNORE INTO catalog_text_record_dirty (cluster_id)
    SELECT cluster_id FROM vacancy_cluster_keys WHERE kind = 'member' AND key = OLD.id;`;

/**
 * Где круг заполняет пустую выжимку у живой записи. Пустых по всем площадкам сотни тысяч
 * (замер 23.12: 404 тысячи, из них hh.ru 307), переписывать их разом — отдельное решение.
 */
const EXCERPT_SWEEP = `e.summary = '' AND (e.cluster_id GLOB 'cluster-ats-oracle*'
  OR e.cluster_id GLOB 'cluster-src-fh-oracle*')`;

export const CATALOG_TEXT_RECORD_SCHEMA = `
CREATE TABLE IF NOT EXISTS catalog_text_record_dirty (
  cluster_id TEXT PRIMARY KEY
) STRICT, WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS catalog_dead_card (
  cluster_id TEXT PRIMARY KEY,
  checked_ms INTEGER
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
    cluster: database.prepare(
      `SELECT cluster_json AS json FROM vacancy_clusters c WHERE id = ? AND ${notClosed('c.id')}`,
    ),
    live: database.prepare(
      'SELECT 1 FROM vacancy_pool_index WHERE id = ? AND expired = 0 AND is_active = 1',
    ),
    liveOf: database.prepare(
      `SELECT i.id AS id FROM json_each(?) k CROSS JOIN vacancy_pool_index i ON i.id = k.value
        WHERE i.expired = 0 AND i.is_active = 1 LIMIT ${CANDIDATES}`,
    ),
    payload: database.prepare(`SELECT ${poolPayload()} AS payload FROM vacancy_pool WHERE id = ?`),
    bare: database.prepare(`SELECT 1 FROM catalog_entries WHERE cluster_id = ? AND summary = ''`),
    dirty: database.prepare(
      `SELECT cluster_id AS id FROM catalog_text_record_dirty LIMIT ${DIRTY_ROWS}`,
    ),
    done: database.prepare('DELETE FROM catalog_text_record_dirty WHERE cluster_id = ?'),
    nominate: database.prepare('INSERT OR IGNORE INTO catalog_dead_card (cluster_id) VALUES (?)'),
    again: database.prepare(
      'INSERT OR IGNORE INTO catalog_text_record_dirty (cluster_id) VALUES (?)',
    ),
    waiting: database.prepare('SELECT 1 FROM catalog_text_record_dirty LIMIT 1'),
    goneOf: database.prepare(
      `SELECT k.value AS id, i.source_id AS source, i.observed_ms AS seen, p.expired_at AS at
         FROM json_each(?) k
         LEFT JOIN vacancy_pool_index i ON i.id = k.value
         LEFT JOIN vacancy_pool p ON p.id = i.id
        WHERE i.expired = 1 OR EXISTS (SELECT 1 FROM vacancy_pool_gone g WHERE g.id = k.value)`,
    ),
    window: database.prepare(
      `SELECT e.rowid AS rowid, e.cluster_id AS id, i.id IS NOT NULL AS live,
              ${EXCERPT_SWEEP} AS bare
         FROM catalog_entries e NOT INDEXED
         LEFT JOIN vacancy_pool_index i ON i.id = substr(e.cluster_id, ${CLUSTER_PREFIX.length + 1})
          AND i.expired = 0 AND i.is_active = 1
        WHERE e.rowid > ? AND e.status = 'active' AND e.path <> ''
        ORDER BY e.rowid LIMIT ?`,
    ),
  };
}

type Statements = ReturnType<typeof prepare>;

/** Окно списка: карточки на снятой записи — в срочную очередь. Одно окно за шаг. */
function prepareHeadWindows(database: DatabaseSync): (() => unknown)[] {
  const queue = (where: string, rows: number) =>
    database.prepare(
      `INSERT OR IGNORE INTO catalog_text_record_dirty (cluster_id)
         SELECT h.id FROM (
           SELECT cluster_id AS id FROM catalog_entries
            WHERE status = 'active' AND path <> '' AND ${where}
            ORDER BY published_ms DESC LIMIT ${rows}) h
          WHERE NOT EXISTS (
            SELECT 1 FROM vacancy_pool_index i
             WHERE i.id = substr(h.id, ${CLUSTER_PREFIX.length + 1})
               AND i.expired = 0 AND i.is_active = 1)`,
    );
  const place = queue('place_slug = ?', PLACE_ROWS);
  return [
    ...HEAD_WINDOWS.map(({ where, rows }) => {
      const window = queue(where, rows);
      return () => window.run();
    }),
    ...MAIN_PLACES.map((slug) => () => place.run(slug)),
  ];
}

/** Круг по окнам с паузой между кругами; после перезапуска начинается сразу и сверху. */
function headQueue(windows: readonly (() => unknown)[], now: () => number): () => void {
  let next = 0;
  let finishedAt: number | undefined;
  return () => {
    if (next === 0 && finishedAt !== undefined && now() - finishedAt < HEAD_EVERY_MS) return;
    windows[next]!();
    next = (next + 1) % windows.length;
    if (next === 0) finishedAt = now();
  };
}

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

interface GoneMember {
  readonly id: string;
  readonly source: string | null;
  readonly seen: number | null;
  readonly at: string | null;
}

/** Официальная лента показывала запись после снятия: такое снятие не подтверждено. */
const listedAfterExpiry = ({ source, seen, at }: GoneMember): boolean =>
  source !== null &&
  seen !== null &&
  at !== null &&
  confirmsLiveness(source) &&
  seen > Date.parse(at);

/** Все участники сняты или вычищены. Участник без записи в пуле — не доказательство снятия. */
function everyMemberGone(sql: Statements, cluster: VacancyCluster): boolean {
  const ids = [cluster.id.slice(CLUSTER_PREFIX.length), ...cluster.sources.map(sourceMemberKey)];
  const rows = sql.goneOf.all(JSON.stringify(ids.filter(Boolean))) as unknown as GoneMember[];
  const gone = rows.filter((row) => !listedAfterExpiry(row)).map((row) => row.id);
  return expireClusterSources(cluster, new Set(gone)).status === 'archived';
}

function activeCluster(sql: Statements, clusterId: string): VacancyCluster | undefined {
  const row = sql.cluster.get(clusterId) as { json: string } | undefined;
  const cluster = row ? parsed<VacancyCluster>(row.json) : undefined;
  return cluster?.status === 'active' ? cluster : undefined;
}

/** Открытая склейка без единой живой вакансии, где сняты все. */
export function deadClusterReader(
  database: DatabaseSync,
): (clusterId: string) => VacancyCluster | undefined {
  registerPoolText(database);
  database.exec(CATALOG_TEXT_RECORD_SCHEMA);
  const sql = prepare(database);
  return (clusterId) => {
    const cluster = activeCluster(sql, clusterId);
    if (!cluster) return undefined;
    const current = textRecordIdOf(cluster);
    if (sql.live.get(current) || liveMembers(sql, cluster, current).length > 0) return undefined;
    return everyMemberGone(sql, cluster) ? cluster : undefined;
  };
}

export interface TextRecordTally {
  /** Карточки, разобранные из очереди и пройденные кругом. */
  readonly checked: number;
  /** Из них пройдено кругом по каталогу. */
  readonly swept: number;
  /** Круг не окончен или очередь не пуста: следующей доле есть что делать. */
  readonly more: boolean;
  readonly replaced: number;
  /** Склейки, отмеченные на закрытие. */
  readonly dead: number;
  /** Сколько заняли замены этого шага и самая долгая из них. */
  readonly replaceMs: number;
  readonly maxReplaceMs: number;
  readonly passFinished: boolean;
}

interface SweepRow {
  readonly rowid: number;
  readonly id: string;
  readonly live: number;
  readonly bare: number;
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
  /** B988: `on` — замену сначала ищут среди записей о той же работе; `count` — только счёт. */
  readonly sameWork?: SameWorkMode;
}

/** Пул: запись карточки без смены адреса и удаление склейки вместе с карточкой. */
export interface CardWriter {
  retargetClusterText(cluster: VacancyCluster): void;
  deleteCluster(clusterId: string): void;
}

interface Replacer {
  readonly database: DatabaseSync;
  readonly sql: Statements;
  readonly writer: CardWriter;
  readonly now: () => number;
  /** Длительности замен текущего шага. */
  readonly times: number[];
  readonly sameWork: SameWorkMode;
  readonly noteReplacement: (kind: ReplacementKind) => void;
}

/** Что стало со снятой записью карточки: та же работа, другая вместо неё или сверить нечем. */
type ReplacementKind = 'own_work' | 'other_work' | 'no_text';
const REPLACEMENTS_PER_LINE = 200;

function replacementCounter(mode: SameWorkMode): (kind: ReplacementKind) => void {
  let counts = { own_work: 0, other_work: 0, no_text: 0 };
  return (kind) => {
    counts = { ...counts, [kind]: counts[kind] + 1 };
    if (counts.own_work + counts.other_work + counts.no_text < REPLACEMENTS_PER_LINE) return;
    console.info(JSON.stringify({ event: 'same_work_replacements', mode, ...counts }));
    counts = { own_work: 0, other_work: 0, no_text: 0 };
  };
}

/**
 * B988: живые записи о той же работе, что и снятая. Их нет или режим не `on` — выбор прежний: карточка
 * с несколькими работами разводится отдельно (B752).
 */
function ownWorkFirst(
  { sql, sameWork, noteReplacement }: Replacer,
  members: UnifiedVacancy[],
  goneId: string,
): UnifiedVacancy[] {
  if (sameWork === 'off' || members.length === 0) return members;
  const row = sql.payload.get(goneId) as { payload: string } | undefined;
  const gone = row ? parsed<UnifiedVacancy>(row.payload) : undefined;
  const goneText = triplesOf(gone);
  if (!gone || !goneText) {
    noteReplacement('no_text');
    return members;
  }
  const work = {
    title: gone.title,
    core: titleCore(gone.title, gone.location),
    triples: () => goneText,
  };
  const own = members.filter(
    (record) =>
      compareWork(work, {
        title: record.title,
        core: titleCore(record.title, record.location),
        triples: () => triplesOf(record),
      }) === 'same',
  );
  noteReplacement(own.length > 0 ? 'own_work' : 'other_work');
  return sameWork === 'on' && own.length > 0 ? own : members;
}

type Outcome = 'replaced' | 'dead' | 'kept';

/** Склейка с выжимкой из строки пула; ничего, если в записи нет текста. */
function withExcerpt(cluster: VacancyCluster, row: unknown): VacancyCluster | undefined {
  const record = row ? parsed<UnifiedVacancy>((row as { payload: string }).payload) : undefined;
  const excerpt = record ? excerptOf(record) : '';
  return excerpt.trim() ? { ...cluster, descriptionSummary: excerpt } : undefined;
}

/**
 * Карточки без выжимки, чей показанный текст только что пришёл, — уже с выжимкой. Пишутся сразу:
 * приход текста чаще, чем разбирается срочная очередь (23.12: +70 склеек в минуту при разборе 25),
 * и через неё замены снятых и круг по каталогу вставали.
 */
export function clustersWithArrivedExcerpt(
  database: DatabaseSync,
  poolId: string,
): VacancyCluster[] {
  registerPoolText(database);
  const bare = database
    .prepare(
      `SELECT c.cluster_json AS json
         FROM (SELECT 'cluster-' || ?1 AS id
               UNION SELECT cluster_id FROM vacancy_cluster_keys WHERE kind = 'member' AND key = ?1) k
        CROSS JOIN catalog_entries e ON e.cluster_id = k.id AND e.summary = ''
        CROSS JOIN vacancy_clusters c ON c.id = k.id AND ${notClosed('c.id')}`,
    )
    .all(poolId) as { json: string }[];
  return bare.flatMap(({ json }) => {
    const cluster = parsed<VacancyCluster>(json);
    if (cluster?.status !== 'active') return [];
    const recordId = textRecordIdOf(cluster);
    const row = database
      .prepare(
        `SELECT ${poolPayload()} AS payload FROM vacancy_pool
          WHERE id = ?1 AND EXISTS (SELECT 1 FROM vacancy_pool_index
                                     WHERE id = ?1 AND expired = 0 AND is_active = 1)`,
      )
      .get(recordId);
    return withExcerpt(cluster, row) ?? [];
  });
}

/** Карточка без выжимки берёт её из своей же записи; остальное в склейке не меняется. */
function fillExcerpt(
  { sql, writer }: Replacer,
  cluster: VacancyCluster,
  recordId: string,
): Outcome {
  if (!sql.bare.get(cluster.id)) return 'kept';
  const filled = withExcerpt(cluster, sql.payload.get(recordId));
  if (!filled) return 'kept';
  writer.retargetClusterText(filled);
  return 'replaced';
}

/** Переносит карточку склейки на живую вакансию с самым полным текстом или отмечает на закрытие. */
function retarget(replacer: Replacer, clusterId: string): Outcome {
  const { database, sql, writer } = replacer;
  const cluster = activeCluster(sql, clusterId);
  if (!cluster) return 'kept';
  const current = textRecordIdOf(cluster);
  if (sql.live.get(current)) return fillExcerpt(replacer, cluster, current);
  const title = cluster.canonicalTitle;
  const members = ownWorkFirst(replacer, liveMembers(sql, cluster, current), current);
  const best = members.reduce<UnifiedVacancy | undefined>(
    (chosen, next) => (!chosen || richness(next, title) > richness(chosen, title) ? next : chosen),
    undefined,
  );
  if (!best) {
    if (!everyMemberGone(sql, cluster)) return 'kept';
    // Уже отмеченная второй раз не считается.
    return sql.nominate.run(cluster.id).changes > 0 ? 'dead' : 'kept';
  }
  writer.retargetClusterText(withTextRecord(cluster, best));
  const texts = { full: best.fullDescription ?? null, short: best.description ?? null };
  if (entryHasFullText({ title, summary: '', ...texts })) {
    unhideCatalogText(database, cluster.id.slice(CLUSTER_PREFIX.length));
  }
  return 'replaced';
}

function timed(replacer: Replacer, clusterId: string): Outcome {
  const startedAt = replacer.now();
  const outcome = retarget(replacer, clusterId);
  if (outcome === 'replaced') replacer.times.push(replacer.now() - startedAt);
  return outcome;
}

/** Названные триггерами — первыми: замена после снятия не ждёт окончания круга. */
function drainDirty(
  replacer: Replacer,
  spent: () => boolean,
): Pick<TextRecordTally, 'checked' | 'replaced' | 'dead'> {
  const { sql } = replacer;
  const done = { kept: 0, replaced: 0, dead: 0 };
  let checked = 0;
  for (const { id } of sql.dirty.all() as { id: string }[]) {
    if (checked > 0 && spent()) break;
    // Отметка уходит до разбора: сбой на одной склейке не держит очередь, круг найдёт её снова.
    sql.done.run(id);
    checked += 1;
    try {
      done[timed(replacer, id)] += 1;
    } catch (error) {
      // База занята — не сбой склейки: замена не ждёт суточного круга.
      if (isSqliteBusy(error)) sql.again.run(id);
      throw error;
    }
  }
  return { checked, replaced: done.replaced, dead: done.dead };
}

/** Окна каталога, пока есть время: то, что сняли до появления триггеров. */
function sweep(
  replacer: Replacer,
  saved: ReturnType<typeof createPassCursor<PassState>>,
  windowRows: number,
  spent: () => boolean,
): Pick<TextRecordTally, 'checked' | 'replaced' | 'dead' | 'passFinished' | 'more'> {
  const state = saved.load() ?? START;
  if (state.after === 0 && Date.now() - state.finishedAtMs < BETWEEN_PASSES_MS) {
    return { checked: 0, replaced: 0, dead: 0, passFinished: false, more: false };
  }
  let after = state.after;
  let checked = 0;
  let finished = false;
  const done = { kept: 0, replaced: 0, dead: 0 };
  try {
    do {
      const rows = replacer.sql.window.all(after, windowRows) as unknown as SweepRow[];
      let read = 0;
      for (const row of rows) {
        if (checked > 0 && spent()) break;
        after = row.rowid;
        checked += 1;
        read += 1;
        if (!row.live || row.bare) done[timed(replacer, row.id)] += 1;
      }
      finished = rows.length < windowRows && read === rows.length;
    } while (!finished && !spent());
  } finally {
    saved.save(
      finished ? { after: 0, pass: state.pass + 1, finishedAtMs: Date.now() } : { ...state, after },
    );
  }
  const { replaced, dead } = done;
  return { checked, replaced, dead, passFinished: finished, more: !finished };
}

export function createCatalogTextRecords(
  database: DatabaseSync,
  writer: CardWriter,
  options: TextRecordOptions = {},
) {
  const windowRows = options.windowRows ?? WINDOW_ROWS;
  const budgetMs = options.budgetMs ?? STEP_BUDGET_MS;
  const now = options.now ?? (() => performance.now());
  registerPoolText(database);
  database.exec(CATALOG_TEXT_RECORD_SCHEMA);
  const saved = createPassCursor<PassState>(database, {
    name: 'catalog-text-record',
    // 3: круг идёт заново — отметка склеек без единой живой вакансии.
    // 4: круг берёт и карточки без выжимки.
    version: '4',
    accepts: isPassState,
  });
  const times: number[] = [];
  const sameWork = options.sameWork ?? 'off';
  const replacer: Replacer = {
    database,
    sql: prepare(database),
    writer,
    now,
    times,
    sameWork,
    noteReplacement: replacementCounter(sameWork),
  };
  const queueHead = headQueue(prepareHeadWindows(database), now);

  return {
    step(): TextRecordTally {
      times.length = 0;
      const startedAt = now();
      const spentAfter = (ms: number) => () => now() - startedAt >= ms;
      const spent = spentAfter(budgetMs);
      queueHead();
      // Очереди — половина шага, кругу — остальное; время, не занятое одним, достаётся другому.
      // Без этого при непустой очереди круг брал по карточке за шаг.
      const named = drainDirty(replacer, spentAfter(budgetMs / 2));
      const swept = sweep(replacer, saved, windowRows, spent);
      const rest = spent() ? undefined : drainDirty(replacer, spent);
      return {
        checked: named.checked + swept.checked + (rest?.checked ?? 0),
        swept: swept.checked,
        more: swept.more || replacer.sql.waiting.get() !== undefined,
        replaced: named.replaced + swept.replaced + (rest?.replaced ?? 0),
        dead: named.dead + swept.dead + (rest?.dead ?? 0),
        replaceMs: times.reduce((sum, ms) => sum + ms, 0),
        maxReplaceMs: Math.max(0, ...times),
        passFinished: swept.passFinished,
      };
    },
  };
}

const BETWEEN_STEPS_MS = 3_000;
/**
 * Шаг — несколько долей по 150 мс: цикл обслуживания занят, и шаг идёт раз в 20 с (замер 23.12:
 * 2,6 тыс. карточек в час). Между долями цикл отдаётся, ворота проверяются заново.
 */
const SLICES_PER_STEP = 6;
const BETWEEN_SLICES_MS = 50;
const AFTER_FAILURE_MS = 60_000;
/** Обслуживание перезапускается каждой выкаткой: первый шаг не откладывается надолго. */
const FIRST_STEP_MS = 90_000;
const WAITING_MS = 60_000;
const REPORT_EVERY_MS = 30 * 60_000;

interface InfoLog {
  info(context: Record<string, unknown>, message: string): void;
}

/** Строка в журнале раз в полчаса и при остановке: замены видны и между перезапусками. */
export function createTextRecordReport(log: InfoLog, now: () => number = Date.now) {
  const total = {
    checked: 0,
    swept: 0,
    slices: 0,
    replaced: 0,
    dead: 0,
    replaceMs: 0,
    maxReplaceMs: 0,
  };
  let writtenAt = now();
  const write = (passFinished: boolean): void => {
    writtenAt = now();
    const { checked, swept, slices, replaced, dead, replaceMs, maxReplaceMs } = total;
    log.info(
      {
        checked,
        swept,
        slices,
        replaced,
        dead,
        msPerReplaced: replaced > 0 ? Math.round(replaceMs / replaced) : 0,
        maxReplaceMs: Math.round(maxReplaceMs),
        passFinished,
      },
      'catalog-text-record-progress',
    );
  };
  return {
    add(tally: TextRecordTally): void {
      total.checked += tally.checked;
      total.swept += tally.swept;
      total.slices += 1;
      total.replaced += tally.replaced;
      total.dead += tally.dead;
      total.replaceMs += tally.replaceMs;
      total.maxReplaceMs = Math.max(total.maxReplaceMs, tally.maxReplaceMs);
      if (tally.passFinished || now() - writtenAt >= REPORT_EVERY_MS) write(tally.passFinished);
    },
    flush: (): void => write(false),
  };
}

export interface TextRecordScheduleOptions {
  readonly records?: { step(): TextRecordTally };
  readonly walOpen?: () => boolean;
  readonly loopFree?: () => boolean;
}

function walGateOf(database: DatabaseSync): () => boolean {
  const gate = createWalGate();
  return () => gate(readDiskCapacity(database.location() ?? undefined)?.walSizeMb ?? 0);
}

/** Возвращает остановку: последняя строка журнала пишется до закрытия баз. */
export function scheduleCatalogTextRecords(
  database: DatabaseSync,
  writer: CardWriter,
  log: InfoLog & { error(context: Record<string, unknown>, message: string): void },
  options: TextRecordScheduleOptions = {},
): () => void {
  const sameWork = sameWorkMode(process.env.OPENQAREER_SAME_WORK);
  const records = options.records ?? createCatalogTextRecords(database, writer, { sameWork });
  const walOpen = options.walOpen ?? walGateOf(database);
  let ownBusyMs = 0;
  const loopFree = options.loopFree ?? createLoopGate({ ownBusyMs: () => ownBusyMs });
  const report = createTextRecordReport(log);
  let timer: NodeJS.Timeout;
  let slice = 0;
  const work = (): TextRecordTally => {
    const startedAt = performance.now();
    try {
      return records.step();
    } finally {
      ownBusyMs += performance.now() - startedAt;
    }
  };
  /** Одна доля; возвращает паузу до следующей. Цепочка таймеров одна: двух шагов сразу нет. */
  const next = (): number => {
    if (!walOpen()) return WAITING_MS;
    if (!loopFree()) return BETWEEN_STEPS_MS;
    const tally = work();
    report.add(tally);
    slice += 1;
    return tally.more && slice < SLICES_PER_STEP ? BETWEEN_SLICES_MS : BETWEEN_STEPS_MS;
  };
  const run = (): void => {
    let delay = AFTER_FAILURE_MS;
    try {
      delay = next();
    } catch (error: unknown) {
      log.error({ errorName: (error as Error).name }, 'catalog-text-record-failed');
    }
    if (delay !== BETWEEN_SLICES_MS) slice = 0;
    timer = setTimeout(run, delay).unref();
  };
  timer = setTimeout(run, FIRST_STEP_MS).unref();
  return () => {
    clearTimeout(timer);
    report.flush();
  };
}
