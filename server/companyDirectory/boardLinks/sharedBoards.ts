import type { DatabaseSync, StatementSync } from 'node:sqlite';
import { atsBoardSourceId, type AtsProvider } from '../../vacancies/atsBoardAdapters';

/**
 * B910: how many companies point at each board, from the collected FreeHire cards. The cards have no
 * index by board, so the count is built page by page along their own key; boards of one company cost
 * one string each. `freehire_source_*` come from the B886 collector and may be absent.
 */
export interface CardRow {
  readonly slug: string;
  readonly provider: string;
  readonly identity: string;
  readonly companyKey: string;
}

export function hasFreehireCards(database: DatabaseSync): boolean {
  const { n } = database
    .prepare(
      `SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'table'
        AND name IN ('freehire_source_observations', 'freehire_source_cards')`,
    )
    .get() as unknown as { n: number };
  return n === 2;
}

/** Walks the board addresses of the collected cards along their own key. */
export class CardBoards {
  private cursor = { slug: '', provider: '', identity: '' };
  private readonly page: StatementSync;

  constructor(
    database: DatabaseSync,
    private readonly chunk: number,
  ) {
    this.page =
      database.prepare(`SELECT o.slug, o.provider, o.identity, COALESCE(c.company_key, '') AS companyKey
      FROM freehire_source_observations o LEFT JOIN freehire_source_cards c ON c.slug = o.slug
      WHERE (o.slug, o.kind, o.provider, o.identity) > (?, 'board', ?, ?) AND o.kind = 'board'
      ORDER BY o.slug, o.kind, o.provider, o.identity LIMIT ?`);
  }

  /** The next page and whether it was the last one. */
  next(): { readonly rows: readonly CardRow[]; readonly last: boolean } {
    const { slug, provider, identity } = this.cursor;
    const rows = this.page.all(slug, provider, identity, this.chunk) as unknown as CardRow[];
    const end = rows[rows.length - 1];
    if (end) this.cursor = end;
    return { rows: rows.filter((row) => row.companyKey), last: rows.length < this.chunk };
  }
}

export class SharedBoards {
  private readonly companies = new Map<string, string | Set<string>>();
  private readonly cards: CardBoards;

  constructor(
    private readonly database: DatabaseSync,
    chunk: number,
  ) {
    this.cards = new CardBoards(database, chunk);
  }

  /** Reads the next page; false once the cards are over. */
  readPage(): boolean {
    const { rows, last } = this.cards.next();
    for (const row of rows)
      this.add(atsBoardSourceId(row.provider as AtsProvider, row.identity), row.companyKey);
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
