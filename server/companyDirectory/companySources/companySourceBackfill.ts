import type { DatabaseSync, StatementSync } from 'node:sqlite';
import { strictNameKey } from '../placement/aggregatorLinkage';
import { readEvidence } from '../../storePack/packedFields';
import { cardSources, sourceExamples, type CardObservation, type CardSource } from './cardSources';
import { COMPANY_SOURCE_TABLES } from './companySourceSchema';

/**
 * B910: writes every source of a collected FreeHire card into `company_source`, company by company.
 * The cards are only read. The body of a card is opened for its example link only when a source is
 * new, so a second pass over the same cards reads little and writes nothing. A row another pass
 * confirmed (`same_company`, `network`) keeps its kind while the card names the source. The last walks
 * go over the written rows: one counts those of companies that no card stands for any more, the next
 * drops them, unless so many are lost that the cards are being refilled.
 * The collector left some cards without a company because several share the name. Such a card is taken
 * when its slug is the key of a directory company of the same name, the legal form aside.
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
  /** Rows the cards no longer back, counted in every mode; `removed` is what was really deleted. */
  readonly removable: number;
  /** All written rows, and those of companies left without a card: how many, and which share. */
  readonly checkedRows: number;
  readonly lostRows: number;
  readonly lostCompanies: number;
  readonly lostShare: number;
  /** True when too many rows lost their cards, so they were kept. */
  readonly removalRefused: boolean;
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

interface Card {
  readonly slug: string;
  readonly evidence: 'card' | 'card+name';
}

interface CompanyChange {
  readonly companyKey: string;
  readonly cards: readonly Card[];
  readonly sources: readonly CardSource[];
  readonly added: readonly CardSource[];
  readonly recounted: readonly CardSource[];
  readonly gone: readonly string[];
}

const COMPANY_CHUNK = 50;
/** A larger share of rows losing their cards in one pass means a refill, not real losses. */
const LOST_SHARE_MAX = 0.01;
const EMPTY: Omit<CompanySourceReport, 'done'> = {
  ready: true,
  companies: 0,
  platforms: 0,
  boards: 0,
  written: 0,
  removed: 0,
  removable: 0,
  checkedRows: 0,
  lostRows: 0,
  lostCompanies: 0,
  lostShare: 0,
  removalRefused: false,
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

/** `strictNameKey` drops other scripts, so a short key proves little: «株式会社M's» is left with `m s`. */
const KEY_NAME_MIN = 4;

const compact = (value: string): string =>
  value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '');

function sameName(left: string, right: string): boolean {
  const key = strictNameKey(left);
  return (
    compact(left) === compact(right) || (key.length >= KEY_NAME_MIN && key === strictNameKey(right))
  );
}

function nameOnCard(evidence: string): string {
  try {
    const name = (JSON.parse(evidence) as { name?: unknown } | null)?.name;
    return typeof name === 'string' ? name : '';
  } catch {
    // A broken card names nobody, so it stays without a company.
    return '';
  }
}

/** The cards of companies, the cards without one, then the rows already written: counted, dropped. */
const WALKS = ['owned', 'ownerless', 'survey', 'drop'] as const;
type Walk = (typeof WALKS)[number];

class CardReader {
  private readonly owned: StatementSync;
  private readonly ownerless: StatementSync;
  private readonly company: StatementSync;
  private readonly slugs: StatementSync;
  private readonly namesake: StatementSync;
  private readonly observations: StatementSync;
  private readonly evidence: StatementSync;
  private readonly written: StatementSync;

  constructor(database: DatabaseSync) {
    this.owned = database.prepare(`SELECT DISTINCT company_key AS k FROM freehire_source_cards
      WHERE company_key > ? ORDER BY company_key LIMIT ?`);
    this.ownerless = database.prepare(`SELECT slug AS k FROM freehire_source_cards
      WHERE company_key IS NULL AND slug > ? ORDER BY slug LIMIT ?`);
    this.company = database.prepare(
      'SELECT company_name AS name FROM company_directory WHERE company_key = ?',
    );
    this.slugs = database.prepare(
      'SELECT slug FROM freehire_source_cards WHERE company_key = ? ORDER BY slug',
    );
    this.namesake = database.prepare(`SELECT e.evidence FROM freehire_source_cards c
      JOIN freehire_company_source_candidates e ON e.slug = c.slug WHERE c.slug = ? AND c.company_key IS NULL`);
    this.observations =
      database.prepare(`SELECT kind, provider, identity, observations FROM freehire_source_observations
      WHERE slug = ? AND kind IN ('label', 'board') AND provider <> '' ORDER BY kind, provider, identity`);
    this.evidence = database.prepare(
      'SELECT evidence FROM freehire_company_source_candidates WHERE slug = ?',
    );
    this.written = database.prepare(
      'SELECT DISTINCT company_key AS k FROM company_source WHERE company_key > ? ORDER BY company_key LIMIT ?',
    );
  }

