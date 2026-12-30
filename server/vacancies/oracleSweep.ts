import type { DatabaseSync } from 'node:sqlite';

import type { WorkdayDetailFetch } from './detailFetch';
import { ASK_IDS, OracleCards } from './oracleSweepCards';
import {
  inRemovalWindow,
  PORTION,
  PORTION_REST_MS,
  PortionCheck,
  PORTIONED_UNTIL,
  STAGE_PORTION,
} from './oracleSweepPortion';
import * as store from './oracleSweepStore';
import type { AskingMode, Group, QueuedRow, SweepRow } from './oracleSweepStore';
import { oracleNodeOf } from './oracleTwins';
import type { VacancyLink } from './vacancyPoolStore';

/**
 * B911: обход старых списков Oracle. Замер 25.12: из 400 случайных строк Oracle закрыто 90, а их
 * ничто не снимало — список с другим составом «удерживается» или давно не читался. Снимает только
 * ответ карточки: «нет» на всех разделах узла, где номер у нас лежит, и в каждом ответе — живая
 * контрольная из списка того же раздела. Всё неясное остаётся. Пределы записи — от архитектора 25.12.
 */
export type SweepMode = 'off' | 'count' | 'on' | 'undo' | 'redo';

export function sweepMode(raw: string | undefined): SweepMode {
  if (raw === 'count' || raw === 'on' || raw === 'redo') return raw;
  return /^undo(?::(?:\d{1,6}|last))?$/u.test(raw ?? '') ? 'undo' : 'off';
}

/** `undo` — всё; `undo:last` — последняя порция; `undo:5` — пять вакансий. */
export interface UndoScope {
  readonly numbers: number;
  readonly lastPortion: boolean;
}

export function sweepUndoScope(raw: string | undefined): UndoScope {
  const count = /^undo:(\d{1,6})$/u.exec(raw ?? '')?.[1];
  return {
    numbers: count === undefined ? Number.MAX_SAFE_INTEGER : Number(count),
    lastPortion: raw === 'undo:last',
  };
}

/** Сколько разных вакансий всего разрешено снять; пусто — 200 (четыре порции по 50). */
export function sweepLimit(raw: string | undefined): number {
  return /^\d{1,7}$/u.test(raw ?? '') ? Number(raw) : PORTIONED_UNTIL;
}

/** Доля закрытых у узла, %, выше которой узел стоит. */
export function sweepShare(raw: string | undefined): number {
  return /^(?:[1-9]\d?|100)$/u.test(raw ?? '') ? Number(raw) : 60;
}

export const SWEEP_LANES = 5;
/** Записей в транзакции снятия или отцепления. */
export const SWEEP_BATCH = 50;
/** Между снятиями: 50 записей раз в 9 с — не больше 20 тыс. в час. */
const REMOVAL_REST_MS = 9_000;
const SLOW_MS = 200;
const FAST_MS = 100;
const STALL_MS = 1_000;
const STALL_PAUSE_MS = 5 * 60_000;
const WAL_STOP_MB = 700;
const WAL_RESUME_MB = 500;
const QUEUE_LIMIT = 500;
const ANSWER_TTL_MS = 6 * 60 * 60_000;
const UNCLEAR_REST_MS = 60 * 60_000;
/** Дольше не виденная запись идёт в первую группу. */
const STALE_MS = 7 * 24 * 60 * 60_000;
/** Пока идут порции, берутся обе группы: проверка руками видит не только лёгкие. */
const MIXED_STALE_LANES = 2;
/** Память об уже спрошенных номерах: открытые вердикты в базу не пишутся. */
const SEEN_LIMIT = 400_000;
/** Перед первым снятием: столько ответов счёта, по одной пачке на узел. */
const SAMPLE_ANSWERS = 1_000;
/** Набор списков за такт: пустые обходятся подряд и не должны занимать цикл. */
const PICK_BUDGET_MS = 100;

