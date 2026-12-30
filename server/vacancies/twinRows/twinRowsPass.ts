/** B973: проход по узлам Oracle. Узел читается один раз, номера разбираются пачками. */
import { createHash } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { setImmediate as nextTurn } from 'node:timers/promises';
import { createPassCursor, type PassCursor } from '../../maintenance/passCursor';
import type { WorkdayDetailFetch } from '../detailFetch';
import { askOpen, ASK_NUMBERS } from './twinRowsAsk';
import type { TwinRowsFile } from './twinRowsFile';
import {
  judgeTwins,
  NO_SKIPS,
  twinNodes,
  twinNumbers,
  type TwinBoard,
  type TwinGroup,
  type TwinSkip,
} from './twinRowsPlan';
import { LOCK_LIMIT_MS, removeTwinRows } from './twinRowsStep';

/** Одна карточка с 18 лишними строками писалась 43 мс: крупнее порция подходит близко к пределу. */
const MAX_ROWS = 10;
const FIRST_ROWS = 5;
const MIN_ROWS = 5;
const ROWS_STEP = 5;
const EXAMPLES = 100;
const NO_ANSWER_LIMIT = 3;

export interface TwinTally {
  readonly nodes: number;
  /** Лишние строки, прошедшие все условия; в `on` убранные. */
  readonly rows: number;
  readonly cards: number;
  /** Точное число даёт `count`: в `on` номер, отложенный на следующую порцию, учтётся ещё раз. */
  readonly skipped: Readonly<Record<TwinSkip, number>>;
  /** Площадка не подтвердила, что вакансия открыта. */
  readonly notOpen: number;
  /** Площадка не ответила: узел пропущен до следующего прохода. */
  readonly noAnswer: number;
  /** Карточку уборка изменила бы не только в источниках. */
  readonly refused: number;
  readonly changed: number;
  readonly examples: readonly string[];
}

interface PassState extends TwinTally {
  readonly after: string;
}

const START: PassState = {
  after: '',
  nodes: 0,
  rows: 0,
  cards: 0,
  skipped: NO_SKIPS,
  notOpen: 0,
  noAnswer: 0,
  refused: 0,
  changed: 0,
  examples: [],
};

const isState = (value: unknown): value is PassState =>
  typeof value === 'object' &&
  value !== null &&
  Object.entries(START).every(
    ([key, initial]) => typeof (value as Record<string, unknown>)[key] === typeof initial,
  );

interface NodeWork {
  readonly node: string;
  readonly boards: readonly TwinBoard[];
  readonly numbers: readonly string[];
  readonly silent: number;
}

export interface TwinStep {
  readonly tally: TwinTally;
  readonly node?: string;
  readonly nodeDone: boolean;
  readonly passDone: boolean;
  /** Площадка просит подождать. */
  readonly throttled: boolean;
  /** Спрашивали площадку: после этого пауза, даже если в базу ничего не записано. */
  readonly asked: boolean;
  readonly wrote: boolean;
  readonly lockMs: number;
  readonly portion: number;
}

export interface TwinPassInput {
  readonly db: DatabaseSync;
  readonly mode: 'count' | 'on';
  /** Только этот узел: первая уборка идёт на одном. */
  readonly only?: string;
  readonly file?: TwinRowsFile;
  readonly fetchDetail: WorkdayDetailFetch;
  readonly now?: () => number;
  /** Обслуживание останавливается: после ответа площадки в базу уже не ходить. */
  readonly stopped?: () => boolean;
}

const sumRows = (groups: readonly TwinGroup[]): number =>
  groups.reduce((sum, { extras }) => sum + extras.length, 0);
const cardsOf = (groups: readonly TwinGroup[]): number =>
  new Set(groups.map(({ cardId }) => cardId)).size;
const addSkips = (a: TwinTally['skipped'], b: TwinTally['skipped']): TwinTally['skipped'] =>
  Object.fromEntries(
    Object.entries(a).map(([key, count]) => [key, count + b[key as TwinSkip]]),
  ) as unknown as TwinTally['skipped'];

/** Начинаем с малого, прибавляем, пока запись укладывается в свой предел, иначе вдвое меньше. */
export function nextPortion(rows: number, lockMs: number): number {
  return lockMs > LOCK_LIMIT_MS
    ? Math.max(MIN_ROWS, Math.floor(rows / 2))
    : Math.min(MAX_ROWS, rows + ROWS_STEP);
}

/** Первые номера, чьи лишние строки помещаются в порцию; один берётся всегда. */
function fitting(groups: readonly TwinGroup[], rows: number): readonly TwinGroup[] {
  const over = groups.findIndex(
    (_, index) => index > 0 && sumRows(groups.slice(0, index + 1)) > rows,
  );
  return over === -1 ? groups : groups.slice(0, over);
}

const orderOf = (line: string): string => createHash('sha1').update(line).digest('hex');

/** Сто случайных строк из всех: остаются наименьшие отпечатки, порядок чтения и перезапуск не влияют. */
export function sampled(kept: readonly string[], lines: readonly string[]): readonly string[] {
  return [...kept, ...lines]
    .map((line) => [orderOf(line), line] as const)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .slice(0, EXAMPLES)
    .map(([, line]) => line);
}

const refusedCards = (refused: Readonly<Record<string, number>>): number =>
  Object.values(refused).reduce((sum, count) => sum + count, 0);

export class TwinPass {
  readonly #input: TwinPassInput;
  readonly #now: () => number;
  readonly #cursor: PassCursor<PassState>;
  #state: PassState;
  #work: NodeWork | undefined;
  #portion = FIRST_ROWS;

