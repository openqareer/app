/**
 * B911: разовое закрытие вакансий ADP MyJobs по проверенному списку (решение владельца 01.01:
 * «Да, снять»). Путь тот же, что у подтверждённого закрытия: `retireConfirmed`, отцепление там, где у
 * карточки есть живая запись, опустевшую убирает `closeEmptiedCards`. Список вшит, расширить его
 * настройкой нельзя; людские записи не меняются. Ключ `OPENQAREER_ADP_LIST_ONCE=count|on|undo`.
 */
import type { DatabaseSync } from 'node:sqlite';

import allowedList from './adpListOnce/allowed.json';
import approvedList from './adpListOnce/approved.json';
import { CARDS_OF_SQL, LIVE_MEMBER_SQL } from './closeEmptiedCards';
import { readDiskCapacity } from './diskCapacity';
import { hasHiddenTable } from './expiredPurgeCards';
import {
  memberKeysReady,
  missingReferenceTables,
  referencedByPeople,
} from './expiredPurgeReferences';
import { createLoopGate } from './loopGate';
import { createWalGate } from './textFillGuard';
import type { VacancyLink } from './vacancyPoolStore';

/** [номер записи, доска, номер вакансии ADP]. */
export type AdpListItem = readonly string[];

export const ADP_LIST_ONCE_ALLOWED: readonly AdpListItem[] = allowedList;
export const ADP_LIST_ONCE_APPROVED: readonly AdpListItem[] = approvedList;
/** Начало третьей проверки по сайтам досок; через сутки список устаревает. */
export const ADP_LIST_ONCE_CHECKED_MS = Date.parse('2027-01-01T23:02:00+03:00');
const FRESH_MS = 24 * 60 * 60_000;
const PORTION = 50;
/** Записей на один вопрос о людях; между вопросами пауза такта. */
const PEOPLE_PORTION = 100;
const PAUSE_MS = 5_000;
/** Столько неудач подряд, и задание останавливается до перезапуска. */
const MAX_FAILURES = 5;

export type AdpListOnceMode = 'off' | 'count' | 'on' | 'undo';

export function adpListOnceMode(value: string | undefined): AdpListOnceMode {
  return value === 'count' || value === 'on' || value === 'undo' ? value : 'off';
}

export type AdpListRefusal = 'list_size' | 'list_foreign';

/** Отказ целиком: не тот размер или строка, которой нет в разрешённом списке. */
export function listRefusal(
  approved: readonly AdpListItem[],
  allowed: readonly AdpListItem[],
  expected: number,
): AdpListRefusal | undefined {
  if (approved.length !== expected) return 'list_size';
  const known = new Set(allowed.map((item) => item.join('|')));
  const asked = new Set(approved.map((item) => item.join('|')));
  const foreign = asked.size !== approved.length || [...asked].some((item) => !known.has(item));
  return foreign ? 'list_foreign' : undefined;
}

export interface AdpListOnceOptions {
  readonly database: DatabaseSync;
  readonly mode: AdpListOnceMode;
  readonly approved: readonly AdpListItem[];
  readonly allowed: readonly AdpListItem[];
  readonly expected: number;
  readonly now: () => number;
  /** Без удаления опустевших карточек они остались бы в списках. */
  readonly emptiedCardsOff: boolean;
  /** Люди не в этой базе: запрос молча вернул бы ноль. */
  readonly peopleElsewhere: boolean;
  readonly pool: { retireConfirmed(ids: readonly string[], atIso: string): number };
  readonly engine: {
    readonly keyedReclustering: boolean;
    detachExpired(links: readonly VacancyLink[]): void;
    reopenFalselyGone(ids: readonly string[]): void;
  };
}