export interface SweepReport {
  readonly mode: SweepMode;
  readonly closed: number;
  readonly open: number;
  readonly unclear: number;
  readonly removed: number;
  readonly detached: number;
  readonly restored: number;
  /** Всего снято разных вакансий и записей. */
  readonly totalNumbers: number;
  readonly totalRows: number;
  /** Ждут снятия. */
  readonly queued: number;
  /** Самая долгая транзакция такта, мс. */
  readonly txMs: number;
  /** Журнал базы перед транзакцией такта и после такта. */
  readonly walBeforeMb?: number;
  readonly walMb: number;
  readonly batch: number;
  readonly haltedNodes: number;
  /** Почему обход стоит или не спрашивает. */
  readonly stopped?:
    'limit' | 'errors' | 'wal' | 'slow' | 'night' | 'pause' | 'check' | 'portion_failed';
}

export interface OracleSweepOptions {
  readonly database: DatabaseSync;
  /** Списки обхода по порядку: сначала старые, потом давно не читанные доски. */
  readonly lists: () => readonly string[];
  readonly mode: () => SweepMode;
  /** Всего за всё время: перезапуск и возврат предел не освобождают. */
  readonly limit: () => number;
  readonly undoScope?: () => UndoScope;
  readonly share?: () => number;
  /** Все известные разделы узла, `origin|site`. */
  readonly sections?: (node: string) => readonly string[];
  readonly company?: (id: string) => string | undefined;
  /** Когда запись закрыта сейчас. */
  readonly expiredAt: (id: string) => string | undefined;
  /** Снимает записи из пула одной транзакцией. */
  readonly expire: (ids: readonly string[], atIso: string) => void;
  /** Отцепляет снятые от кластеров. */
  readonly detach: (links: readonly VacancyLink[]) => void;
  readonly reinstate: (ids: readonly string[]) => unknown;
  readonly fetchDetail: WorkdayDetailFetch;
  readonly walMb?: () => number;
  /** Общая пауза обслуживания по WAL. */
  readonly busy?: () => boolean;
  readonly now?: () => number;
  /** Часы бюджета набора списков. */
  readonly clock?: () => number;
}

interface Tally {
  closed: number;
  open: number;
  unclear: number;
  removed: number;
  detached: number;
  restored: number;
  txMs: number;
  walBeforeMb?: number;
}

interface Take {
  readonly list: string;
  readonly group: Group | 'retry';
  readonly own: readonly SweepRow[];
}

export class OracleSweep {
  private running = false;
  private walStopped = false;
  private batch = SWEEP_BATCH;
  private nextWriteMs = 0;
  private stalledUntil = 0;
  private readonly seen = new Set<string>();
  private readonly halted = new Set<string>();
  private readonly cards: OracleCards;
  private readonly check: PortionCheck;
  private counts?: store.Counts;
  /** Спрашивать больше нечего: порцию можно начинать и неполной. */
  private exhausted = false;

  constructor(private readonly options: OracleSweepOptions) {
    options.database.exec(store.SWEEP_TABLES);
    this.cards = new OracleCards({
      fetchDetail: options.fetchDetail,
      ...(options.sections ? { sections: options.sections } : {}),
      now: () => this.now(),
    });
    this.check = new PortionCheck(options.database, this.cards);
  }

  private now(): number {
    return (this.options.now ?? Date.now)();
  }

  private totals(): store.Counts {
    // Очередь остановленного узла не снимается и новые вопросы задерживать не должна.
    this.counts ??= store.removalCounts(this.options.database, this.haltedList('on'));
    return this.counts;
  }

  async step(): Promise<SweepReport | undefined> {
    const mode = this.options.mode();
    if (this.running) return undefined;
    this.releaseHalt(mode);
    if (mode === 'off') return undefined;
    this.running = true;
    this.counts = undefined;
    try {
      const tally: Tally = {
        closed: 0,
        open: 0,
        unclear: 0,
        removed: 0,
        detached: 0,
        restored: 0,
        txMs: 0,
      };
      const stopped = await this.turn(mode, tally);
      const counts = this.totals();
      return {
        mode,
        ...tally,
        totalNumbers: counts.numbers,
        totalRows: counts.rows,
        queued: counts.queued,
        walMb: Math.round(this.options.walMb?.() ?? 0),
        batch: this.batch,
        haltedNodes: this.halted.size,
        ...(stopped ? { stopped } : {}),
      };
    } finally {
      this.running = false;
    }
  }

  private signature(mode: SweepMode): string {
    return `${mode}:${this.options.limit()}`;
  }