  /** Company keys of the next cards; an ownerless card stands for the company its slug names. */
  keys(walk: Walk, after: string, limit: number): readonly string[] {
    const page = walk === 'owned' || walk === 'ownerless' ? this[walk] : this.written;
    return (page.all(after, limit) as unknown as { k: string }[]).map(({ k }) => k);
  }

  cardsOf(companyKey: string): readonly Card[] {
    const company = this.company.get(companyKey) as { name: string } | undefined;
    if (!company) return [];
    const owned = (this.slugs.all(companyKey) as unknown as { slug: string }[]).map(
      ({ slug }): Card => ({ slug, evidence: 'card' }),
    );
    const card = this.namesake.get(companyKey) as { evidence: string } | undefined;
    return card && sameName(nameOnCard(readEvidence(card.evidence)), company.name)
      ? [...owned, { slug: companyKey, evidence: 'card+name' }]
      : owned;
  }

  sources(cards: readonly Card[]): readonly CardSource[] {
    return cardSources(
      cards.flatMap(({ slug }) => this.observations.all(slug) as unknown as CardObservation[]),
    );
  }

  examples(cards: readonly Card[], sources: readonly CardSource[]): ReadonlyMap<string, string> {
    return new Map(
      cards.flatMap(({ slug }) => {
        const row = this.evidence.get(slug) as { evidence: string } | undefined;
        return row ? [...sourceExamples(readEvidence(row.evidence), sources)] : [];
      }),
    );
  }
}

/** Sources known from the card; a confirmed link among them stands on the card too. */
const fromCard = (rows: readonly StoredRow[]): readonly string[] =>
  rows.filter(({ evidence }) => evidence.startsWith('card')).map(({ source }) => source);

const removals = (changes: readonly CompanyChange[]): number =>
  changes.reduce((total, { gone }) => total + gone.length, 0);

export class CompanySourceBackfill {
  private readonly chunk: number;
  private readonly stored: StatementSync;
  private readonly insert: StatementSync;
  private readonly recount: StatementSync;
  private readonly drop: StatementSync;
  private cards: CardReader | undefined;
  private cursor = '';
  private walk = 0;
  /** Rows the drop walk has already deleted. */
  private dropped = 0;
  private totals = EMPTY;

  constructor(
    private readonly database: DatabaseSync,
    private readonly options: Options,
  ) {
    this.chunk = options.chunk ?? COMPANY_CHUNK;
    database.exec(COMPANY_SOURCE_TABLES);
    this.stored = database.prepare(
      'SELECT source, kind, jobs, evidence FROM company_source WHERE company_key = ?',
    );
    this.insert =
      database.prepare(`INSERT INTO company_source (company_key, source, kind, jobs, example, evidence)
      VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(company_key, source) DO UPDATE SET
        jobs = excluded.jobs, example = excluded.example,
        evidence = CASE kind WHEN 'same_company' THEN 'card+name' ELSE 'card' END`);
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
    const walk = WALKS[this.walk] ?? 'drop';
    const keys = cards.keys(walk, this.cursor, this.chunk);
    if (walk === 'survey') this.survey(cards, keys);
    else if (walk === 'drop') {
      const lost = keys.flatMap((key) => this.lostOf(cards, key));
      // The cards may start to vanish after the survey, so the limit holds here as well.
      const lostRows = this.dropped + removals(lost);
      if (this.tooMany(lostRows))
        return this.finish({
          lostRows,
          lostShare: lostRows / this.totals.checkedRows,
          removalRefused: true,
        });
      this.apply(cards, lost);
      this.dropped = lostRows;
    } else {
      const changes = keys.flatMap((key) => this.changeOf(cards, key, walk));
      // Counted after the write: a busy database repeats the same portion on the next tick.
      if (this.options.mode === 'on') this.apply(cards, changes);
      this.count(changes);
    }
    this.cursor = keys[keys.length - 1] ?? this.cursor;
    if (keys.length === this.chunk) return { done: false, ...this.totals };
    return this.nextWalk(walk);
  }

  private nextWalk(walk: Walk): CompanySourceReport {
    this.walk += 1;
    this.cursor = '';
    if (walk === 'drop') return this.finish();
    if (walk === 'survey') {
      const { lostRows } = this.totals;
      if (this.tooMany(lostRows)) return this.finish({ removalRefused: true });
      if (lostRows === 0 || this.options.mode === 'count') return this.finish();
    }
    return { done: false, ...this.totals };
  }

  private tooMany(lost: number): boolean {
    return lost > this.totals.checkedRows * LOST_SHARE_MAX;
  }

