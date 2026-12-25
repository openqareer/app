import type { DatabaseSync } from 'node:sqlite';

/**
 * B911: возврат вакансий, удалённых по пропаже из списка. Список номеров приезжает с кодом;
 * открытость проверяет площадка (`RestoreProbe`), пишет обычный приём улова. Что сделано с каждым номером, лежит в `vacancy_restore`: по `restored` возврат откатывается.
 */
export const RESTORE_TABLE = `
CREATE TABLE IF NOT EXISTS vacancy_restore (
  vacancy_id TEXT PRIMARY KEY,
  source_id TEXT NOT NULL,
  url TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  tries INTEGER NOT NULL DEFAULT 0,
  asked INTEGER NOT NULL DEFAULT 0,
  next_ms INTEGER NOT NULL DEFAULT 0
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS vacancy_restore_due ON vacancy_restore(status, next_ms);
`;

export interface RestoreItem {
  readonly id: string;
  readonly sourceId: string;
  readonly url: string;
}

export interface RestoredFields {
  readonly title: string;
  readonly location?: string;
  readonly remote: boolean;
  readonly description: string;
  /** Пусто, когда площадка даты не называет: выдумывать нельзя. */
  readonly publishedAt: string;
}

export type ProbeAnswer =
  | { readonly kind: 'open'; readonly fields: RestoredFields }
  | { readonly kind: 'closed' }
  | { readonly kind: 'retry' };

export interface RestoreProbe {
  /** Пачка: номера одной площадки. `batchKey` — что спрашивается одним запросом. */
  batchKey(item: RestoreItem): string | undefined;
  readonly batchSize: number;
  /** Строка списка годится: адрес этой площадки и номер в нём тот же, что в id. */
  accepts(item: RestoreItem): boolean;
  /** `throttled` — площадка просит паузу. */
  ask(items: readonly RestoreItem[]): Promise<ReadonlyMap<string, ProbeAnswer> | 'throttled'>;
}

export interface RestoreTarget {
  /** Такая вакансия уже есть: под этим id или у другой доски той же площадки. */
  taken(item: RestoreItem): boolean;
  /** `false` — источника больше нет, перепроверять вернувшуюся будет некому. */
  write(sourceId: string, restored: readonly (RestoreItem & RestoredFields)[]): Promise<boolean>;
}

export type RestoreCounts = Readonly<Record<string, number>>;

export interface RestoreOptions {
  readonly database: DatabaseSync;
  /** Что возвращать; читается один раз за жизнь службы. */
  readonly items: () => readonly RestoreItem[];
  /** Сколько номеров всего разрешено спросить с начала. */
  readonly askLimit: number;
  readonly probe: RestoreProbe;
  readonly target: RestoreTarget;
  /** WAL выше предела: ход пропускается. */
  readonly paused?: () => boolean;
  readonly now?: () => number;
}

const MAX_TRIES = 3;
const RETRY_MS = 60 * 60_000;
const THROTTLE_MS = 15 * 60_000;
/** Строк списка на транзакцию: 33 тыс. разом держали бы запись и поток. */
const LOAD_CHUNK = 2_000;

interface Row extends RestoreItem {
  readonly tries: number;
  readonly asked: number;
}

/** Один ход — одна пачка. */
export class RestoreRemoved {
  private loaded = false;
  private running = false;
  private restUntil = 0;
  private badLines = 0;

  constructor(private readonly options: RestoreOptions) {
    options.database.exec(RESTORE_TABLE);
  }

  private now(): number {
    return (this.options.now ?? Date.now)();
  }

  async step(): Promise<RestoreCounts | undefined> {
    if (this.running || this.now() < this.restUntil || this.options.paused?.()) return undefined;
    this.running = true;
    try {
      await this.load();
      const batch = this.nextBatch();
      return batch.length === 0 ? undefined : await this.restore(batch);
    } finally {
      this.running = false;
    }
  }

  /** Итог по всему списку. */
  totals(): RestoreCounts {
    const rows = this.options.database
      .prepare('SELECT status, count(*) AS n FROM vacancy_restore GROUP BY status')
      .all() as { status: string; n: number }[];
    return {
      ...Object.fromEntries(rows.map((row) => [row.status, row.n])),
      bad_lines: this.badLines,
    };
  }

  /**
   * Номер берётся один раз: строка, разобранная до перезапуска или возвращённая и снятая снова,
   * второй раз не берётся.
   */
  private async load(): Promise<void> {
    if (this.loaded) return;
    const listed = this.options.items();
    const items = listed.filter((item) => this.options.probe.accepts(item));
    for (let start = 0; start < items.length; start += LOAD_CHUNK) {
      this.insert(items.slice(start, start + LOAD_CHUNK));
      await new Promise((resolve) => setImmediate(resolve));
    }
    this.badLines = listed.length - items.length;
    this.loaded = true;
  }