export interface AdpListOnceReport {
  readonly mode: AdpListOnceMode;
  readonly stopped?: AdpListRefusal | 'stale' | 'emptied_off' | 'not_keyed';
  readonly removed?: number;
  readonly detached?: number;
  readonly restored?: number;
  /** Осталось на следующие такты. */
  readonly left?: number;
  readonly wouldRemove?: number;
  readonly numbers?: number;
  readonly wouldDetach?: number;
  readonly cardsEmptied?: number;
  /** Останутся открытыми: та же вакансия ADP лежит под другим источником вне списка. */
  readonly cardsKeptByCopy?: number;
  /** Разных номеров, на которые у людей есть ссылка любого вида; `null` — не посчитано. */
  readonly peopleLinked?: number | null;
  readonly peopleReason?: 'people_elsewhere' | 'tables_missing' | 'member_keys_not_ready';
  readonly stale?: boolean;
}

const JOURNAL = `CREATE TABLE IF NOT EXISTS adp_once_removed (
  id TEXT PRIMARY KEY, removed_at TEXT NOT NULL,
  detached INTEGER, restored INTEGER) STRICT`;

const LIVE_IDS_SQL = `SELECT k.key AS id FROM vacancy_cluster_keys k
  JOIN vacancy_pool_index i ON i.id = k.key
  WHERE k.cluster_id = ? AND k.kind = 'member' AND i.expired = 0 AND i.is_active = 1`;

const numberOf = (id: string): string => id.slice(id.indexOf(':') + 1);
const sourceOf = (id: string): string => id.slice(0, id.indexOf(':'));
const isAdpCopy = (id: string, number: string): boolean =>
  /^(?:ats|src-fh)-adpmyjobs-/u.test(id) && numberOf(id) === number;

/** Почему про людей спросить нельзя: тогда пишется `null`, а не ноль. */
function peopleUnknown(
  database: DatabaseSync,
  elsewhere: boolean,
): AdpListOnceReport['peopleReason'] {
  if (elsewhere) return 'people_elsewhere';
  if (missingReferenceTables(database).length > 0) return 'tables_missing';
  return memberKeysReady(database) ? undefined : 'member_keys_not_ready';
}

/** Счёт до снятия, пока вопрос о людях идёт порциями. */
interface Counting {
  readonly ids: readonly string[];
  readonly report: AdpListOnceReport;
  readonly linked: ReadonlySet<string>;
  readonly asked: number;
}

export class AdpListOnce {
  private counting: Counting | undefined;

  constructor(private readonly options: AdpListOnceOptions) {}

  step(): AdpListOnceReport {
    const { mode } = this.options;
    if (mode === 'count') return this.count();
    if (mode === 'undo') return this.undo();
    if (mode === 'off') return { mode };
    const stopped = this.refusal();
    return stopped ? { mode, stopped } : this.remove();
  }

  private stale(): boolean {
    return this.options.now() - ADP_LIST_ONCE_CHECKED_MS > FRESH_MS;
  }

  private refusal(): AdpListOnceReport['stopped'] {
    const { approved, allowed, expected, emptiedCardsOff, engine } = this.options;
    const list = listRefusal(approved, allowed, expected);
    if (list) return list;
    if (this.stale()) return 'stale';
    if (emptiedCardsOff) return 'emptied_off';
    return engine.keyedReclustering ? undefined : 'not_keyed';
  }

  /** Открытые записи списка: та же доска и не снята. */
  private openIds(): string[] {
    const ids = this.options.approved.map(([id]) => id!);
    const rows = this.options.database
      .prepare(
        `SELECT p.id AS id, p.source_id AS source FROM json_each(?) j
           CROSS JOIN vacancy_pool p ON p.id = j.value WHERE p.expired_at IS NULL`,
      )
      .all(JSON.stringify(ids)) as { id: string; source: string }[];
    return rows.filter((row) => row.source === sourceOf(row.id)).map((row) => row.id);
  }

  private cardsOf(id: string): string[] {
    const rows = this.options.database.prepare(CARDS_OF_SQL).all(id) as { id: string }[];
    return rows.map((row) => row.id);
  }

  private liveIds(card: string): string[] {
    const rows = this.options.database.prepare(LIVE_IDS_SQL).all(card) as { id: string }[];
    return rows.map((row) => row.id);
  }