  /** Остановка после переспроса держится до смены ключа; перезапуск её не снимает. */
  private releaseHalt(mode: SweepMode): void {
    const halt = store.readState(this.options.database, 'halt');
    if (halt !== undefined && halt !== this.signature(mode)) {
      store.writeState(this.options.database, 'halt');
    }
  }

  private async turn(
    mode: Exclude<SweepMode, 'off'>,
    tally: Tally,
  ): Promise<SweepReport['stopped']> {
    if (this.walPaused()) return 'wal';
    if (this.now() < this.stalledUntil) return 'slow';
    if (mode === 'undo') {
      this.undo(tally);
      return undefined;
    }
    const { database } = this.options;
    if (store.readState(database, 'halt') !== undefined) return 'portion_failed';
    if (mode === 'count') return this.askNext('count', false, tally);
    // Отцепление идёт своим тактом, снятие в нём не пишет.
    const waiting = store.undetachedRows(database, this.batch);
    let stopped: SweepReport['stopped'];
    if (waiting.length > 0) this.detach(waiting, tally);
    else if (mode === 'redo') this.redo(tally);
    if (mode === 'redo') return inRemovalWindow(this.now()) ? undefined : 'night';
    // Сначала счёт, как в count, и только потом снятие.
    if (store.readState(database, 'counted') === undefined) {
      return this.askNext('count', true, tally);
    }
    const failed = await this.checkPortion(mode);
    if (failed) return failed;
    if (waiting.length === 0) stopped = this.remove(tally);
    return (await this.askNext('on', false, tally)) ?? stopped;
  }

  /** Через час после порции переспрашивает её; открытая или много неясных — стоп. */
  private async checkPortion(mode: SweepMode): Promise<'portion_failed' | undefined> {
    const { database } = this.options;
    if (store.readState(database, 'open_portion') !== undefined) return undefined;
    const last = this.smallPortion();
    if (!last) return undefined;
    if (Number(store.readState(database, 'checked_portion') ?? 0) >= last.portion) return undefined;
    if (this.now() - last.atMs < PORTION_REST_MS || this.cards.paused()) return undefined;
    const result = await this.check.step(last.portion);
    if (!result) return undefined;
    console.info(JSON.stringify({ msg: 'oracle-sweep-check', portion: last.portion, ...result }));
    if (result.passed) {
      store.writeState(database, 'checked_portion', String(last.portion));
      return undefined;
    }
    store.writeState(database, 'halt', this.signature(mode));
    return 'portion_failed';
  }

  private walPaused(): boolean {
    const mb = this.options.walMb?.() ?? 0;
    if (mb > WAL_STOP_MB) this.walStopped = true;
    else if (mb < WAL_RESUME_MB) this.walStopped = false;
    return this.walStopped || this.options.busy?.() === true;
  }

  /** Транзакция с замером: дольше 200 мс — следующая вдвое меньше, дольше 1 с — пауза. */
  private timed(tally: Tally, write: () => void): void {
    tally.walBeforeMb = Math.round(this.options.walMb?.() ?? 0);
    const from = this.now();
    write();
    const ms = this.now() - from;
    tally.txMs = Math.max(tally.txMs, ms);
    this.nextWriteMs = from + REMOVAL_REST_MS;
    if (ms > STALL_MS) {
      this.stalledUntil = this.now() + STALL_PAUSE_MS;
      console.warn(JSON.stringify({ msg: 'oracle-sweep-slow', ms, batch: this.batch }));
    }
    if (ms > SLOW_MS) this.batch = Math.max(1, Math.floor(this.batch / 2));
    else if (ms < FAST_MS) this.batch = Math.min(SWEEP_BATCH, this.batch * 2);
  }

  /** Последняя порция по 50; после перехода к ступеням — пусто. */
  private smallPortion(): store.Portion | undefined {
    const number = store.lastPortion(this.options.database);
    return number > 0 && number < STAGE_PORTION
      ? store.portionOf(this.options.database, number)
      : undefined;
  }

