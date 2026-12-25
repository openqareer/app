import type { DatabaseSync } from 'node:sqlite';

import { asksToWait, type WorkdayDetailFetch } from './detailFetch';
import { oracleCard, oracleDetailUrl } from './freehire/oracleBulkDetail';
import { asArray, record, text } from './jsonVacancyRecord';
import * as store from './oracleSweepStore';
import type { AskingMode, Group, QueuedRow, SweepRow, Verdict } from './oracleSweepStore';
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

/** Сколько разных вакансий всего разрешено снять; пусто — первая порция 50. */
export function sweepLimit(raw: string | undefined): number {
  return /^\d{1,7}$/u.test(raw ?? '') ? Number(raw) : 50;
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
const ASK_IDS = 48;
const QUEUE_LIMIT = 500;
/** Не больше трёх запросов в минуту на узел. */
const REQUEST_REST_MS = 20_000;
const ANSWER_TTL_MS = 6 * 60 * 60_000;
const CONTROL_TTL_MS = 60 * 60_000;
const UNCLEAR_REST_MS = 60 * 60_000;
const ERROR_WINDOW = 100;
const ERROR_LIMIT = 10;
const ERROR_PAUSE_MS = 60 * 60_000;
const ERROR_STRIKES = 3;
/** Дольше не виденная запись идёт в первую группу. */
const STALE_MS = 7 * 24 * 60 * 60_000;
/** До этого числа снятых берутся обе группы, чтобы проверка руками видела не только лёгкие. */
const MIXED_UNTIL = 200;
const MIXED_STALE_LANES = 2;
/** Память об уже спрошенных номерах: открытые вердикты в базу не пишутся. */
const SEEN_LIMIT = 400_000;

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
  readonly stopped?: 'limit' | 'errors' | 'wal' | 'slow';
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

const siteOf = (base: string): string => base.split('|')[1] ?? base;

export class OracleSweep {
  private running = false;
  private walStopped = false;
  private batch = SWEEP_BATCH;
  private nextWriteMs = 0;
  private stalledUntil = 0;
  private readonly seen = new Set<string>();
  private readonly restingNodes = new Map<string, number>();
  private readonly halted = new Set<string>();
  private readonly controls = new Map<string, { id: string; at: number }>();
  private recent: boolean[] = [];
  private strikes = 0;
  private pausedUntil = 0;

  constructor(private readonly options: OracleSweepOptions) {
    options.database.exec(store.SWEEP_TABLES);
  }

  private now(): number {
    return (this.options.now ?? Date.now)();
  }

  async step(): Promise<SweepReport | undefined> {
    const mode = this.options.mode();
    if (mode === 'off' || this.running) return undefined;
    this.running = true;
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
      const counts = store.removalCounts(this.options.database);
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
    // Отцепление идёт своим тактом, снятие в нём не пишет.
    const waiting = store.undetachedRows(this.options.database, this.batch);
    if (waiting.length > 0) this.detach(waiting, tally);
    else if (mode === 'redo') this.redo(tally);
    else if (mode === 'on') this.remove(tally);
    return mode === 'redo' ? undefined : this.askNext(mode, tally);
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

  private remove(tally: Tally): void {
    const { database } = this.options;
    if (this.now() < this.nextWriteMs) return;
    store.dropStaleQueue(database, this.now() - ANSWER_TTL_MS);
    const limit = this.options.limit();
    const room = Math.max(0, limit - store.removalCounts(database).numbers);
    const queued = store.queuedRows(database, this.haltedList('on'));
    this.expireRows(store.wholeNumbers(queued, room, this.batch), tally, limit);
  }

  /** Снять заново то, что возвращали на проверку. */
  private redo(tally: Tally): void {
    if (this.now() < this.nextWriteMs) return;
    const returned = store.returnedRows(this.options.database);
    this.expireRows(store.wholeNumbers(returned, this.batch, this.batch), tally);
  }

  private expireRows(rows: readonly QueuedRow[], tally: Tally, portion?: number): void {
    if (rows.length === 0) return;
    const at = this.now();
    const atIso = new Date(at).toISOString();
    this.timed(tally, () =>
      this.options.expire(
        rows.map((row) => row.id),
        atIso,
      ),
    );
    store.markRemoved(this.options.database, rows, at, portion);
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

  private detach(rows: readonly QueuedRow[], tally: Tally): void {
    if (this.now() < this.nextWriteMs) return;
    this.timed(tally, () => this.options.detach(rows.map((row) => ({ id: row.id, url: row.url }))));
    store.markDetached(this.options.database, rows);
    tally.detached += rows.length;
  }

  /** Возвращает снятое обходом, пока снятые записи не вычищены (7 дней). */
  private undo(tally: Tally): void {
    const { database } = this.options;
    if (this.now() < this.nextWriteMs) return;
    const scope = this.options.undoScope?.() ?? sweepUndoScope('undo');
    const left = Math.max(0, scope.numbers - store.removalCounts(database).returned);
    const rows = store.wholeNumbers(
      store.removedRows(database, scope.lastPortion),
      left,
      this.batch,
    );
    if (rows.length === 0) return;
    // Закрытое после нас другой проверкой открывать нельзя: у неё другое время снятия.
    const ours = rows.filter(
      (row) => this.options.expiredAt(row.id) === new Date(row.removedMs).toISOString(),
    );
    this.timed(tally, () => void this.options.reinstate(ours.map((row) => row.id)));
    store.markReturned(database, rows);
    tally.restored += ours.length;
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

  private async askNext(mode: AskingMode, tally: Tally): Promise<SweepReport['stopped']> {
    if (this.strikes >= ERROR_STRIKES || this.now() < this.pausedUntil) return 'errors';
    if (mode === 'on') {
      const { queued, numbers } = store.removalCounts(this.options.database);
      const room = this.options.limit() - numbers;
      if (room <= 0) return 'limit';
      if (queued >= Math.min(room, QUEUE_LIMIT)) return undefined;
    }
    await Promise.all(this.pick(mode).map((take) => this.sweep(mode, take, tally)));
    return undefined;
  }

  /** Списки разных отдохнувших узлов: сначала непройденные, потом те, где остались неясные. */
  private pick(mode: AskingMode): Take[] {
    const { database } = this.options;
    const skip = new Set(this.haltedList(mode));
    const picked: Take[] = [];
    const add = (lists: readonly string[], group: Group | 'retry', upTo: number) => {
      for (const list of lists) {
        if (picked.length >= upTo) return;
        const node = oracleNodeOf(list);
        if (!node || skip.has(node) || (this.restingNodes.get(node) ?? 0) > this.now()) continue;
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
    const mixed = mode === 'on' && store.removalCounts(database).numbers < MIXED_UNTIL;
    add(stale, 'stale', mixed ? MIXED_STALE_LANES : SWEEP_LANES);
    add(rest, 'rest', SWEEP_LANES);
    add(stale, 'stale', SWEEP_LANES);
    if (stale.length === 0 && rest.length === 0) {
      add(store.unclearLists(database, mode, this.now() - UNCLEAR_REST_MS), 'retry', SWEEP_LANES);
    }
    return picked;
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
      const { verdicts, sections } = await this.judge(node, numbers, rows);
      store.saveJudgement(database, {
        mode,
        node,
        list,
        verdicts,
        rows,
        sections,
        atMs: this.now(),
      });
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

  /**
   * «Закрыта» — только если «нет» ответили все разделы, где номер у нас лежит, и все остальные
   * известные разделы узла: вакансию старше 30 дней приём обратно уже не возьмёт.
   */
  private async judge(
    node: string,
    numbers: readonly string[],
    rows: readonly SweepRow[],
  ): Promise<{ verdicts: Map<string, Verdict>; sections: Map<string, string[]> }> {
    const verdicts = new Map<string, Verdict>();
    const sections = new Map<string, string[]>();
    const bases = new Map<string, Map<string, string>>();
    const ids = new Map<string, string>();
    for (const row of rows) {
      const card = row.url ? oracleCard(row.url) : undefined;
      // Адрес не разобран: этот раздел спросить нечем, значит про вакансию ничего не известно.
      if (!card) verdicts.set(row.number, 'unclear');
      else {
        ids.set(row.number, card.id);
        bases.set(card.base, (bases.get(card.base) ?? new Map()).set(row.number, card.id));
      }
    }
    let requests = 0;
    const askAll = async (base: string, wanted: [string, string][], extra: boolean) => {
      for (let start = 0; start < wanted.length; start += ASK_IDS) {
        const chunk = wanted.slice(start, start + ASK_IDS);
        const answer = await this.ask(
          base,
          chunk.map(([, id]) => id),
        );
        requests += answer.requests;
        // В лишнем разделе без единой вакансии открытой нашей быть не может.
        if (extra && answer.empty) continue;
        for (const [number, id] of chunk) {
          if (!answer.present) verdicts.set(number, 'unclear');
          else if (answer.present.has(id)) verdicts.set(number, 'open');
          else sections.set(number, [...(sections.get(number) ?? []), siteOf(base)]);
        }
      }
    };
    const undecided = (from: Map<string, string>) =>
      [...from].filter(([number]) => !verdicts.has(number));
    for (const [base, own] of bases) await askAll(base, undecided(own), false);
    const known = new Set([...bases.keys()].map((base) => base.toLowerCase()));
    for (const base of this.options.sections?.(node) ?? []) {
      if (known.has(base.toLowerCase())) continue;
      known.add(base.toLowerCase());
      await askAll(base, undecided(ids), true);
    }
    for (const number of numbers) if (!verdicts.has(number)) verdicts.set(number, 'closed');
    this.restingNodes.set(node, this.now() + requests * REQUEST_REST_MS);
    return { verdicts, sections };
  }

  /** Живая карточка раздела из его списка. `empty` — список ответил и пуст. */
  private async control(base: string): Promise<{ id?: string; empty?: boolean; requests: number }> {
    const known = this.controls.get(base);
    if (known && this.now() - known.at < CONTROL_TTL_MS) return { id: known.id, requests: 0 };
    const [origin, site] = base.split('|');
    const body = await this.request(
      `${origin}/hcmRestApi/resources/latest/recruitingCEJobRequisitions` +
        `?onlyData=true&expand=requisitionList&finder=findReqs;siteNumber=${site},limit=1`,
    );
    const list = asArray(record(asArray(body?.items)?.[0]).requisitionList);
    const id = text(record(list?.[0]).Id);
    this.note(list !== undefined);
    if (!id) return { requests: 1, empty: list?.length === 0 };
    this.controls.set(base, { id, at: this.now() });
    return { id, requests: 1 };
  }

  private async ask(
    base: string,
    ids: readonly string[],
  ): Promise<{ present?: ReadonlySet<string>; empty?: boolean; requests: number }> {
    const control = await this.control(base);
    if (!control.id) return { requests: control.requests, empty: control.empty };
    const body = await this.request(oracleDetailUrl(base, [...new Set([control.id, ...ids])]));
    const cards = body && body.hasMore !== true ? asArray(body.items) : undefined;
    const present = new Set((cards ?? []).map((card) => text(record(card).Id)));
    const trusted = present.has(control.id);
    if (!trusted) this.controls.delete(base);
    this.note(trusted);
    return { ...(trusted ? { present } : {}), requests: control.requests + 1 };
  }

  /** `undefined` — ответа нет: 302 на чужую страницу, отказ, таймаут. */
  private async request(url: string): Promise<Record<string, unknown> | undefined> {
    try {
      const response = await this.options.fetchDetail(url, 'json');
      if (asksToWait(response, false) || response.status !== 200) return undefined;
      return record(response.payload);
    } catch {
      return undefined;
    }
  }

  private note(clear: boolean): void {
    this.recent = [...this.recent, clear].slice(-ERROR_WINDOW);
    if (this.recent.filter((ok) => !ok).length >= ERROR_LIMIT) {
      this.recent = [];
      this.strikes += 1;
      this.pausedUntil = this.now() + ERROR_PAUSE_MS;
    } else if (this.recent.length === ERROR_WINDOW) this.strikes = 0;
  }
}
