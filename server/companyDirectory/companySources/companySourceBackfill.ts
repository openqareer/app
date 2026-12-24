import type { DatabaseSync, StatementSync } from 'node:sqlite';
import { PLACEMENT_TABLES } from '../placement/placementSchema';
import { cardSources, sourceExamples, type CardObservation, type CardSource } from './cardSources';

/**
 * B910: writes every source of a collected FreeHire card into `company_source`, company by company.
 * The cards are only read. The body of a card is opened for its example link only when a source is
 * new, so a second pass over the same cards reads little and writes nothing. A row another pass
 * confirmed (`same_company`, `network`) keeps its kind.
 */
export type CompanySourceMode = 'off' | 'count' | 'on';

export interface CompanySourceReport {
  readonly done: boolean;
  /** False while the collected cards do not exist. */
  readonly ready: boolean;
  readonly companies: number;
  readonly platforms: number;
  readonly boards: number;
  readonly written: number;
  readonly removed: number;
}

interface Options {
  readonly mode: Exclude<CompanySourceMode, 'off'>;
  readonly chunk?: number;
}

interface StoredRow {
  readonly source: string;
  readonly kind: string;
  readonly jobs: number | null;
  readonly evidence: string;
}

interface CompanyChange {
  readonly companyKey: string;
  readonly slugs: readonly string[];
  readonly sources: readonly CardSource[];
  readonly added: readonly CardSource[];
  readonly recounted: readonly CardSource[];
  readonly gone: readonly string[];
}

const COMPANY_CHUNK = 50;
const EMPTY: Omit<CompanySourceReport, 'done'> = {
  ready: true,
  companies: 0,
  platforms: 0,
  boards: 0,
  written: 0,
  removed: 0,
};

/** Only the exact words switch the pass on. */
export function companySourceMode(value: string | undefined): CompanySourceMode {
  return value === 'on' || value === 'count' ? value : 'off';
}

export function hasFreehireCards(database: DatabaseSync): boolean {
  const { n } = database
    .prepare(
      `SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'table' AND name IN
        ('freehire_source_observations', 'freehire_source_cards', 'freehire_company_source_candidates')`,
    )
    .get() as unknown as { n: number };
  return n === 3;
}

class CardReader {
  private readonly page: StatementSync;
  private readonly slugs: StatementSync;
  private readonly observations: StatementSync;
  private readonly evidence: StatementSync;

  constructor(database: DatabaseSync) {
    this.page = database.prepare(`SELECT DISTINCT company_key AS k FROM freehire_source_cards
      WHERE company_key > ? ORDER BY company_key LIMIT ?`);
    this.slugs = database.prepare(`SELECT slug FROM freehire_source_cards WHERE company_key = ?
      AND EXISTS (SELECT 1 FROM company_directory d WHERE d.company_key = ?1) ORDER BY slug`);
    this.observations =
      database.prepare(`SELECT kind, provider, identity, observations FROM freehire_source_observations
      WHERE slug = ? AND kind IN ('label', 'board') AND provider <> '' ORDER BY kind, provider, identity`);
    this.evidence = database.prepare(
      'SELECT evidence FROM freehire_company_source_candidates WHERE slug = ?',
    );
  }

  companies(after: string, limit: number): readonly string[] {
    return (this.page.all(after, limit) as unknown as { k: string }[]).map(({ k }) => k);
  }

  slugsOf(companyKey: string): readonly string[] {
    return (this.slugs.all(companyKey) as unknown as { slug: string }[]).map(({ slug }) => slug);
  }

  sources(slugs: readonly string[]): readonly CardSource[] {
    const rows = slugs.flatMap(
      (slug) => this.observations.all(slug) as unknown as CardObservation[],
    );
    return cardSources(rows);
  }

  examples(slugs: readonly string[], sources: readonly CardSource[]): ReadonlyMap<string, string> {
    return new Map(
      slugs.flatMap((slug) => {
        const row = this.evidence.get(slug) as { evidence: string } | undefined;
        return row ? [...sourceExamples(row.evidence, sources)] : [];
      }),
    );
  }
}

export class CompanySourceBackfill {
  private readonly chunk: number;
  private readonly stored: StatementSync;
  private readonly insert: StatementSync;
  private readonly recount: StatementSync;
  private readonly drop: StatementSync;
  private cards: CardReader | undefined;
  private cursor = '';
  private totals = EMPTY;

  constructor(
    private readonly database: DatabaseSync,
    private readonly options: Options,
  ) {
    this.chunk = options.chunk ?? COMPANY_CHUNK;
    database.exec(PLACEMENT_TABLES);
    this.stored = database.prepare(
      'SELECT source, kind, jobs, evidence FROM company_source WHERE company_key = ?',
    );
    this.insert =
      database.prepare(`INSERT INTO company_source (company_key, source, kind, jobs, example, evidence)
      VALUES (?, ?, ?, ?, ?, 'card') ON CONFLICT(company_key, source) DO NOTHING`);
    this.recount = database.prepare(
      'UPDATE company_source SET jobs = ? WHERE company_key = ? AND source = ?',
    );
    this.drop = database.prepare('DELETE FROM company_source WHERE company_key = ? AND source = ?');
  }

