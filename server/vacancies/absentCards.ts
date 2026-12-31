import type { DatabaseSync } from 'node:sqlite';

import { ADP_ABSENCE_CHECK } from './adpAbsenceCheck';
import { adpRemovalsHeld, isAdpMyJobsSource } from './adpMyJobsRemovals';
import { asksToWait, type WorkdayDetailFetch } from './detailFetch';
import { detailTextSourceFor, type DetailTextSource } from './detailTextSources';
import { DEFAULT_THROTTLE_PAUSE_MS } from './textFillPacing';
import type { VacancyLink } from './vacancyPoolStore';

/**
 * B911: карточка Oracle, пропавшая из полного списка, не удаляется, а спрашивается. Замер 25.12:
 * из 60 снятых по списку 11 площадка отдавала без даты начала, и у всех открывалась форма отклика.
 * Снимает только пустой ответ, и только когда в той же пачке вернулась карточка из свежего списка.
 */
export const ABSENT_QUEUE_TABLE = `
CREATE TABLE IF NOT EXISTS vacancy_absent_queue (
  vacancy_id TEXT PRIMARY KEY,
  source_id TEXT NOT NULL,
  host TEXT NOT NULL,
  base TEXT NOT NULL,
  card_id TEXT NOT NULL,
  queued_at TEXT NOT NULL,
  next_ms INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS vacancy_absent_queue_due ON vacancy_absent_queue(next_ms);
CREATE INDEX IF NOT EXISTS vacancy_absent_queue_base ON vacancy_absent_queue(base, next_ms);
CREATE INDEX IF NOT EXISTS vacancy_absent_queue_card ON vacancy_absent_queue(host, card_id);
CREATE TABLE IF NOT EXISTS vacancy_absent_control (
  source_id TEXT NOT NULL,
  card_id TEXT NOT NULL,
  base TEXT NOT NULL,
  read_at TEXT NOT NULL,
  PRIMARY KEY (source_id, card_id)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS vacancy_absent_control_base ON vacancy_absent_control(base, read_at);
CREATE TABLE IF NOT EXISTS vacancy_absent_first (
  host TEXT NOT NULL,
  card_id TEXT NOT NULL,
  seen_ms INTEGER NOT NULL,
  PRIMARY KEY (host, card_id)
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS vacancy_absent_day (
  host TEXT PRIMARY KEY,
  day INTEGER NOT NULL,
  removed INTEGER NOT NULL
) WITHOUT ROWID;
`;

const DAY_MS = 24 * 60 * 60_000;
const KEPT_RECHECK_MS = 3 * DAY_MS;
const NO_ANSWER_RETRY_MS = 60 * 60_000;
const DUE_ROWS = 200;

/** Что сказала площадка о пачке; `undefined` — ответа нет. */
export type AbsenceAnswer =
  | { readonly present: ReadonlySet<string>; readonly unanswered?: ReadonlySet<string> }
  | 'throttled'
  | undefined;

export interface AbsenceTools {
  readonly fetchDetail: WorkdayDetailFetch;
  readonly fetchAdp: typeof fetch;
  readonly pause: (ms: number) => Promise<unknown>;
}

/** Как площадку спросить о пропавших из списка. */
export interface AbsenceCheck {
  /** Карточек в пачке, не считая контрольной. */
  readonly batch: number;
  /** Снимать лишь после второго «нет» не раньше этого срока; без поля — с первого. */
  readonly secondPassMs?: number;
  /** Не больше стольких снятий площадки за сутки; остальные ждут следующих. */
  readonly removalsPerDay?: number;
  readonly throttlePauseMs?: number;
  key(vacancy: { url: string }): { base: string; id: string } | undefined;
  ask(base: string, ids: readonly string[], tools: AbsenceTools): Promise<AbsenceAnswer>;
}

/** Ещё одно место в пачке занимает контрольная карточка. */
const BULK_CARDS = 49;