  constructor(input: TwinPassInput) {
    const { db, mode, only, now = Date.now } = input;
    if (mode === 'on' && !input.file) throw new Error('twin rows: on needs the return file');
    this.#input = input;
    this.#now = now;
    this.#cursor = createPassCursor(db, {
      name: `twin-rows-${mode}${only ? `-${only}` : ''}`,
      version: '2',
      accepts: isState,
    });
    this.#state = this.#cursor.load() ?? START;
  }

  async step(): Promise<TwinStep> {
    this.#work ??= await this.#openNode();
    if (!this.#work) {
      const last = this.#answer({ passDone: true });
      this.#save(START);
      return last;
    }
    const { numbers, boards } = this.#work;
    if (numbers.length === 0) return this.#closeNode(this.#work);
    const verdict = judgeTwins(this.#input.db, boards, numbers.slice(0, ASK_NUMBERS), this.#now());
    const current = { ...this.#work, numbers: numbers.slice(ASK_NUMBERS) };
    this.#work = current;
    this.#skip(verdict.skipped);
    if (this.#input.mode === 'count') return this.#count(verdict.groups);
    return verdict.groups.length === 0 ? this.#answer() : this.#clean(current, verdict.groups);
  }

  #answer(extra: Partial<TwinStep> = {}): TwinStep {
    return {
      tally: this.#state,
      node: this.#work?.node,
      nodeDone: false,
      passDone: false,
      throttled: false,
      asked: false,
      wrote: false,
      lockMs: 0,
      portion: this.#portion,
      ...extra,
    };
  }

  #save(state: PassState): void {
    this.#state = state;
    this.#cursor.save(state);
  }

  #skip(skipped: TwinTally['skipped']): void {
    this.#state = { ...this.#state, skipped: addSkips(this.#state.skipped, skipped) };
  }

  async #openNode(): Promise<NodeWork | undefined> {
    const { db, only } = this.#input;
    const next = [...twinNodes(db)].find(
      ([node]) => node > this.#state.after && (only === undefined || node === only),
    );
    if (!next) return undefined;
    const [node, boards] = next;
    return { node, boards, numbers: await twinNumbers(db, boards, nextTurn), silent: 0 };
  }

  #closeNode({ node }: NodeWork): TwinStep {
    this.#save({ ...this.#state, after: node, nodes: this.#state.nodes + 1 });
    this.#work = undefined;
    return this.#answer({ node, nodeDone: true });
  }

  #count(groups: readonly TwinGroup[]): TwinStep {
    const { examples, rows, cards } = this.#state;
    const lines = groups.flatMap(({ extras, keeper }) =>
      extras.map((extra) => `${extra} → ${keeper.id}`),
    );
    this.#state = {
      ...this.#state,
      rows: rows + lines.length,
      cards: cards + cardsOf(groups),
      examples: sampled(examples, lines),
    };
    return this.#answer();
  }

  /** Отказ или молчание ничего не решают; после трёх подряд узел ждёт следующего прохода. */
  #silent(current: NodeWork, asked: readonly string[]): TwinStep {
    const silent = current.silent + 1;
    this.#state = { ...this.#state, noAnswer: this.#state.noAnswer + 1 };
    const numbers = silent >= NO_ANSWER_LIMIT ? [] : [...current.numbers, ...asked];
    this.#work = { ...current, silent, numbers };
    return this.#answer({ asked: true });
  }

  async #clean(current: NodeWork, all: readonly TwinGroup[]): Promise<TwinStep> {
    const groups = fitting(all, this.#portion);
    const asked = groups.map(({ number }) => number);
    const later = all.slice(groups.length).map(({ number }) => number);
    const rest = { ...current, numbers: [...later, ...current.numbers] };
    const open = await askOpen(this.#input.fetchDetail, groups);
    // Пока площадка отвечала, служба могла начать остановку, а соединение — занять другой ход.
    if (this.#input.stopped?.() || this.#input.db.isTransaction) {
      this.#work = { ...rest, numbers: [...asked, ...rest.numbers] };
      return this.#answer({ asked: true });
    }
    if (open === 'throttled') {
      this.#work = { ...rest, numbers: [...asked, ...rest.numbers] };
      return this.#answer({ asked: true, throttled: true });
    }
    if (open === 'no-answer') return this.#silent(rest, asked);
    const confirmed = groups.filter(({ number }) => open.has(number));
    this.#work = { ...rest, silent: 0 };
    const notOpen = this.#state.notOpen + sumRows(groups) - sumRows(confirmed);
    this.#state = { ...this.#state, notOpen };
    return confirmed.length === 0
      ? this.#answer({ asked: true })
      : this.#remove(this.#work, confirmed);
  }

  #remove(current: NodeWork, groups: readonly TwinGroup[]): TwinStep {
    const { node, boards, numbers } = current;
    const { db, file } = this.#input;
    const result = removeTwinRows({ db, file: file!, node, boards, groups, now: this.#now() });
    this.#work = {
      ...current,
      numbers: [...result.left.map(({ number }) => number), ...numbers],
    };
    const { rows, cards, refused, changed } = this.#state;
    this.#state = {
      ...this.#state,
      rows: rows + result.removed,
      cards: cards + result.cards,
      refused: refused + refusedCards(result.refused),
      changed: changed + result.changed,
    };
    const portion = this.#portion;
    this.#portion = nextPortion(portion, result.lockMs);
    return this.#answer({ asked: true, wrote: true, lockMs: result.lockMs, portion });
  }
}