  /** Всё, кроме людей: считается сразу, до снятия — после него ключи карточек пропадут. */
  private countCards(): Counting {
    const ids = this.openIds();
    const removing = new Set(ids);
    const emptied = new Set<string>();
    const keptByCopy = new Set<string>();
    let wouldDetach = 0;
    for (const id of ids) {
      const own = this.cardsOf(id);
      let detach = own.length > 0;
      for (const card of own) {
        const staying = this.liveIds(card).filter((other) => !removing.has(other));
        if (staying.length === 0) emptied.add(card);
        if (staying.some((other) => isAdpCopy(other, numberOf(id)))) keptByCopy.add(card);
        detach &&= staying.length > 0;
      }
      if (detach) wouldDetach += 1;
    }
    const report: AdpListOnceReport = {
      mode: 'count',
      wouldRemove: ids.length,
      numbers: new Set(ids.map(numberOf)).size,
      wouldDetach,
      cardsEmptied: emptied.size,
      cardsKeptByCopy: keptByCopy.size,
      stale: this.stale(),
    };
    return { ids, report, linked: new Set(), asked: 0 };
  }

  /**
   * Шаг счёта: очередная порция записей у людей. Вопрос задаёт та же `referencedByPeople`, что у
   * чистки; наружу идёт только число.
   */
  private count(): AdpListOnceReport {
    const { database, peopleElsewhere } = this.options;
    const state = this.counting ?? this.countCards();
    const peopleReason = peopleUnknown(database, peopleElsewhere);
    if (peopleReason) return { ...state.report, peopleLinked: null, peopleReason };
    const part = state.ids.slice(state.asked, state.asked + PEOPLE_PORTION);
    const found = [...referencedByPeople(database, part)].map(numberOf);
    const linked = new Set([...state.linked, ...found]);
    const asked = state.asked + part.length;
    const left = state.ids.length - asked;
    this.counting = left > 0 ? { ...state, linked, asked } : undefined;
    return left > 0 ? { mode: 'count', left } : { ...state.report, peopleLinked: linked.size };
  }

  /** Порция: недоделанные с прошлого раза и новые открытые, которых нет в журнале. */
  private portion(): { batch: string[]; left: number } {
    const { database } = this.options;
    const pending = database
      .prepare('SELECT id FROM adp_once_removed WHERE detached IS NULL AND restored IS NULL')
      .all() as { id: string }[];
    const journaled = new Set(
      (database.prepare('SELECT id FROM adp_once_removed').all() as { id: string }[]).map(
        (row) => row.id,
      ),
    );
    const waiting = [
      ...pending.map((row) => row.id),
      ...this.openIds().filter((id) => !journaled.has(id)),
    ];
    return { batch: waiting.slice(0, PORTION), left: Math.max(0, waiting.length - PORTION) };
  }

  private remove(): AdpListOnceReport {
    const { database, pool, now } = this.options;
    database.exec(JOURNAL);
    const { batch, left } = this.portion();
    const at = new Date(now()).toISOString();
    const open = new Set(this.openIds());
    const toRetire = batch.filter((id) => open.has(id));
    const note = database.prepare(
      `INSERT INTO adp_once_removed (id, removed_at) VALUES (?, ?)
       ON CONFLICT(id) DO UPDATE SET removed_at = excluded.removed_at`,
    );
    // Журнал раньше снятия: после остановки между ними возврат не тронет то, чего не снимали.
    for (const id of toRetire) note.run(id, at);
    const removed = pool.retireConfirmed(toRetire, at);
    // Без `await` до отцепления: между снятием и проверкой живого участника ничего не происходит.
    const detached = this.detach(batch);
    return { mode: 'on', removed, detached, left };
  }

  private detach(batch: readonly string[]): number {
    const { database, engine } = this.options;
    const url = database.prepare('SELECT url FROM vacancy_pool_index WHERE id = ?');
    // Нужен только факт: полный список участников большой карточки здесь не читается.
    const live = database.prepare(LIVE_MEMBER_SQL);
    const links = batch.flatMap((id) => {
      const cards = this.cardsOf(id);
      const alive = cards.length > 0 && cards.every((card) => live.get(card) !== undefined);
      return alive && url.get(id) ? [{ id, url: '' }] : [];
    });
    engine.detachExpired(links);
    const done = database.prepare('UPDATE adp_once_removed SET detached = ? WHERE id = ?');
    const apart = new Set(links.map((link) => link.id));
    for (const id of batch) done.run(apart.has(id) ? 1 : 0, id);
    return links.length;
  }

