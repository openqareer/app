import type { DatabaseSync } from 'node:sqlite';
import { readInWorker } from '../data/readInWorker';

/**
 * B797 — сверка живости верха подборок. Прочитанный текст hh больше не запрашивался, поэтому
 * архивная вакансия оставалась в подборке до конца окна в 30 дней (аудит 25.11: 33 из 113).
 * Список подборки пишет сюда свой верх, воркер обслуживания перечитывает карточки понемногу.
 */
export const SELECTION_LIVENESS_TABLE = `
CREATE TABLE IF NOT EXISTS selection_liveness (
  vacancy_id TEXT PRIMARY KEY,
  rank INTEGER NOT NULL,
  requested_ms INTEGER NOT NULL,
  checked_ms INTEGER NOT NULL DEFAULT 0
) STRICT;
CREATE TABLE IF NOT EXISTS selection_liveness_tried (
  vacancy_id TEXT PRIMARY KEY,
  tried_ms INTEGER NOT NULL
) STRICT;
`;

const HH_ID_PREFIX = 'src-hh-search:';
const HOUR_MS = 60 * 60 * 1_000;
/** Мест подборки в одной полосе очереди: верхняя полоса сверяется раньше нижних. */
const RANK_BAND = 50;
/**
 * Подборка, которая сверяется. Было 200: на проде 09.12 из выборки в 30 вакансий hh две снятые
 * стояли на местах 231 и 250 — ниже сверяемого верха, и пока их не открывали, они жили в подборке.
 */
export const SELECTION_LIVENESS_TOP = 600;
/** B941: из этих мест давно не виденным вне верха отдаётся не больше. */
export const LIVENESS_RESERVE_MAX = 200;
/** Записей в одном запросе: строки верха и остальные записи их склеек. */
const LIVENESS_REQUEST_MAX = SELECTION_LIVENESS_TOP * 5;
/** Строка, записанная недавно, повторно не пишется: чтение списка почти всегда обходится чтением. */
export const LIVENESS_REQUEST_FRESH_MS = 3 * 24 * HOUR_MS;
/** Подборка, которую не открывали дольше, больше не сверяется. */
export const LIVENESS_REQUEST_TTL_MS = 14 * 24 * HOUR_MS;
/**
 * B941: запись, которую площадка не показывала дольше, проверяется вне очереди по местам и при
 * открытии карточки: по возрасту её не скрывают, но и на слово не верят.
 */
export const LONG_UNSEEN_MS = 30 * 24 * HOUR_MS;
/** Одна вакансия перечитывается не чаще. */
export const LIVENESS_RECHECK_MS = 24 * HOUR_MS;
/**
 * Площадка не ответила о вакансии: она не сверена, следующая попытка такта — через сутки. Раз в час
 * 5 % очереди давали 62 % попыток такта (прод 07–08.12).
 */
export const LIVENESS_RETRY_MS = 24 * HOUR_MS;
/** Отказала площадка, а не вакансия: строка уступает очередь и возвращается через час. */
export const LIVENESS_REFUSED_RETRY_MS = HOUR_MS;
/**
 * Карточек hh и столько же с других площадок за такт (раз в минуту) через общий темп загрузчика hh: верх подборки — за 8 минут
 * (по 5 за такт — 40 минут, прод 25.11). Суточный расход держит `LIVENESS_RECHECK_MS`.
 */
export const LIVENESS_PER_TICK = 25;
/** LinkedIn за такт: гостевой бюджет общий с обходом (900 запросов в час, B622). */
export const LINKEDIN_LIVENESS_PER_TICK = 5;

/** Место подборки: id строки первым, затем записи её склейки. */
export type SelectionPlace = readonly string[];

export interface SelectionPlaces {
  readonly top: readonly SelectionPlace[];
  /** B941: давно не виденные ниже гарантированного верха, самые давние первыми. */
  readonly older: readonly SelectionPlace[];
}

interface QueueState {
  readonly id: string;
  readonly rank: number;
  readonly requestedMs: number;
  readonly checkedMs: number;
  /** Последний ответ о записи: сверка или попытка без ответа; 0 — ещё не спрашивали. */
  readonly answeredMs: number;
}

