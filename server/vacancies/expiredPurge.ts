/**
 * B878: тяжёлые строки давно снятых вакансий занимают четверть пула. Проход идёт по id узкой
 * `vacancy_match_facts` и трогает пул только у снятых; порция — одно короткое чтение и одна
 * короткая запись, место прохода и счёт суток ложатся той же транзакцией, что и удаление.
 * B891: запись, которую площадка показала после снятия, не удаляется, пока показ свежий и
 * страница не ответила «нет»: снятие под вопросом.
 * `OPENQAREER_EXPIRED_PURGE`: `dry` — только счёт, `on` — удаление; иначе выключен.
 * `OPENQAREER_EXPIRED_PURGE_PER_DAY` — сколько удалять за сутки; без ключа ничего.
 * `OPENQAREER_EXPIRED_PURGE_TOTAL` — сколько удалить всего, считая с первого удаления под этим
 * пределом: согласие на удаление разовое, новые сутки его не продлевают; без ключа ничего.
 * `OPENQAREER_EXPIRED_PURGE_BEFORE` — дата UTC: удаляются только снятые до неё; без неё `on` — отказ.
 * `OPENQAREER_EXPIRED_PURGE_UNLINKED` — со сколькими откликами без `cluster_id` решено удалять.
 */
import type { DatabaseSync } from 'node:sqlite';
import { writeBriefly } from '../data/sqliteBriefLock';
import { ExpiredPurgeRefused, purgeBefore } from './expiredPurgeBefore';
import {
  addRemoved,
  NO_BREAKDOWN,
  reportBreakdown,
  type BreakdownReport,
} from './expiredPurgeBreakdown';
import { cardRecord, dropOldCards } from './expiredPurgeCards';
import type { PurgeStage } from './expiredPurgeFailure';
import {
  inLargeCards,
  memberKeysReady,
  missingReferenceTables,
  referencedByPeople,
  unlinkedApplications,
} from './expiredPurgeReferences';
import { VACANCY_POOL_GONE_TABLE } from './expiredPurgeSchema';
import { addExample, NO_EXAMPLES, pickExamples } from './expiredPurgeExamples';
import {
  DAY_MS,
  openPurgeState,
  START,
  type ExpiredPurgeTally,
  type PurgeState,
} from './expiredPurgeState';
import { createExpiryTrust } from './expiredPurgeTrust';
import { FEED_RELISTED_TABLE } from './feedRelisting';
import { isMatchFactsReady } from './matchFactsTable';
import { vacancyRows } from './twinRows/twinRowsData';

export const EXPIRED_PURGE_AGE_DAYS = 7;
/** Показ площадкой держит снятую запись, только пока он не старше. */
const LISTED_HOLD_DAYS = 3;
/** Строка узкой таблицы — около 100 байт. */
const WINDOW_ROWS = 1_000;
/** Снятых за порцию. */
const PORTION_ROWS = 100;
/** На чтение порции и столько же на её запись. */
const BUDGET_MS = 40;

