import type { DatabaseSync, StatementSync } from 'node:sqlite';
import { brandOf } from './brandNames';

/**
 * B910: how many companies point at each board, from the sources their cards name. The table has no
 * index by board, so the count is built page by page along its own key; boards of one company cost one
 * string each. Links that came with a placement are left out: they are not the card's word.
 */
export interface SourceRow {
  readonly companyKey: string;
  readonly source: string;
  readonly kind: string;
  readonly evidence: string;
}

/** Walks `company_source` along its key; the page is cut by the key alone, filters come after. */
export class SourceRows {
  private cursor = { companyKey: '', source: '' };
  private readonly page: StatementSync;

  constructor(
    database: DatabaseSync,
    private readonly chunk: number,
  ) {
    this.page = database.prepare(`SELECT company_key AS companyKey, source, kind, evidence
      FROM company_source WHERE (company_key, source) > (?, ?) ORDER BY company_key, source LIMIT ?`);
  }

  /** The page after the cursor, the same one until `passed` is called: a failed write must not lose it. */
  read(): { readonly rows: readonly SourceRow[]; readonly last: boolean } {
    const { companyKey, source } = this.cursor;
    const rows = this.page.all(companyKey, source, this.chunk) as unknown as SourceRow[];
    return { rows, last: rows.length < this.chunk };
  }

  passed(rows: readonly SourceRow[]): void {
    this.cursor = rows[rows.length - 1] ?? this.cursor;
  }
}

export const isCardBoard = ({ kind, evidence }: SourceRow): boolean =>
  kind !== 'platform' && evidence.startsWith('card');

const KIN_MIN = 3;

export class SharedBoards {
  private readonly companies = new Map<string, string | Set<string>>();
  private readonly brands = new Map<string, ReadonlyMap<string, number>>();
  private readonly sources: SourceRows;

  constructor(
    private readonly database: DatabaseSync,
    chunk: number,
  ) {
    this.sources = new SourceRows(database, chunk);
  }

  /** Reads the next page; false once the cards are over. */
  readPage(): boolean {
    const { rows, last } = this.sources.read();
    for (const row of rows) if (isCardBoard(row)) this.add(row.source, row.companyKey);
    this.sources.passed(rows);
    return !last;
  }

  private add(sourceId: string, companyKey: string): void {
    const seen = this.companies.get(sourceId);
    if (seen === undefined) this.companies.set(sourceId, companyKey);
    else if (typeof seen !== 'string') seen.add(companyKey);
    else if (seen !== companyKey) this.companies.set(sourceId, new Set([seen, companyKey]));
  }

  get size(): number {
    return this.companies.size;
  }

  othersThan(companyKey: string, sourceId: string): number {
    const seen = this.companies.get(sourceId);
    if (seen === undefined) return 0;
    if (typeof seen === 'string') return seen === companyKey ? 0 : 1;
    return seen.size - (seen.has(companyKey) ? 1 : 0);
  }

  /** Whether at least three companies and half of the board bear the company's brand; an agency may have two namesakes. */
  oneBrand(companyKey: string, sourceId: string): boolean {
    const seen = this.companies.get(sourceId);
    if (seen === undefined || typeof seen === 'string' || !seen.has(companyKey)) return false;
    const kin = this.brandsOf(sourceId, seen).get(brandOf(companyKey)) ?? 0;
    return kin >= KIN_MIN && kin * 2 >= seen.size;
  }

  private brandsOf(sourceId: string, keys: ReadonlySet<string>): ReadonlyMap<string, number> {
    const known = this.brands.get(sourceId);
    if (known) return known;
    const counts = new Map<string, number>();
    for (const key of keys) counts.set(brandOf(key), (counts.get(brandOf(key)) ?? 0) + 1);
    this.brands.set(sourceId, counts);
    return counts;
  }

  /** Brings `company_board_shared` to the counted state; writes only what differs. */
  save(now: number): number {
    const stored = new Map(
      (
        this.database
          .prepare('SELECT source_id AS id, companies AS n FROM company_board_shared')
          .all() as unknown as { id: string; n: number }[]
      ).map((row) => [row.id, row.n]),
    );
    const upsert = this.database.prepare(`INSERT INTO company_board_shared VALUES (?, ?, ?)
      ON CONFLICT(source_id) DO UPDATE SET companies = excluded.companies, updated_at = excluded.updated_at`);
    const drop = this.database.prepare('DELETE FROM company_board_shared WHERE source_id = ?');
    let changed = 0;
    for (const [sourceId, seen] of this.companies) {
      if (typeof seen === 'string') continue;
      if (stored.get(sourceId) !== seen.size)
        changed += Number(upsert.run(sourceId, seen.size, now).changes);
      stored.delete(sourceId);
    }
    for (const sourceId of stored.keys()) changed += Number(drop.run(sourceId).changes);
    return changed;
  }
}