/**
 * `reserved` первых id — место давно не виденных: их ранг отрицательный, они идут впереди верха,
 * а подтверждённую из них такт не спрашивает `LONG_UNSEEN_MS`.
 */
export function requestSelectionLiveness(
  database: DatabaseSync,
  request: readonly string[] | SelectionPlaces,
  nowMs: number,
): void {
  const asked = 'top' in request ? [...request.top, ...request.older].flat() : request;
  if (asked.length === 0) return;
  const known = queueState(database, asked);
  const { ids, reserved } =
    'top' in request
      ? placesToIds(request, known, nowMs)
      : { ids: [...new Set(request)], reserved: 0 };
  const rows = ids
    .slice(0, LIVENESS_REQUEST_MAX)
    .map((id, index) => ({ id, rank: index - reserved }))
    .filter((row) => {
      const state = known.get(row.id);
      if (!state || state.requestedMs < nowMs - LIVENESS_REQUEST_FRESH_MS) return true;
      return row.rank < 0 && state.rank >= 0;
    });
  if (rows.length === 0) return;
  database
    .prepare(
      `INSERT INTO selection_liveness (vacancy_id, rank, requested_ms)
       SELECT json_extract(value, '$.id'), json_extract(value, '$.rank'), ?2 FROM json_each(?1)
        WHERE true
       ON CONFLICT(vacancy_id) DO UPDATE SET
         rank = CASE WHEN excluded.rank < 0 THEN excluded.rank ELSE min(rank, excluded.rank) END,
         requested_ms = excluded.requested_ms`,
    )
    .run(JSON.stringify(rows), nowMs);
}

/** Одно чтение очереди на весь запрос. */
function queueState(
  database: DatabaseSync,
  ids: readonly string[],
): ReadonlyMap<string, QueueState> {
  const rows = database
    .prepare(
      `SELECT q.vacancy_id AS id, q.rank AS rank, q.requested_ms AS requestedMs,
              q.checked_ms AS checkedMs,
              max(q.checked_ms, coalesce(t.tried_ms, 0)) AS answeredMs
         FROM selection_liveness q
         LEFT JOIN selection_liveness_tried t ON t.vacancy_id = q.vacancy_id
        WHERE q.vacancy_id IN (SELECT value FROM json_each(?))`,
    )
    .all(JSON.stringify(ids)) as unknown as QueueState[];
  return new Map(rows.map((row) => [row.id, row]));
}

/**
 * Давно не виденные, не подтверждённые за `LONG_UNSEEN_MS` (ни разу не спрошенные, потом самые
 * давние), занимают до `LIVENESS_RESERVE_MAX` мест; остальные — верх по соответствию.
 */
function placesToIds(
  { top, older }: SelectionPlaces,
  known: ReadonlyMap<string, QueueState>,
  nowMs: number,
): { readonly ids: string[]; readonly reserved: number } {
  const answered = (place: SelectionPlace): number => known.get(place[0]!)?.answeredMs ?? 0;
  const reserve = older
    .filter((place) => (known.get(place[0]!)?.checkedMs ?? 0) < nowMs - LONG_UNSEEN_MS)
    .sort((a, b) => answered(a) - answered(b))
    .slice(0, LIVENESS_RESERVE_MAX);
  const taken = new Set(reserve.map((place) => place[0]));
  const rest = top
    .filter((place) => !taken.has(place[0]))
    .slice(0, SELECTION_LIVENESS_TOP - reserve.length);
  const rowsFirst = (places: readonly SelectionPlace[]): string[] => [
    ...places.map((place) => place[0]!),
    ...places.flatMap((place) => place.slice(1)),
  ];
  const first = [...new Set(rowsFirst(reserve))];
  return { ids: [...new Set([...first, ...rowsFirst(rest)])], reserved: first.length };
}

/**
 * Сверенные и снятые с площадки: индекс уже без них, а снимок подборки — ещё нет. `CROSS JOIN`
 * закрепляет обход от короткой очереди: сам планировщик обходил весь пул (прод 25.11: 119 с против 11 мс).
 */