  private insert(items: readonly RestoreItem[]): void {
    const { database } = this.options;
    const add = database.prepare(
      'INSERT OR IGNORE INTO vacancy_restore (source_id, vacancy_id, url) VALUES (?, ?, ?)',
    );
    database.exec('BEGIN IMMEDIATE');
    try {
      for (const item of items) add.run(item.sourceId, item.id, item.url);
      database.exec('COMMIT');
    } catch (error) {
      database.exec('ROLLBACK');
      throw error;
    }
  }

  /** Сколько новых номеров ещё можно спросить. */
  private askBudget(): number {
    const row = this.options.database
      .prepare('SELECT count(*) AS n FROM vacancy_restore WHERE asked = 1')
      .get() as { n: number };
    return Math.max(0, this.options.askLimit - row.n);
  }

  private markAsked(rows: readonly Row[]): void {
    const statement = this.options.database.prepare(
      'UPDATE vacancy_restore SET asked = 1 WHERE vacancy_id = ?',
    );
    for (const row of rows) statement.run(row.id);
  }

  private nextBatch(): Row[] {
    const due = this.options.database
      .prepare(
        `SELECT vacancy_id AS id, source_id AS sourceId, url, tries, asked FROM vacancy_restore
          WHERE status = 'pending' AND next_ms <= ? AND (asked = 1 OR ? > 0)
          ORDER BY next_ms, source_id LIMIT 200`,
      )
      .all(this.now(), this.askBudget()) as unknown as Row[];
    const first = due[0] && this.options.probe.batchKey(due[0]);
    if (due[0] && first === undefined) this.mark([due[0]], 'skipped');
    if (first === undefined) return [];
    let budget = this.askBudget();
    return due
      .filter((row) => this.options.probe.batchKey(row) === first)
      .filter((row) => row.asked === 1 || (budget -= 1) >= 0)
      .slice(0, this.options.probe.batchSize);
  }

  private mark(rows: readonly Row[], status: string): void {
    const statement = this.options.database.prepare(
      'UPDATE vacancy_restore SET status = ? WHERE vacancy_id = ?',
    );
    for (const row of rows) statement.run(status, row.id);
  }

  private retry(rows: readonly Row[]): void {
    const statement = this.options.database.prepare(
      'UPDATE vacancy_restore SET tries = tries + 1, next_ms = ? WHERE vacancy_id = ?',
    );
    for (const row of rows) statement.run(this.now() + RETRY_MS, row.id);
    this.mark(
      rows.filter((row) => row.tries + 1 >= MAX_TRIES),
      'no_answer',
    );
  }

  private async restore(batch: readonly Row[]): Promise<RestoreCounts> {
    const taken = batch.filter((row) => this.options.target.taken(row));
    this.mark(taken, 'skipped');
    const asked = batch.filter((row) => !taken.includes(row));
    if (asked.length === 0) return { skipped: taken.length };
    this.markAsked(asked);
    const answers = await this.options.probe.ask(asked);
    if (answers === 'throttled') {
      this.restUntil = this.now() + THROTTLE_MS;
      return { throttled: asked.length };
    }
    const closed = asked.filter((row) => answers.get(row.id)?.kind === 'closed');
    const unanswered = asked.filter((row) => (answers.get(row.id)?.kind ?? 'retry') === 'retry');
    this.mark(closed, 'closed');
    this.retry(unanswered);
    const restored = await this.write(asked, answers);
    return {
      restored,
      closed: closed.length,
      retry: unanswered.length,
      skipped: taken.length,
    };
  }

  private async write(
    asked: readonly Row[],
    answers: ReadonlyMap<string, ProbeAnswer>,
  ): Promise<number> {
    const open = asked.filter((row) => answers.get(row.id)?.kind === 'open');
    const bySource = [...new Set(open.map((row) => row.sourceId))].map(
      (sourceId) => [sourceId, open.filter((row) => row.sourceId === sourceId)] as const,
    );
    let restored = 0;
    for (const [sourceId, rows] of bySource) {
      // Один номер под двумя досками: вторая видит уже записанную первой.
      const fresh = rows.filter((row) => !this.options.target.taken(row));
      this.mark(
        rows.filter((row) => !fresh.includes(row)),
        'skipped',
      );
      const items = fresh.map((row) => {
        const answer = answers.get(row.id) as Extract<ProbeAnswer, { kind: 'open' }>;
        return { id: row.id, sourceId, url: row.url, ...answer.fields };
      });
      const written = items.length > 0 && (await this.options.target.write(sourceId, items));
      this.mark(fresh, written ? 'restored' : 'no_source');
      if (written) restored += fresh.length;
    }
    return restored;
  }
}