  private remove(tally: Tally): SweepReport['stopped'] {
    const { database } = this.options;
    this.forget(store.requeue(database, store.staleQueue(database, this.now() - ANSWER_TTL_MS)));
    if (!inRemovalWindow(this.now())) return 'night';
    if (this.now() < this.nextWriteMs) return undefined;
    const limit = this.options.limit();
    const room = limit - this.totals().numbers;
    const stored = store.readState(database, 'open_portion');
    let portion = stored === undefined ? undefined : Number(stored);
    if (portion === undefined) {
      if (room <= 0) return 'limit';
      const last = this.smallPortion();
      if (last) {
        if (this.now() - last.atMs < PORTION_REST_MS) return 'pause';
        const checked = Number(store.readState(database, 'checked_portion') ?? 0);
        if (checked < last.portion) return 'check';
      }
      if (this.totals().numbers >= PORTIONED_UNTIL) portion = STAGE_PORTION + limit;
      else {
        const size = Math.min(PORTION, room);
        if (this.totals().queued === 0) return undefined;
        if (this.totals().queued < size && !this.exhausted) return undefined;
        portion = (last?.portion ?? 0) + 1;
        store.writeState(database, 'open_portion', String(portion));
      }
    }
    const portioned = portion < STAGE_PORTION;
    const taken = portioned ? (store.portionOf(database, portion)?.numbers ?? 0) : 0;
    const most = Math.max(0, Math.min(room, portioned ? PORTION - taken : room));
    const queued = store.queuedRows(database, this.haltedList('on'));
    this.expireRows(store.wholeNumbers(queued, most, this.batch), tally, portion);
    if (portioned) this.closePortion(portion);
    return undefined;
  }

  /** Порция набрана, предел исчерпан или очередь кончилась — пишется одна строка. */
  private closePortion(portion: number): void {
    const { database } = this.options;
    const done = store.portionOf(database, portion);
    const waiting = store.queuedRows(database, this.haltedList('on')).length;
    const open = done && done.numbers < PORTION && this.totals().numbers < this.options.limit();
    if (open && waiting > 0) return;
    store.writeState(database, 'open_portion');
    if (!done) return;
    console.info(
      JSON.stringify({
        msg: 'oracle-sweep-portion',
        portion,
        numbers: done.numbers,
        rows: done.rows,
        at: new Date(done.atMs).toISOString(),
      }),
    );
  }

  /** Снять заново то, что возвращали на проверку. */
  private redo(tally: Tally): void {
    if (!inRemovalWindow(this.now()) || this.now() < this.nextWriteMs) return;
    const returned = store.returnedRows(this.options.database);
    this.expireRows(store.wholeNumbers(returned, this.batch, this.batch), tally);
  }

  private forget(keys: readonly string[]): void {
    for (const key of keys) this.seen.delete(`on:${key}`);
    if (keys.length > 0) this.counts = undefined;
  }

  /** Перед записью каждый номер проверяется заново по пулу. */
  private stillClosed(rows: readonly QueuedRow[], queued: boolean): QueuedRow[] {
    const { database } = this.options;
    const fresh = store.freshCheck(database, rows);
    if (!queued) return fresh.rows;
    const seen = fresh.blocked.get('seen') ?? [];
    if (seen.length > 0) this.forget(store.requeue(database, seen));
    const gone = [...(fresh.blocked.get('bare') ?? []), ...fresh.closed];
    if (gone.length > 0) {
      store.dropQueued(database, gone);
      this.counts = undefined;
    }
    return fresh.rows;
  }

  /**
   * Отметка пишется до снятия и тем же временем: если служба встанет между ними, `detach` доснимет,
   * а undo узнает запись по времени.
   */
  private expireRows(candidates: readonly QueuedRow[], tally: Tally, portion?: number): void {
    if (candidates.length === 0) return;
    const rows = this.stillClosed(candidates, portion !== undefined);
    if (rows.length === 0) return;
    const at = this.now();
    const atIso = new Date(at).toISOString();
    this.timed(tally, () => {
      store.markRemoved(this.options.database, rows, at, portion);
      this.options.expire(
        rows.map((row) => row.id),
        atIso,
      );
      store.markApplied(this.options.database, rows);
    });
    this.counts = undefined;
    tally.removed += rows.length;
    for (const row of rows) {
      console.info(
        JSON.stringify({
          event: 'pool_absent_removed',
          sourceId: row.sourceId,
          id: row.id,
          url: row.url,
          reason: 'sweep_closed',
          company: this.options.company?.(row.id),
          number: row.number,
          closedOn: row.sections,
          portion: portion ?? row.portion,
          at: atIso,
        }),
      );
    }
  }