const CLOSED_SELECTION_SQL = `SELECT q.vacancy_id AS id FROM selection_liveness q
         CROSS JOIN vacancy_pool_index i ON i.id = q.vacancy_id AND i.expired = 1`;

export function closedSelection(database: DatabaseSync): ReadonlySet<string> {
  const rows = database.prepare(CLOSED_SELECTION_SQL).all() as Array<{ id: string }>;
  return new Set(rows.map((row) => row.id));
}

/** B702: то же чтение в своём потоке — на веб-потоке оно стоило до 2,7 с при холодном диске. */
export async function closedSelectionOffLoop(database: DatabaseSync): Promise<ReadonlySet<string>> {
  const rows = await readInWorker<{ id: string }>(database, CLOSED_SELECTION_SQL);
  return new Set(rows.map((row) => row.id));
}

/** Сверена за последние сутки. */
export function recentlyChecked(database: DatabaseSync, id: string, nowMs: number): boolean {
  const row = database
    .prepare('SELECT 1 FROM selection_liveness WHERE vacancy_id = ? AND checked_ms >= ?')
    .get(id, nowMs - LIVENESS_RECHECK_MS);
  return row !== undefined;
}

/** Отказ hh и паузу LinkedIn получают все их строки; прочие площадки отвечают каждая за себя. */
function platformOf(id: string): string {
  if (id.startsWith(HH_ID_PREFIX)) return 'hh';
  return id.includes('linkedin') || id.startsWith('src-company-li-') ? 'linkedin' : id;
}

/** Очередь делится по площадкам: у hh, у остальных и у LinkedIn свои строки такта. */
const PLATFORM_SQL = `CASE WHEN q.vacancy_id LIKE '${HH_ID_PREFIX}%' THEN 'hh'
  WHEN q.vacancy_id LIKE '%linkedin%' OR q.vacancy_id LIKE 'src-company-li-%' THEN 'linkedin'
  ELSE 'other' END`;

/**
 * Сначала верх подборки; внутри полосы — ни разу не сверенные по месту, потом самые давние сверки
 * и попытки. У hh и остальных
 * площадок свои `limit` строк: отказ hh не занимает весь такт его же строками. LinkedIn идёт последним
 * и не больше своей доли: слот его бюджета приходится ждать.
 */
export function dueSelectionLiveness(
  database: DatabaseSync,
  limit: number,
  nowMs: number,
): string[] {
  const read = database.prepare(
    `SELECT q.vacancy_id AS id FROM selection_liveness q
       CROSS JOIN vacancy_pool_index i ON i.id = q.vacancy_id AND i.expired = 0
       LEFT JOIN selection_liveness_tried t ON t.vacancy_id = q.vacancy_id
      WHERE q.requested_ms >= ? AND q.checked_ms < ?
        AND coalesce(t.tried_ms, 0) < ?
        AND NOT (q.rank < 0 AND i.observed_ms < ? AND q.checked_ms >= ?)
        AND ${PLATFORM_SQL} = ?
      ORDER BY (q.checked_ms = 0 AND i.observed_ms < ?) DESC,
        q.rank / ${RANK_BAND}, max(q.checked_ms, coalesce(t.tried_ms, 0)), q.rank LIMIT ?`,
  );
  const shares = [
    ['hh', limit],
    ['other', limit],
    ['linkedin', Math.min(limit, LINKEDIN_LIVENESS_PER_TICK)],
  ] as const;
  return shares.flatMap(([platform, share]) =>
    (
      read.all(
        nowMs - LIVENESS_REQUEST_TTL_MS,
        nowMs - LIVENESS_RECHECK_MS,
        nowMs - LIVENESS_RETRY_MS,
        nowMs - LONG_UNSEEN_MS,
        nowMs - LONG_UNSEEN_MS,
        platform,
        nowMs - LONG_UNSEEN_MS,
        share,
      ) as Array<{
        id: string;
      }>
    ).map((row) => row.id),
  );
}