  /** One short portion; `done` ends the pass and the next call starts a new one. */
  step(): CompanySourceReport {
    if (!this.cards && !hasFreehireCards(this.database)) return this.finish({ ready: false });
    this.cards ??= new CardReader(this.database);
    const cards = this.cards;
    const keys = cards.companies(this.cursor, this.chunk);
    const changes = keys.flatMap((key) => this.changeOf(cards, key));
    this.count(changes);
    if (this.options.mode === 'on') this.apply(cards, changes);
    this.cursor = keys[keys.length - 1] ?? this.cursor;
    return keys.length < this.chunk ? this.finish() : { done: false, ...this.totals };
  }

  private changeOf(cards: CardReader, companyKey: string): CompanyChange[] {
    const slugs = cards.slugsOf(companyKey);
    if (slugs.length === 0) return [];
    const sources = cards.sources(slugs);
    const stored = new Map(
      (this.stored.all(companyKey) as unknown as StoredRow[]).map((row) => [row.source, row]),
    );
    const named = new Set(sources.map(({ source }) => source));
    return [
      {
        companyKey,
        slugs,
        sources,
        added: sources.filter(({ source }) => !stored.has(source)),
        recounted: sources.filter(({ source, jobs }) => {
          const row = stored.get(source);
          return row !== undefined && row.jobs !== jobs;
        }),
        // A row that came with a placement is not the card's to take away.
        gone: [...stored.values()]
          .filter(({ source, evidence }) => evidence.startsWith('card') && !named.has(source))
          .map(({ source }) => source),
      },
    ];
  }

  private count(changes: readonly CompanyChange[]): void {
    const sources = changes.flatMap((change) => change.sources);
    const boards = sources.filter(({ kind }) => kind === 'board').length;
    this.totals = {
      ...this.totals,
      companies: this.totals.companies + changes.filter((c) => c.sources.length > 0).length,
      platforms: this.totals.platforms + sources.length - boards,
      boards: this.totals.boards + boards,
    };
  }

  private apply(cards: CardReader, changes: readonly CompanyChange[]): void {
    const work = changes
      .filter(({ added, recounted, gone }) => added.length + recounted.length + gone.length > 0)
      .map((change) => ({
        ...change,
        examples:
          change.added.length > 0
            ? cards.examples(change.slugs, change.sources)
            : new Map<string, string>(),
      }));
    if (work.length === 0) return;
    this.transaction(() => {
      for (const { companyKey, added, recounted, gone, examples } of work) {
        for (const { source, kind, jobs } of added)
          this.insert.run(companyKey, source, kind, jobs, examples.get(source) ?? null);
        for (const { source, jobs } of recounted) this.recount.run(jobs, companyKey, source);
        for (const source of gone) this.drop.run(companyKey, source);
      }
    });
    const sum = (of: (change: CompanyChange) => number): number =>
      work.reduce((total, change) => total + of(change), 0);
    this.totals = {
      ...this.totals,
      written: this.totals.written + sum((c) => c.added.length + c.recounted.length),
      removed: this.totals.removed + sum((c) => c.gone.length),
    };
  }

  private transaction(work: () => void): void {
    this.database.exec('BEGIN IMMEDIATE');
    try {
      work();
      this.database.exec('COMMIT');
    } catch (error) {
      this.database.exec('ROLLBACK');
      throw error;
    }
  }

  private finish(over: Partial<CompanySourceReport> = {}): CompanySourceReport {
    const report = { done: true, ...this.totals, ...over };
    this.cards = undefined;
    this.cursor = '';
    this.totals = EMPTY;
    return report;
  }
}

const TICK_BUDGET_MS = 100;
const PASS_PAUSE_MS = 24 * 60 * 60_000;

/** Portions within the budget of one maintenance tick, then a rest until the next pass. */
export class CompanySourceTicker {
  private nextPassAt = 0;

  constructor(
    private readonly backfill: Pick<CompanySourceBackfill, 'step'>,
    private readonly now: () => number = Date.now,
  ) {}

  tick(): CompanySourceReport | undefined {
    const startedAt = this.now();
    if (startedAt < this.nextPassAt) return undefined;
    do {
      const report = this.backfill.step();
      if (report.done) {
        this.nextPassAt = this.now() + PASS_PAUSE_MS;
        return report;
      }
    } while (this.now() - startedAt < TICK_BUDGET_MS);
    return undefined;
  }
}