  private undo(): AdpListOnceReport {
    const { database, engine } = this.options;
    database.exec(JOURNAL);
    const rows = database
      .prepare('SELECT id FROM adp_once_removed WHERE restored IS NULL')
      .all() as { id: string }[];
    const batch = rows.slice(0, PORTION).map((row) => row.id);
    const hidden = hasHiddenTable(database)
      ? 'AND NOT EXISTS (SELECT 1 FROM vacancy_hidden h WHERE h.vacancy_id = j.id)'
      : '';
    // Снятое позже другим путём имеет другое время и не возвращается.
    const mine = database.prepare(
      `SELECT 1 FROM adp_once_removed j JOIN vacancy_pool p ON p.id = j.id
        WHERE j.id = ? AND p.expired_at = j.removed_at ${hidden}`,
    );
    const ids = batch.filter((id) => mine.get(id) !== undefined);
    const unqueue = database.prepare('DELETE FROM vacancy_confirmed_gone WHERE vacancy_id = ?');
    for (const id of ids) unqueue.run(id);
    if (ids.length > 0) engine.reopenFalselyGone(ids);
    const done = database.prepare('UPDATE adp_once_removed SET restored = ? WHERE id = ?');
    const back = new Set(ids);
    for (const id of batch) done.run(back.has(id) ? 1 : 0, id);
    return { mode: 'undo', restored: ids.length, left: rows.length - batch.length };
  }
}

type AdpListOnceLog = Record<
  'info' | 'error',
  (context: Record<string, unknown>, message: string) => void
>;

/** Такты с паузой, пока есть что делать; подряд неудач не больше `MAX_FAILURES`. */
function runInSteps(database: DatabaseSync, job: AdpListOnce, log: AdpListOnceLog): () => void {
  const walOpen = createWalGate();
  const loopFree = createLoopGate();
  let timer: NodeJS.Timeout | undefined;
  let stopped = false;
  let failures = 0;
  function run(): void {
    let again = true;
    try {
      const wal = readDiskCapacity(database.location() ?? undefined)?.walSizeMb ?? 0;
      // Пропуск такта по сторожам — не неудача.
      if (walOpen(wal) && loopFree()) {
        const report = job.step();
        failures = 0;
        log.info({ ...report }, 'adp-list-once');
        again = (report.left ?? 0) > 0;
      }
    } catch (error: unknown) {
      log.error({ errorName: (error as Error).name }, 'adp-list-once-failed');
      // Закрытая при остановке службы база — не неудача задания.
      if (database.isOpen !== false) failures += 1;
      if (failures >= MAX_FAILURES) {
        again = false;
        // Не окончание: после перезапуска обслуживания работа продолжится по журналу.
        log.error({ failures, state: 'остановлено' }, 'adp-list-once-stopped');
      }
    }
    if (again && !stopped) timer = setTimeout(run, PAUSE_MS).unref();
  }
  timer = setTimeout(run, PAUSE_MS).unref();
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}

export function scheduleAdpListOnce(
  database: DatabaseSync,
  deps: Pick<AdpListOnceOptions, 'pool' | 'engine'>,
  log: AdpListOnceLog,
  options: { readonly peopleElsewhere: boolean; readonly env?: NodeJS.ProcessEnv },
): () => void {
  const env = options.env ?? process.env;
  const mode = adpListOnceMode(env.OPENQAREER_ADP_LIST_ONCE);
  if (mode === 'off') return () => undefined;
  const job = new AdpListOnce({
    ...deps,
    database,
    mode,
    approved: ADP_LIST_ONCE_APPROVED,
    allowed: ADP_LIST_ONCE_ALLOWED,
    expected: 350,
    now: Date.now,
    emptiedCardsOff: env.OPENQAREER_EMPTIED_CARDS === 'off',
    peopleElsewhere: options.peopleElsewhere,
  });
  return runInSteps(database, job, log);
}