/** Спрашивали без ответа, и срок повтора ещё не вышел. */
export function recentlyTried(database: DatabaseSync, id: string, nowMs: number): boolean {
  const row = database
    .prepare('SELECT 1 FROM selection_liveness_tried WHERE vacancy_id = ? AND tried_ms > ?')
    .get(id, nowMs - LIVENESS_RETRY_MS);
  return row !== undefined;
}

/** Запоминает попытку; записи, выпавшие из очереди по сроку, из таблицы уходят. */
export function markSelectionLivenessTried(
  database: DatabaseSync,
  id: string,
  nowMs: number,
  retryInMs: number = LIVENESS_RETRY_MS,
): void {
  database
    .prepare(
      `INSERT INTO selection_liveness_tried (vacancy_id, tried_ms) VALUES (?, ?)
       ON CONFLICT(vacancy_id) DO UPDATE SET tried_ms = excluded.tried_ms`,
    )
    // Короткий срок — отметка задним числом: очередь считает его от того же `LIVENESS_RETRY_MS`.
    .run(id, nowMs - LIVENESS_RETRY_MS + retryInMs);
  database
    .prepare('DELETE FROM selection_liveness_tried WHERE tried_ms < ?')
    .run(nowMs - LIVENESS_REQUEST_TTL_MS);
}

export function markSelectionLivenessChecked(
  database: DatabaseSync,
  id: string,
  nowMs: number,
): void {
  database
    .prepare(
      `INSERT INTO selection_liveness (vacancy_id, rank, requested_ms, checked_ms)
       VALUES (?1, ?2, ?3, ?3)
       ON CONFLICT(vacancy_id) DO UPDATE SET checked_ms = excluded.checked_ms`,
    )
    .run(id, SELECTION_LIVENESS_TOP, nowMs);
  database.prepare('DELETE FROM selection_liveness_tried WHERE vacancy_id = ?').run(id);
}

export interface SelectionLivenessReport {
  readonly checked: number;
  readonly gone: number;
  readonly open: number;
  readonly unknown: number;
  /** Площадка отказала: остальные её строки этого такта не читаются и повторятся, другие идут. */
  readonly blocked?: true;
  /** Кто и чем: `hh:refused` — отказ на запрос, `hh:pause` — выжидаем, запроса не было. */
  readonly blockedBy?: readonly string[];
}

/** `blocked` — пауза без запроса; `refused` — площадка отказала на запрос. */
export type LivenessVerdict = 'open' | 'gone' | 'unknown' | 'blocked' | 'refused';

export interface SelectionLivenessSteps {
  due(limit: number): readonly string[];
  check(id: string): Promise<LivenessVerdict>;
  retire(id: string): void;
  markChecked(id: string): void;
  /** Ответа о вакансии нет: запомнить попытку, не отмечая сверенной. */
  markTried(id: string): void;
  /** Площадка отказала на запрос этой строки: убрать её из головы очереди. */
  markRefused(id: string): void;
  stopped(): boolean;
}

export async function runSelectionLiveness(
  steps: SelectionLivenessSteps,
): Promise<SelectionLivenessReport> {
  const counts = { gone: 0, open: 0, unknown: 0 };
  const blocked = new Map<string, 'refused' | 'pause'>();
  const report = () => ({ checked: counts.gone + counts.open + counts.unknown, ...counts });
  for (const id of steps.due(LIVENESS_PER_TICK)) {
    if (steps.stopped()) break;
    const platform = platformOf(id);
    if (blocked.has(platform)) continue;
    const verdict = await steps.check(id);
    if (verdict === 'blocked' || verdict === 'refused') {
      blocked.set(platform, verdict === 'refused' ? 'refused' : 'pause');
      if (verdict === 'refused') steps.markRefused(id);
      continue;
    }
    if (verdict === 'gone') steps.retire(id);
    counts[verdict] += 1;
    if (verdict === 'unknown') steps.markTried(id);
    else steps.markChecked(id);
  }
  if (blocked.size === 0) return report();
  const blockedBy = [...blocked].map(([platform, reason]) => `${platform}:${reason}`);
  return { ...report(), blocked: true, blockedBy };
}