/** hh.ru на проверку не отвечает: закрыта ли вакансия, узнать нельзя, поэтому её не удаляем. */
const UNCHECKABLE_SOURCES: ReadonlySet<string> = new Set(['src-hh-search']);
const UNCHECKABLE_URL = /^https?:\/\/(?:[^/?#]+\.)?hh\.ru(?:[/?#:]|$)/iu;

export type ExpiredPurgeMode = 'off' | 'dry' | 'on';

export function expiredPurgeMode(value: string | undefined): ExpiredPurgeMode {
  return value === 'on' || value === 'dry' ? value : 'off';
}

/** Целое из ключа окружения; неразборчивое значение — тоже ноль. */
export function expiredPurgeLimit(value: string | undefined): number {
  const limit = Number(value?.trim() || 0);
  return Number.isInteger(limit) && limit > 0 ? limit : 0;
}

export interface ExpiredPurgeStep extends ExpiredPurgeTally {
  readonly passFinished: boolean;
  readonly examples: readonly string[];
  /** Только у законченного прохода. */
  readonly breakdown?: BreakdownReport;
  /** Удалено под общим пределом за всё время. */
  readonly removedTotal: number;
  /** Таблиц со ссылками людей нет в базе: в `on` это отказ. */
  readonly missingTables: readonly string[];
  /** Отклики, чью вакансию по открытым столбцам не узнать. */
  readonly unlinkedApplications: number;
}

export interface ExpiredPurge {
  /** Где был проход, когда упал. */
  stage(): PurgeStage;
  /** Сколько ждать до порции: законченный проход ждёт свои сутки, исчерпанный предел — новых. */
  restMs(): number;
  /** Общий предел исчерпан: без нового больше ничего не удалится. */
  totalSpent(): boolean;
  /** Одна порция. После `passFinished` следующий вызов начинает сначала. */
  step(): ExpiredPurgeStep;
}

export interface ExpiredPurgeOptions {
  readonly mode: Exclude<ExpiredPurgeMode, 'off'>;
  /** Предел удалений за сутки UTC. */
  readonly perDay: number;
  /** Предел удалений за всё время, вместе с уже удалёнными под ним. */
  readonly total: number;
  /** Дата `ГГГГ-ММ-ДД` (UTC): удаляются только снятые до неё. */
  readonly before?: string;
  /** Столько откликов без `cluster_id` решено не считать помехой; больше — отказ. */
  readonly acceptedUnlinked?: number;
  readonly now?: () => number;
  readonly windowRows?: number;
  readonly budgetMs?: number;
  /** B859: данные людей уже не в этой базе — ссылок здесь не увидеть. */
  readonly peopleElsewhere?: boolean;
  /** Только для тестов: между отбором и удалением. */
  readonly beforeRemove?: () => void;
}

interface ExpiredRow {
  readonly id: string;
  readonly expiredAt: string;
  readonly sourceId: string;
  readonly url: string;
  readonly firstSeenMs: number | null;
  /** Последнее чтение, в котором запись была. */
  readonly observedMs: number | null;
  readonly bytes: number;
}

type Verdict =
  'distrusted' | 'listed' | 'unchecked' | 'referenced' | 'large' | 'changed' | 'removed';

/** Разобранная чтением: без `row` — снята недавно. */
interface Judged {
  readonly id: string;
  readonly row?: ExpiredRow;
  readonly verdict?: Verdict;
}

function statements(database: DatabaseSync) {
  return {
    window: database.prepare(
      'SELECT id, expired FROM vacancy_match_facts WHERE id > ? ORDER BY id LIMIT ?',
    ),
    // octet_length берёт размер из заголовка строки: сами тексты не читаются.
    expired: database.prepare(
      `SELECT p.id AS id, p.expired_at AS expiredAt, i.source_id AS sourceId, i.url AS url,
              i.first_seen_ms AS firstSeenMs, i.observed_ms AS observedMs,
              octet_length(p.payload) + octet_length(i.search_text) + coalesce(
                (SELECT octet_length(t.pack) FROM vacancy_pool_text t WHERE t.id = p.id), 0) AS bytes
         FROM vacancy_pool p CROSS JOIN vacancy_pool_index i ON i.id = p.id
        WHERE p.id = ? AND p.expired_at < ?`,
    ),
    payload: database.prepare('SELECT payload FROM vacancy_pool WHERE id = ?'),
    keep: database.prepare(
      `INSERT OR REPLACE INTO vacancy_pool_gone (id, expired_at, first_seen_ms, record)
       VALUES (?, ?, ?, ?)`,
    ),
    stillGone: database.prepare(
      `SELECT i.observed_ms AS observedMs FROM vacancy_pool p
         LEFT JOIN vacancy_pool_index i ON i.id = p.id WHERE p.id = ? AND p.expired_at = ?`,
    ),
    saidNo: database.prepare('SELECT 1 FROM vacancy_pool_relist_gone WHERE id = ?'),
    trusted: createExpiryTrust(database),
    rows: vacancyRows(database),
  };
}

type Statements = ReturnType<typeof statements>;
type Listing = Pick<ExpiredRow, 'id' | 'observedMs' | 'expiredAt'>;

/** Показана после снятия, показ свежий, и страница не ответила явным «нет». */
function heldByListing(sql: Statements, listing: Listing, nowMs: number): boolean {
  const { id, observedMs, expiredAt } = listing;
  return (
    observedMs !== null &&
    observedMs > Date.parse(expiredAt) &&
    observedMs > nowMs - LISTED_HOLD_DAYS * DAY_MS &&
    sql.saidNo.get(id) === undefined
  );
}

const uncheckable = ({ sourceId, url }: ExpiredRow): boolean =>
  UNCHECKABLE_SOURCES.has(sourceId) || UNCHECKABLE_URL.test(url);

/** Порог в 7 дней, но не позже постоянной границы. */
function cutoffAt(nowMs: number, before: string | undefined): string {
  const aged = new Date(nowMs - EXPIRED_PURGE_AGE_DAYS * DAY_MS).toISOString();
  return before !== undefined && before < aged ? before : aged;
}

function judge(sql: Statements, id: string, cutoff: string, nowMs: number): Judged {
  const row = sql.expired.get(id, cutoff) as unknown as ExpiredRow | undefined;
  if (!row) return { id };
  if (!sql.trusted(id, row.sourceId, row.expiredAt, row.url))
    return { id, row, verdict: 'distrusted' };
  if (heldByListing(sql, row, nowMs)) return { id, row, verdict: 'listed' };
  return { id, row, verdict: uncheckable(row) ? 'unchecked' : 'removed' };
}

interface Portion {
  readonly judged: readonly Judged[];
  /** Место после порции, если разобрать её целиком. */
  readonly end: string;
  readonly poolDone: boolean;
}

/** Окно узкой таблицы, пока есть время: снятые из него разобраны, живые пройдены. */
function readPortion(
  sql: Statements,
  after: string,
  {
    windowRows,
    budgetMs,
    nowMs,
    before,
  }: Readonly<Record<'windowRows' | 'budgetMs' | 'nowMs', number>> & { readonly before?: string },
): Portion {
  const startedAt = performance.now();
  const cutoff = cutoffAt(nowMs, before);
  const rows = sql.window.all(after, windowRows) as unknown as { id: string; expired: number }[];
  const expired = rows.filter((row) => row.expired === 1).slice(0, PORTION_ROWS);
  const judged: Judged[] = [];
  for (const { id } of expired) {
    if (judged.length > 0 && performance.now() - startedAt >= budgetMs) break;
    judged.push(judge(sql, id, cutoff, nowMs));
  }
  const whole = judged.length === rows.filter((row) => row.expired === 1).length;
  const end = (whole ? rows.at(-1)?.id : judged.at(-1)?.id) ?? after;
  return { judged, end, poolDone: whole && rows.length < windowRows };
}

/** Последняя проверка и удаление одной записи; место в таблицах освобождается здесь же. */
function settle(
  sql: Statements,
  { id, row, verdict }: Judged,
  held: Readonly<Record<'referenced' | 'large', ReadonlySet<string>>>,
  { remove, nowMs }: { readonly remove: boolean; readonly nowMs: number },
): Verdict | undefined {
  if (!row || verdict !== 'removed') return verdict;
  if (held.referenced.has(id)) return 'referenced';
  if (held.large.has(id)) return 'large';
  if (!remove) return 'removed';
  // Между чтением и записью вакансия могла вернуться.
  const current = sql.stillGone.get(id, row.expiredAt) as { observedMs: number | null } | undefined;
  if (!current || heldByListing(sql, { ...row, observedMs: current.observedMs }, nowMs))
    return 'changed';
  // Описания в карточку не идут, поэтому сжатый текст не распаковывается.
  const { payload } = sql.payload.get(id) as { payload: string };
  sql.keep.run(id, row.expiredAt, row.firstSeenMs, cardRecord(payload));
  sql.rows.remove(id);
  return 'removed';
}

interface Pass {
  readonly database: DatabaseSync;
  readonly sql: Statements;
  readonly saved: ReturnType<typeof openPurgeState>;
  readonly remove: boolean;
  /** Сколько ещё можно удалить: меньшее из остатка суток и общего. */
  readonly room: number;
  readonly budgetMs: number;
  readonly nowMs: number;
}

/** Разбирает порцию, пока есть время и предел; недоразобранное остаётся следующей. */
function applyPortion(pass: Pass, from: PurgeState, portion: Portion): PurgeState {
  const { saved, room, nowMs } = pass;
  const startedAt = performance.now();
  const wanted = portion.judged.filter((item) => item.verdict === 'removed');
  const ids = wanted.map((item) => item.id);
  const held = {
    referenced: referencedByPeople(pass.database, ids),
    large: inLargeCards(pass.database, ids),
  };
  const kept = saved.loadExamples();
  let examples = from.removed === 0 ? NO_EXAMPLES : kept;
  let breakdown = from.removed === 0 ? NO_BREAKDOWN : saved.loadBreakdown();
  let state = from;
  let done = 0;
  for (const item of portion.judged) {
    const removed = state.removed - from.removed;
    if (removed >= room) break;
    if (removed > 0 && performance.now() - startedAt >= pass.budgetMs) break;
    const verdict = settle(pass.sql, item, held, pass);
    done += 1;
    state = { ...state, after: item.id };
    if (!verdict || !item.row) continue;
    if (verdict === 'removed') {
      const { id, expiredAt, sourceId, bytes } = item.row;
      const text = `${id} снята ${expiredAt} ${sourceId}`;
      examples = addExample(examples, state.removed, text);
      breakdown = addRemoved(breakdown, item.row, text);
      state = { ...state, bytes: state.bytes + bytes };
    }
    state = { ...state, expired: state.expired + 1, [verdict]: state[verdict] + 1 };
  }
  const removed = state.removed - from.removed;
  if (pass.remove && removed > 0) saved.saveRemoved(nowMs, removed);
  if (examples !== kept) saved.saveExamples(examples);
  if (removed > 0) saved.saveBreakdown(breakdown);
  if (done < portion.judged.length) return state;
  const passed = { ...state, after: portion.end };
  if (!portion.poolDone) return passed;
  // Пробный проход карточки не трогает и на этом закончен.
  return pass.remove ? { ...passed, cardsAfter: 0 } : { ...passed, finishedAtMs: nowMs };
}

/** Чего не видно в ссылках людей; по этому же решается, можно ли идти. */
function refuseBlindPass(
  database: DatabaseSync,
  { mode, peopleElsewhere, acceptedUnlinked = 0 }: ExpiredPurgeOptions,
): Pick<ExpiredPurgeStep, 'missingTables' | 'unlinkedApplications'> {
  if (!isMatchFactsReady(database)) throw new ExpiredPurgeRefused('match facts are not filled');
  if (!memberKeysReady(database)) throw new ExpiredPurgeRefused('cluster keys are not filled');
  const missingTables = missingReferenceTables(database);
  const unlinked = unlinkedApplications(database);
  const blind = { missingTables, unlinkedApplications: unlinked };
  if (mode === 'dry') return blind;
  if (peopleElsewhere) throw new ExpiredPurgeRefused('people data is not in SQLite');
  if (missingTables.length > 0)
    throw new ExpiredPurgeRefused(`reference tables are missing: ${missingTables.join(', ')}`);
  if (unlinked > acceptedUnlinked)
    throw new ExpiredPurgeRefused(`applications without cluster_id: ${unlinked}`);
  return blind;
}

/** Законченный проход ждёт свои сутки, исчерпанный предел — новых суток UTC. */
function restOf({ finishedAtMs, cardsAfter }: PurgeState, room: number, nowMs: number): number {
  const sinceFinish = Math.max(0, nowMs - finishedAtMs);
  if (finishedAtMs > 0 && sinceFinish < DAY_MS) return DAY_MS - sinceFinish;
  return cardsAfter < 0 && room === 0 ? DAY_MS - (nowMs % DAY_MS) : 0;
}

/** Порция старых карточек; последняя заканчивает проход. */
function sweepCards(
  database: DatabaseSync,
  saved: Pass['saved'],
  from: PurgeState,
  nowMs: number,
): PurgeState {
  const cardsAfter = dropOldCards(database, from.cardsAfter, nowMs);
  const next = { ...from, cardsAfter, ...(cardsAfter < 0 ? { finishedAtMs: nowMs } : {}) };
  saved.save(next);
  return next;
}

/** Остаток под пределами; пробный проход ничего не удаляет и в них не упирается. */
function removalLeft(
  saved: Pass['saved'],
  { mode, perDay, total }: Pick<ExpiredPurgeOptions, 'mode' | 'perDay' | 'total'>,
) {
  const ever = (): number => (mode === 'on' ? Math.max(0, total - saved.removedTotal()) : Infinity);
  const today = (nowMs: number): number =>
    mode === 'on' ? Math.max(0, perDay - saved.removedToday(nowMs)) : Infinity;
  return {
    now: (nowMs: number): number => Math.min(ever(), today(nowMs)),
    // Уборка старых карточек заканчивает начатый проход: вакансий она не удаляет.
    spent: (): boolean => ever() === 0 && saved.load().cardsAfter < 0,
  };
}

/** Итог порции; примеры и разбивка — только у законченного прохода. */
function reportStep(saved: Pass['saved'], state: PurgeState) {
  const { after: _after, cardsAfter: _cards, finishedAtMs, ...tally } = state;
  const counted = { ...tally, removedTotal: saved.removedTotal() };
  if (finishedAtMs === 0) return { ...counted, examples: [], passFinished: false };
  const breakdown = tally.removed > 0 ? saved.loadBreakdown() : NO_BREAKDOWN;
  return {
    ...counted,
    examples: pickExamples(saved.loadExamples()),
    breakdown: reportBreakdown(breakdown),
    passFinished: true,
  };
}

export function createExpiredPurge(
  database: DatabaseSync,
  options: ExpiredPurgeOptions,
): ExpiredPurge {
  const { mode, now = Date.now, windowRows = WINDOW_ROWS, budgetMs = BUDGET_MS } = options;
  const before = purgeBefore(mode, options.before);
  database.exec(VACANCY_POOL_GONE_TABLE + FEED_RELISTED_TABLE);
  const saved = openPurgeState(database, mode, before);
  let sql: Statements | undefined;
  let stage: PurgeStage = 'references';
  const left = removalLeft(saved, options);

  /** Состояние после порции: пул, за ним старые карточки, за ними отдых. */
  function advance(from: PurgeState, nowMs: number): PurgeState {
    if (from.cardsAfter >= 0) {
      stage = 'cards';
      return writeBriefly(database, () => sweepCards(database, saved, from, nowMs));
    }
    stage = 'read';
    const portion = readPortion(sql!, from.after, { windowRows, budgetMs, nowMs, before });
    options.beforeRemove?.();
    stage = 'remove';
    return writeBriefly(database, () => {
      const remove = mode === 'on';
      const pass = { database, sql: sql!, saved, remove, room: left.now(nowMs), budgetMs, nowMs };
      const next = applyPortion(pass, from, portion);
      saved.save(next);
      return next;
    });
  }

  return {
    stage: () => stage,
    restMs() {
      stage = 'cursor-read';
      const nowMs = now();
      return restOf(saved.load(), left.now(nowMs), nowMs);
    },
    totalSpent: left.spent,
    step() {
      stage = 'references';
      const blind = refuseBlindPass(database, options);
      sql ??= statements(database);
      stage = 'cursor-read';
      const state = saved.load();
      const next = advance(state.finishedAtMs > 0 ? START : state, now());
      return { ...reportStep(saved, next), ...blind };
    },
  };
}