  /** Counts the written rows and those whose cards back nothing any more. */
  private survey(reader: CardReader, keys: readonly string[]): void {
    const lost = keys.flatMap((key) => this.lostOf(reader, key));
    const checkedRows =
      this.totals.checkedRows + keys.reduce((n, key) => n + this.storedOf(key).length, 0);
    const lostRows = this.totals.lostRows + removals(lost);
    this.totals = {
      ...this.totals,
      checkedRows,
      lostRows,
      lostCompanies: this.totals.lostCompanies + lost.length,
      lostShare: checkedRows > 0 ? lostRows / checkedRows : 0,
      removable: this.totals.removable + removals(lost),
    };
  }

  private changeOf(reader: CardReader, companyKey: string, walk: Walk): CompanyChange[] {
    const cards = reader.cardsOf(companyKey);
    // The first walk has met this company by its own card, the ownerless one included.
    if (walk === 'ownerless' && cards[0]?.evidence === 'card') return [];
    const sources = reader.sources(cards);
    // No card, or a card without a single source: whether the rows go is up to the last walks.
    if (sources.length === 0) return [];
    const stored = new Map(this.storedOf(companyKey).map((row) => [row.source, row]));
    const named = new Set(sources.map(({ source }) => source));
    return [
      {
        companyKey,
        cards,
        sources,
        // A row that came with a placement learns what the card says about it.
        added: sources.filter(({ source }) => !stored.get(source)?.evidence.startsWith('card')),
        recounted: sources.filter(({ source, jobs }) => {
          const row = stored.get(source);
          return row !== undefined && row.evidence.startsWith('card') && row.jobs !== jobs;
        }),
        // A row that came with a placement is not the card's to take away.
        gone: fromCard([...stored.values()]).filter((source) => !named.has(source)),
      },
    ];
  }

  /** The rows of a company that lost its card, or whose cards name no source at all. */
  private lostOf(reader: CardReader, companyKey: string): CompanyChange[] {
    if (reader.sources(reader.cardsOf(companyKey)).length > 0) return [];
    const gone = fromCard(this.storedOf(companyKey));
    return gone.length > 0
      ? [{ companyKey, cards: [], sources: [], added: [], recounted: [], gone }]
      : [];
  }

  private storedOf(companyKey: string): readonly StoredRow[] {
    return this.stored.all(companyKey) as unknown as StoredRow[];
  }

  private count(changes: readonly CompanyChange[]): void {
    const sources = changes.flatMap((change) => change.sources);
    const boards = sources.filter(({ kind }) => kind === 'board').length;
    this.totals = {
      ...this.totals,
      companies: this.totals.companies + changes.length,
      platforms: this.totals.platforms + sources.length - boards,
      boards: this.totals.boards + boards,
      removable: this.totals.removable + removals(changes),
    };
  }

  private apply(reader: CardReader, changes: readonly CompanyChange[]): void {
    const work = changes
      .filter(({ added, recounted, gone }) => added.length + recounted.length + gone.length > 0)
      .map((change) => ({
        ...change,
        examples:
          change.added.length > 0
            ? reader.examples(change.cards, change.sources)
            : new Map<string, string>(),
      }));
    if (work.length === 0) return;
    this.transaction(() => {
      for (const { companyKey, cards, added, recounted, gone, examples } of work) {
        const evidence = cards[0]?.evidence ?? 'card';
        for (const { source, kind, jobs } of added)
          this.insert.run(companyKey, source, kind, jobs, examples.get(source) ?? null, evidence);
        for (const { source, jobs } of recounted) this.recount.run(jobs, companyKey, source);
        for (const source of gone) this.drop.run(companyKey, source);
      }
    });
    this.totals = {
      ...this.totals,
      written:
        this.totals.written + work.reduce((n, c) => n + c.added.length + c.recounted.length, 0),
      removed: this.totals.removed + removals(work),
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
    this.walk = 0;
    this.dropped = 0;
    this.totals = EMPTY;
    return report;
  }
}

const TICK_BUDGET_MS = 100;
const PASS_PAUSE_MS = 24 * 60 * 60_000;

interface Pass {
  step(): { readonly done: boolean };
}

/**
 * Portions within the budget of one maintenance tick. The passes go one after another, since each
 * builds on what the one before it wrote; then a rest until the next day.
 */
export class CompanySourceTicker {
  private nextPassAt = 0;
  private turn = 0;

  constructor(
    private readonly passes: readonly Pass[],
    private readonly now: () => number = Date.now,
  ) {}

  tick(): { readonly done: boolean } | undefined {
    const startedAt = this.now();
    const pass = this.passes[this.turn];
    if (!pass || startedAt < this.nextPassAt) return undefined;
    do {
      const report = pass.step();
      if (report.done) {
        this.turn = (this.turn + 1) % this.passes.length;
        if (this.turn === 0) this.nextPassAt = this.now() + PASS_PAUSE_MS;
        return report;
      }
    } while (this.now() - startedAt < TICK_BUDGET_MS);
    return undefined;
  }
}