  /**
   * Между снятием и отцеплением запись могли вернуть (приём, лента) — такая остаётся открытой и в
   * кластере. Не дошедшую до снятия возвращённой считает только то, что её после ответа видели.
   */
  private dropReopened(rows: readonly QueuedRow[]): QueuedRow[] {
    const { database } = this.options;
    const back = rows.filter(
      (row) =>
        this.options.expiredAt(row.id) === undefined &&
        (row.applied === 1 || store.seenSince(database, row)),
    );
    if (back.length === 0) return [...rows];
    store.markReturned(database, back);
    this.counts = undefined;
    const ids = back.map((row) => row.id);
    console.info(JSON.stringify({ msg: 'oracle-sweep-reopened', count: ids.length, ids }));
    return rows.filter((row) => !ids.includes(row.id));
  }

  private detach(rows: readonly QueuedRow[], tally: Tally): void {
    if (this.now() < this.nextWriteMs) return;
    const { database } = this.options;
    const gone = this.dropReopened(rows);
    if (gone.length === 0) return;
    // Отмеченные, но не снятые (служба встала между записями) доснимаются тем же временем.
    for (const row of gone) {
      if (this.options.expiredAt(row.id) !== undefined) continue;
      this.options.expire([row.id], new Date(row.removedMs).toISOString());
    }
    store.markApplied(database, gone);
    this.timed(tally, () => this.options.detach(gone.map((row) => ({ id: row.id, url: row.url }))));
    store.markDetached(database, gone);
    tally.detached += gone.length;
  }

  /** Возвращает снятое обходом, пока снятые записи не вычищены (7 дней). */
  private undo(tally: Tally): void {
    const { database } = this.options;
    if (this.now() < this.nextWriteMs) return;
    const scope = this.options.undoScope?.() ?? sweepUndoScope('undo');
    const left = Math.max(0, scope.numbers - this.totals().returned);
    const rows = store.wholeNumbers(
      store.removedRows(database, scope.lastPortion),
      left,
      this.batch,
    );
    if (rows.length === 0) return;
    // Закрытое после нас другой проверкой открывать нельзя: у неё другое время снятия.
    const ours: QueuedRow[] = [];
    const notReturned = { closedByOther: 0, alreadyOpen: 0, purged: 0 };
    for (const row of rows) {
      const at = this.options.expiredAt(row.id);
      if (at === new Date(row.removedMs).toISOString()) ours.push(row);
      else if (!store.hasRecord(database, row.id)) notReturned.purged += 1;
      else if (at === undefined) notReturned.alreadyOpen += 1;
      else notReturned.closedByOther += 1;
    }
    this.timed(tally, () => void this.options.reinstate(ours.map((row) => row.id)));
    store.markReturned(database, rows);
    this.counts = undefined;
    tally.restored += ours.length;
    console.info(JSON.stringify({ msg: 'oracle-sweep-undo', restored: ours.length, notReturned }));
  }

  private haltedList(mode: AskingMode): string[] {
    const share = this.options.share?.() ?? 60;
    const over = store.haltedNodes(this.options.database, mode, share);
    for (const node of over) {
      if (this.halted.has(node.node)) continue;
      this.halted.add(node.node);
      console.warn(
        JSON.stringify({
          msg: 'oracle-sweep-node-halted',
          ...node,
          lists: this.options.lists().filter((list) => oracleNodeOf(list) === node.node),
        }),
      );
    }
    return over.map((node) => node.node);
  }

  /** `sample` — счёт перед снятием: по пачке на узел, пока не наберётся выборка. */
  private async askNext(
    mode: AskingMode,
    sample: boolean,
    tally: Tally,
  ): Promise<SweepReport['stopped']> {
    if (this.cards.paused()) return 'errors';
    const { database } = this.options;
    if (mode === 'on') {
      const { queued, numbers } = this.totals();
      const room = this.options.limit() - numbers;
      if (room <= 0) return 'limit';
      if (queued >= Math.min(room, QUEUE_LIMIT)) return undefined;
    }
    if (sample && store.countSample(database).judged >= SAMPLE_ANSWERS) return this.counted();
    const { takes, waiting } = this.pick(mode, sample);
    if (mode === 'on') this.exhausted = takes.length === 0 && !waiting;
    if (sample && takes.length === 0 && !waiting) return this.counted();
    await Promise.all(takes.map((take) => this.sweep(mode, take, tally)));
    return undefined;
  }