function bulkCheck(source: DetailTextSource): AbsenceCheck {
  const bulk = source.bulk!;
  return {
    batch: BULK_CARDS,
    throttlePauseMs: source.throttlePauseMs,
    key: (vacancy) => bulk.key(vacancy),
    async ask(base, ids, { fetchDetail }) {
      const response = await fetchDetail(bulk.url(base, ids), source.format);
      if (asksToWait(response, source.backoffOn403 === true)) return 'throttled';
      if (response.status !== 200) return undefined;
      const read = bulk.read(response.payload);
      return read && !read.truncated ? { present: new Set(read.texts.keys()) } : undefined;
    },
  };
}

function confirmable(sourceId: string): AbsenceCheck | undefined {
  if (isAdpMyJobsSource(sourceId)) {
    return adpRemovalsHeld(sourceId) ? undefined : ADP_ABSENCE_CHECK;
  }
  const source = detailTextSourceFor(sourceId);
  return source?.bulk?.verdict ? bulkCheck(source) : undefined;
}

/** У этих источников пропажа из списка сама по себе ничего не снимает. */
export function confirmsAbsence(sourceId: string): boolean {
  return confirmable(sourceId) !== undefined;
}

interface AbsentRow {
  readonly id: string;
  readonly url: string | null;
}

function cardOf(sourceId: string, url: string | null) {
  return url ? confirmable(sourceId)?.key({ url }) : undefined;
}

/** Сколько карточек свежего списка помнить про запас: контрольная сама может закрыться. */
const CONTROLS_PER_SOURCE = 5;

/**
 * Запоминает несколько карточек только что прочитанного списка. Искать их во время хода нельзя:
 * замер прода 25.12 — 0,8 с на одну доску из 10 тыс. строк.
 */
export function rememberControls(database: DatabaseSync, sourceId: string, readAt: string): void {
  if (!confirmsAbsence(sourceId)) return;
  const rows = database
    .prepare(
      `SELECT i.url FROM vacancy_pool p JOIN vacancy_pool_index i ON i.id = p.id
        WHERE p.source_id = ? AND p.stored_at >= ? AND p.expired_at IS NULL LIMIT ?`,
    )
    .all(sourceId, readAt, CONTROLS_PER_SOURCE) as { url: string | null }[];
  const cards = rows.flatMap((row) => cardOf(sourceId, row.url) ?? []);
  // Пустой список контрольных не даёт; прежние остаются и новым пропажам не подойдут по дате.
  if (cards.length === 0) return;
  database.prepare('DELETE FROM vacancy_absent_control WHERE source_id = ?').run(sourceId);
  const add = database.prepare('INSERT OR REPLACE INTO vacancy_absent_control VALUES (?, ?, ?, ?)');
  for (const card of cards) add.run(sourceId, card.id, card.base, readAt);
}

/** Ставит пропавших в очередь. */
export function queueAbsent(
  database: DatabaseSync,
  sourceId: string,
  rows: readonly AbsentRow[],
  readAt: string,
  boardBase?: string,
): void {
  // Уже стоящая в очереди держит свой срок; вернувшаяся в список и пропавшая снова — заново.
  const add = database.prepare(
    `INSERT INTO vacancy_absent_queue VALUES (?, ?, ?, ?, ?, ?, 0)
     ON CONFLICT(vacancy_id) DO UPDATE SET queued_at = excluded.queued_at, next_ms = 0
      WHERE (SELECT stored_at FROM vacancy_pool WHERE id = excluded.vacancy_id) >= queued_at`,
  );
  const park = database.prepare(
    `INSERT OR IGNORE INTO vacancy_absent_queue VALUES (?, ?, '', '', ?, ?, ?)`,
  );
  for (const row of rows) {
    const card = cardOf(sourceId, row.url);
    if (card) {
      const host = card.base.split('|')[0]!;
      // Раздел спрашивается как у доски, только на той же площадке.
      const base = boardBase?.startsWith(`${host}|`) ? boardBase : card.base;
      add.run(row.id, sourceId, host, base, card.id, readAt);
    }
    // Адрес не разобран — спросить нечем: запись остаётся открытой и стоит в очереди без срока.
    else park.run(row.id, sourceId, row.id, readAt, Number.MAX_SAFE_INTEGER);
  }
}