  private counted(): undefined {
    const { database } = this.options;
    const sample = store.countSample(database);
    store.writeState(database, 'counted', String(sample.judged));
    console.info(
      JSON.stringify({
        msg: 'oracle-sweep-count',
        ...sample,
        closedPercent: sample.judged ? Math.round((sample.closed * 100) / sample.judged) : 0,
        overThreshold: this.haltedList('count'),
      }),
    );
  }

  /** Списки разных отдохнувших узлов: сначала непройденные, потом те, где остались неясные. */
  private pick(mode: AskingMode, sample: boolean): { takes: Take[]; waiting: boolean } {
    const { database } = this.options;
    const skip = new Set(this.haltedList(mode));
    if (sample) for (const node of store.countedNodes(database)) skip.add(node);
    const clock = this.options.clock ?? (() => performance.now());
    const until = clock() + PICK_BUDGET_MS;
    const picked: Take[] = [];
    let waiting = false;
    const add = (lists: readonly string[], group: Group | 'retry', upTo: number) => {
      for (const list of lists) {
        if (picked.length >= upTo) return;
        const node = oracleNodeOf(list);
        if (!node || skip.has(node)) continue;
        if (this.cards.resting(node) || clock() > until) {
          waiting = true;
          continue;
        }
        const own = this.rowsOf(mode, list, group);
        // Пустой список дорожку не занимает.
        if (own.length === 0) {
          if (group !== 'retry') store.saveCursor(database, { mode, group, list }, '', true);
          continue;
        }
        skip.add(node);
        picked.push({ list, group, own });
      }
    };
    const fresh = (group: Group) => {
      const done = store.doneLists(database, mode, group);
      return this.options.lists().filter((list) => !done.has(list));
    };
    const stale = fresh('stale');
    const rest = fresh('rest');
    const mixed = mode === 'on' && this.totals().numbers < PORTIONED_UNTIL;
    add(stale, 'stale', mixed ? MIXED_STALE_LANES : SWEEP_LANES);
    add(rest, 'rest', SWEEP_LANES);
    add(stale, 'stale', SWEEP_LANES);
    if (!sample && stale.length === 0 && rest.length === 0) {
      add(store.unclearLists(database, mode, this.now() - UNCLEAR_REST_MS), 'retry', SWEEP_LANES);
    }
    return { takes: picked, waiting };
  }

  private rowsOf(mode: AskingMode, list: string, group: Group | 'retry'): SweepRow[] {
    const { database } = this.options;
    return group === 'retry'
      ? store.unclearRows(database, mode, list, this.now() - UNCLEAR_REST_MS, ASK_IDS)
      : store.nextRows(database, { mode, group, list }, this.now() - STALE_MS, ASK_IDS);
  }

  private async sweep(mode: AskingMode, { list, group, own }: Take, tally: Tally): Promise<void> {
    const { database } = this.options;
    const node = oracleNodeOf(list)!;
    const key = (number: string) => `${mode}:${node}:${number}`;
    const asked = group === 'retry' ? own : own.filter((row) => !this.seen.has(key(row.number)));
    const numbers = asked.map((row) => row.number);
    if (numbers.length > 0) {
      const rows = [...asked, ...store.siblingRows(database, list, numbers)];
      const { verdicts, sections } = await this.cards.judge(node, numbers, rows);
      store.saveJudgement(database, {
        mode,
        node,
        list,
        verdicts,
        rows,
        sections,
        atMs: this.now(),
      });
      // Очередь выросла: остаток такта считает её заново.
      if (mode === 'on') this.counts = undefined;
      if (this.seen.size > SEEN_LIMIT) this.seen.clear();
      for (const [number, verdict] of verdicts) {
        tally[verdict] += 1;
        if (verdict !== 'unclear') this.seen.add(key(number));
      }
    }
    if (group !== 'retry') {
      store.saveCursor(database, { mode, group, list }, own.at(-1)!.id, false);
    }
  }
}