/**
 * Пропавшие из старого списка: их чтение — чтение доски того же узла, поэтому раздел и
 * контрольная берутся у неё. Нет свежей контрольной — записи ждут в очереди.
 */
export function queueOldList(
  database: DatabaseSync,
  oldId: string,
  rows: readonly AbsentRow[],
  boardId: string,
  atIso: string,
): void {
  const board = database
    .prepare(
      `SELECT base, read_at AS readAt FROM vacancy_absent_control
        WHERE source_id = ? ORDER BY read_at DESC LIMIT 1`,
    )
    .get(boardId) as { base: string; readAt: string } | undefined;
  database.exec('BEGIN IMMEDIATE');
  try {
    queueAbsent(database, oldId, rows, board?.readAt ?? atIso, board?.base);
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

interface Entry {
  readonly vacancy_id: string;
  readonly source_id: string;
  readonly host: string;
  readonly base: string;
  readonly card_id: string;
  readonly queued_at: string;
  readonly url: string | null;
}

export interface AbsentReport {
  readonly asked: number;
  readonly removed: number;
  readonly kept: number;
  /** Ничего не решено: нет контрольной, отказ или ошибка. */
  readonly undecided: number;
}

const NOTHING: AbsentReport = { asked: 0, removed: 0, kept: 0, undecided: 0 };

export interface AbsentConfirmOptions {
  readonly database: DatabaseSync;
  /** Закрывает записи и отцепляет их от кластеров. */
  readonly expire: (links: readonly VacancyLink[], atIso: string) => unknown;
  readonly fetchDetail: WorkdayDetailFetch;
  readonly fetchAdp?: typeof fetch;
  readonly pause?: (ms: number) => Promise<unknown>;
  /** Пачек за такт; ноль — проверка выключена, карточки остаются. */
  readonly perTurn: number;
  readonly now?: () => number;
}

/** Ходы проверки пропавших: по пачке на площадку, не больше `perTurn` за ход. */
export class AbsentConfirm {
  private running = false;
  /** Площадки, попросившие паузу: пропавшие, вставшие в очередь позже, тоже ждут. */
  private readonly resting = new Map<string, number>();
  private revived = false;

  constructor(private readonly options: AbsentConfirmOptions) {}

  /** Строки с неразобранным адресом: ждут без срока, и без журнала копились бы незаметно. */
  unparsed(): { readonly count: number; readonly sources: readonly string[] } {
    // Закрытые, удалённые и вернувшиеся в список сроком не выбираются — выходят здесь.
    this.options.database
      .prepare(
        `DELETE FROM vacancy_absent_queue WHERE next_ms = ? AND NOT EXISTS (
           SELECT 1 FROM vacancy_pool p WHERE p.id = vacancy_absent_queue.vacancy_id
              AND p.expired_at IS NULL AND p.stored_at < vacancy_absent_queue.queued_at)`,
      )
      .run(Number.MAX_SAFE_INTEGER);
    const rows = this.options.database
      .prepare(
        `SELECT source_id AS sourceId, count(*) AS n FROM vacancy_absent_queue
          WHERE next_ms = ? GROUP BY source_id ORDER BY n DESC`,
      )
      .all(Number.MAX_SAFE_INTEGER) as { sourceId: string; n: number }[];
    return {
      count: rows.reduce((sum, row) => sum + row.n, 0),
      sources: rows.slice(0, 10).map((row) => row.sourceId),
    };
  }

  async step(): Promise<AbsentReport> {
    if (this.running || this.options.perTurn === 0) return NOTHING;
    this.running = true;
    try {
      this.revive();
      let total = NOTHING;
      for (let turn = 0; turn < this.options.perTurn; turn += 1) {
        const batch = this.nextBatch();
        if (!batch) break;
        const report = await this.ask(batch);
        total = {
          asked: total.asked + report.asked,
          removed: total.removed + report.removed,
          kept: total.kept + report.kept,
          undecided: total.undecided + report.undecided,
        };
      }
      return total;
    } finally {
      this.running = false;
    }
  }

  /** Раз за жизнь службы: разбор мог научиться виду адреса, который раньше не брал. */
  private revive(): void {
    if (this.revived) return;
    const { database } = this.options;
    const parked = database
      .prepare(
        `SELECT q.vacancy_id, q.source_id, i.url FROM vacancy_absent_queue q
           JOIN vacancy_pool_index i ON i.id = q.vacancy_id WHERE q.next_ms = ?`,
      )
      .all(Number.MAX_SAFE_INTEGER) as unknown as Entry[];
    const put = database.prepare(
      'UPDATE vacancy_absent_queue SET host = ?, base = ?, card_id = ?, next_ms = 0 WHERE vacancy_id = ?',
    );
    for (const entry of parked) {
      const card = cardOf(entry.source_id, entry.url);
      if (card) put.run(card.base.split('|')[0]!, card.base, card.id, entry.vacancy_id);
    }
    this.revived = true;
  }

  private now(): number {
    return (this.options.now ?? Date.now)();
  }

  private restingHosts(): string[] {
    for (const [host, until] of this.resting) {
      if (until <= this.now()) this.resting.delete(host);
    }
    return [...this.resting.keys()];
  }

  /** Пропавшие одной площадки; вернувшиеся в список и уже снятые из очереди выходят. */
  private nextBatch(): Entry[] | undefined {
    const { database } = this.options;
    const head = database
      .prepare(
        `SELECT base FROM vacancy_absent_queue
          WHERE next_ms <= ? AND host NOT IN (SELECT value FROM json_each(?))
          ORDER BY next_ms LIMIT 1`,
      )
      .get(this.now(), JSON.stringify(this.restingHosts())) as { base: string } | undefined;
    if (!head) return undefined;
    const due = database
      .prepare(
        `SELECT q.*, i.url, p.id IS NULL OR p.expired_at IS NOT NULL OR p.stored_at >= q.queued_at AS done
           FROM vacancy_absent_queue q
           LEFT JOIN vacancy_pool p ON p.id = q.vacancy_id
           LEFT JOIN vacancy_pool_index i ON i.id = q.vacancy_id
          WHERE q.base = ? AND q.next_ms <= ? ORDER BY q.next_ms LIMIT ?`,
      )
      .all(head.base, this.now(), DUE_ROWS) as unknown as (Entry & { done: number })[];
    const drop = database.prepare('DELETE FROM vacancy_absent_queue WHERE vacancy_id = ?');
    for (const entry of due) if (entry.done) drop.run(entry.vacancy_id);
    const open = due.filter((entry) => !entry.done);
    const size = open[0] ? (confirmable(open[0].source_id)?.batch ?? BULK_CARDS) : 0;
    const cards = new Set([...new Set(open.map((entry) => entry.card_id))].slice(0, size));
    return open.filter((entry) => cards.has(entry.card_id));
  }

  /** Карточка той же площадки из списка не старее того, где пропали эти. */
  private controlFor(batch: readonly Entry[]): string | undefined {
    const since = batch.map((entry) => entry.queued_at).sort()[0]!;
    const { host, base } = batch[0]!;
    const row = this.options.database
      .prepare(
        `SELECT card_id FROM vacancy_absent_control c
          WHERE base = ? AND read_at >= ? AND NOT EXISTS (
            SELECT 1 FROM vacancy_absent_queue q WHERE q.host = ? AND q.card_id = c.card_id)
          ORDER BY read_at DESC LIMIT 1`,
      )
      .get(base, since, host) as { card_id: string } | undefined;
    return row?.card_id;
  }

  /** Контрольная не пришла в полном ответе: в следующий раз берётся другая. */
  private forgetControl(base: string, cardId: string): void {
    this.options.database
      .prepare('DELETE FROM vacancy_absent_control WHERE base = ? AND card_id = ?')
      .run(base, cardId);
  }

  private postpone(entries: readonly Entry[], delayMs: number): void {
    const statement = this.options.database.prepare(
      'UPDATE vacancy_absent_queue SET next_ms = ? WHERE host = ? AND card_id = ?',
    );
    for (const entry of entries) {
      statement.run(this.now() + delayMs, entry.host, entry.card_id);
    }
  }

  private async ask(batch: readonly Entry[]): Promise<AbsentReport> {
    if (batch.length === 0) return NOTHING;
    const check = confirmable(batch[0]!.source_id);
    const control = check && this.controlFor(batch);
    const cards = [...new Set(batch.map((entry) => entry.card_id))];
    const undecided = { ...NOTHING, asked: cards.length, undecided: cards.length };
    if (!check || !control) {
      this.postpone(batch, NO_ANSWER_RETRY_MS);
      return { ...undecided, asked: 0 };
    }
    const answer = await this.answer(check, batch[0]!.base, [control, ...cards]);
    const { host } = batch[0]!;
    if (answer === 'throttled') {
      this.resting.set(host, this.now() + (check.throttlePauseMs ?? DEFAULT_THROTTLE_PAUSE_MS));
      return undecided;
    }
    if (!answer?.present.has(control)) {
      if (answer) this.forgetControl(batch[0]!.base, control);
      this.postpone(batch, NO_ANSWER_RETRY_MS);
      return undecided;
    }
    const { present, unanswered = new Set<string>() } = answer;
    const kept = batch.filter((entry) => present.has(entry.card_id));
    if (kept.length > 0) this.postpone(kept, KEPT_RECHECK_MS);
    for (const entry of kept) this.forgetFirst(entry);
    const silent = batch.filter((entry) => unanswered.has(entry.card_id));
    if (silent.length > 0) this.postpone(silent, NO_ANSWER_RETRY_MS);
    const absent = batch.filter(
      (entry) => !present.has(entry.card_id) && !unanswered.has(entry.card_id),
    );
    const gone = this.withinDay(
      check,
      host,
      [...new Set(this.confirmedTwice(check, absent))],
      absent,
    );
    await this.remove(host, gone);
    return {
      asked: cards.length,
      removed: gone.length,
      kept: new Set(kept.map((entry) => entry.card_id)).size,
      undecided: cards.length - gone.length - new Set(kept.map((entry) => entry.card_id)).size,
    };
  }

  private async answer(
    check: AbsenceCheck,
    base: string,
    ids: readonly string[],
  ): Promise<AbsenceAnswer> {
    const { fetchDetail, fetchAdp = fetch, pause = sleep } = this.options;
    try {
      return await check.ask(base, ids, { fetchDetail, fetchAdp, pause });
    } catch {
      return undefined;
    }
  }

  /** Номера, которые пора снять: остальные запоминают первое «нет» и ждут второго. */
  private confirmedTwice(check: AbsenceCheck, absent: readonly Entry[]): string[] {
    const wait = check.secondPassMs;
    if (wait === undefined) return absent.map((entry) => entry.card_id);
    const { database } = this.options;
    const read = database.prepare(
      'SELECT seen_ms AS seenMs FROM vacancy_absent_first WHERE host = ? AND card_id = ?',
    );
    const write = database.prepare('INSERT OR REPLACE INTO vacancy_absent_first VALUES (?, ?, ?)');
    const gone: string[] = [];
    for (const entry of absent) {
      const row = read.get(entry.host, entry.card_id) as { seenMs: number } | undefined;
      // Отметка старше постановки в очередь — от прошлой пропажи, с тех пор карточка была в списке.
      const first = row && row.seenMs >= Date.parse(entry.queued_at) ? row.seenMs : undefined;
      if (first === undefined) write.run(entry.host, entry.card_id, this.now());
      if (first !== undefined && this.now() - first >= wait) {
        gone.push(entry.card_id);
      } else {
        this.postpone([entry], (first ?? this.now()) + wait - this.now());
      }
    }
    return gone;
  }

  /** Снятия в пределах суток площадки; не поместившиеся ждут завтра и пишутся в журнал. */
  private withinDay(
    check: AbsenceCheck,
    host: string,
    cards: readonly string[],
    absent: readonly Entry[],
  ): string[] {
    const limit = check.removalsPerDay;
    if (limit === undefined || cards.length === 0) return [...cards];
    const { database } = this.options;
    const day = Math.floor(this.now() / DAY_MS);
    const row = database
      .prepare('SELECT day, removed FROM vacancy_absent_day WHERE host = ?')
      .get(host) as { day: number; removed: number } | undefined;
    const used = row?.day === day ? row.removed : 0;
    const allowed = cards.slice(0, Math.max(0, limit - used));
    database
      .prepare('INSERT OR REPLACE INTO vacancy_absent_day VALUES (?, ?, ?)')
      .run(host, day, used + allowed.length);
    const held = absent.filter(
      (entry) => cards.includes(entry.card_id) && !allowed.includes(entry.card_id),
    );
    if (held.length > 0) {
      this.postpone(held, (day + 1) * DAY_MS - this.now());
      console.info(
        JSON.stringify({ event: 'pool_absent_held', host, held: held.length, removedToday: used }),
      );
    }
    for (const entry of absent) if (allowed.includes(entry.card_id)) this.forgetFirst(entry);
    return allowed;
  }

  private forgetFirst({ host, card_id }: Entry): void {
    this.options.database
      .prepare('DELETE FROM vacancy_absent_first WHERE host = ? AND card_id = ?')
      .run(host, card_id);
  }

  /** Все доски площадки с этим номером снимаются одним ответом; снятие остаётся в журнале. */
  private async remove(host: string, cardIds: readonly string[]): Promise<void> {
    const { database, expire } = this.options;
    const find = database.prepare(
      `SELECT q.vacancy_id, q.source_id, i.url FROM vacancy_absent_queue q
         JOIN vacancy_pool p ON p.id = q.vacancy_id
         LEFT JOIN vacancy_pool_index i ON i.id = q.vacancy_id
        WHERE q.host = ? AND q.card_id = ? AND p.expired_at IS NULL AND p.stored_at < q.queued_at`,
    );
    const rows = cardIds.flatMap((card) => find.all(host, card) as unknown as Entry[]);
    await expire(
      rows.map((row) => ({ id: row.vacancy_id, url: row.url ?? '' })),
      new Date(this.now()).toISOString(),
    );
    const drop = database.prepare(
      'DELETE FROM vacancy_absent_queue WHERE host = ? AND card_id = ?',
    );
    for (const card of cardIds) drop.run(host, card);
    for (const row of rows) {
      console.info(
        JSON.stringify({
          event: 'pool_absent_removed',
          sourceId: row.source_id,
          id: row.vacancy_id,
          url: row.url ?? '',
          reason: 'detail_empty',
        }),
      );
    }
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Пачек проверки пропавших за такт: пусто или не 0–20 — одна, ноль выключает. */
export function absentConfirmPerTurn(raw: string | undefined): number {
  const value = /^\d{1,2}$/u.test(raw ?? '') ? Number(raw) : NaN;
  return value <= 20 ? value : 1;
}
