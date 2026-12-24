import type { DatabaseSync, StatementSync } from 'node:sqlite';
import { atsBoardSourceId, type AtsProvider } from '../../vacancies/atsBoardAdapters';
import { PLACEMENT_TABLES } from '../placement/placementSchema';
import { judgeBoardLink, type BoardLinkRefusal, type BoardLinkVerdict } from './boardLinkRules';
import {
  BoardLinkStore,
  boardOfSource,
  type BoardLinkEvidence,
  type BoardRef,
} from './boardLinkStore';
import { knownRefusal } from './knownRefusals';
import { CardBoards, hasFreehireCards, SharedBoards } from './sharedBoards';

/**
 * B910: ties companies to boards that are already read under a second card of the same company.
 * A pass counts the companies of every board, walks placements that have no source of their own, then the boards known from the collected cards, then
 * rechecks the stored links. Cards, placements and `source_id` are only read. A second pass over the
 * same data writes nothing.
 */
export type BoardLinkMode = 'off' | 'count' | 'on';

export interface BoardLinkReport {
  readonly done: boolean;
  /** False when the collected cards are missing: without them a shared board looks like an own one. */
  readonly ready: boolean;
  readonly checked: number;
  readonly linked: number;
  /** Of the linked ones: found through the collected cards alone. */
  readonly fromCards: number;
  readonly network: number;
  readonly written: number;
  readonly removed: number;
  readonly refused: Readonly<Partial<Record<BoardLinkRefusal, number>>>;
}

interface Options {
  readonly mode: Exclude<BoardLinkMode, 'off'>;
  /** Boards known only from the collected cards; writes need `on` here and in `mode`. */
  readonly cards?: BoardLinkMode;
  readonly chunk?: number;
  readonly now?: () => number;
}

interface PlacementRow {
  readonly placementId: string;
  readonly companyKey: string;
  readonly provider: string;
  readonly slug: string;
  /** 1 for a board address without a source of its own. */
  readonly open: number;
}

interface Change {
  readonly ref: BoardRef;
  readonly verdict: BoardLinkVerdict;
  readonly evidence: BoardLinkEvidence;
}

type Phase = 'count' | 'placements' | 'cards' | 'recheck';

/** Collected cards per page: reads only, a few milliseconds. */
const CARD_CHUNK = 200;
/** Placements and links per page: each row costs several point reads. */
const ROW_CHUNK = 50;
const EMPTY: Omit<BoardLinkReport, 'done'> = {
  ready: true,
  checked: 0,
  linked: 0,
  fromCards: 0,
  network: 0,
  written: 0,
  removed: 0,
  refused: {},
};

/** Only the exact words switch the pass on. */
export function boardLinkMode(value: string | undefined): BoardLinkMode {
  return value === 'on' || value === 'count' ? value : 'off';
}

export class BoardLinkBackfill {
  private readonly chunk: number;
  private readonly now: () => number;
  private readonly store: BoardLinkStore;
  private readonly placementPage: StatementSync;
  private readonly ownSource: StatementSync;
  private readonly boardPlace: StatementSync;
  private readonly linkPage: StatementSync;
  private readonly isRead: StatementSync;
  private phase: Phase = 'count';
  private shared: SharedBoards | undefined;
  private cards: CardBoards | undefined;
  private placementCursor = 'ats:';
  private linkCursor = { companyKey: '', sourceId: '' };
  private totals = EMPTY;

  constructor(
    private readonly database: DatabaseSync,
    private readonly options: Options,
  ) {
    this.chunk = options.chunk ?? ROW_CHUNK;
    this.now = options.now ?? Date.now;
    database.exec(PLACEMENT_TABLES);
    this.store = new BoardLinkStore(database);
    this.placementPage =
      database.prepare(`SELECT p.placement_id AS placementId, p.company_key AS companyKey,
        p.provider, p.slug, (p.type = 'ats' AND p.source_id IS NULL AND p.company_key IS NOT NULL
          AND p.provider IS NOT NULL AND p.slug <> '') AS open
      FROM company_placement p WHERE p.placement_id > ? AND p.placement_id < 'ats;'
      ORDER BY p.placement_id LIMIT ?`);
    this.ownSource = database.prepare(
      'SELECT 1 AS hit FROM company_placement WHERE company_key = ? AND source_id IS NOT NULL LIMIT 1',
    );
    this.boardPlace = database.prepare(
      `SELECT 1 AS hit FROM company_placement WHERE company_key = ? AND type IN ('ats', 'ats_candidate') LIMIT 1`,
    );
    this.linkPage = database.prepare(`SELECT company_key AS companyKey, source_id AS sourceId
      FROM company_board_link WHERE (company_key, source_id) > (?, ?) ORDER BY company_key, source_id LIMIT ?`);
    this.isRead = database.prepare('SELECT 1 AS hit FROM vacancy_source_state WHERE source_id = ?');
  }

  /** One short portion; `done` ends the pass and the next call starts a new one. */
  step(): BoardLinkReport {
    if (this.phase === 'count') return this.countStep();
    if (this.phase === 'placements') return this.placementStep();
    return this.phase === 'cards' ? this.cardStep() : this.recheckStep();
  }

  private countStep(): BoardLinkReport {
    if (!this.shared && !hasFreehireCards(this.database)) return this.finish({ ready: false });
    this.shared ??= new SharedBoards(this.database, this.options.chunk ?? CARD_CHUNK);
    if (this.shared.readPage()) return this.report(false);
    if (this.shared.size === 0) return this.finish({ ready: false });
    if (this.options.mode === 'on') this.transaction(() => this.shared?.save(this.now()));
    this.phase = 'placements';
    return this.report(false);
  }

  private placementStep(): BoardLinkReport {
    const rows = this.placementPage.all(
      this.placementCursor,
      this.chunk,
    ) as unknown as PlacementRow[];
    // The page is cut by the key alone: a filter in the query could walk the whole table in one step.
    const changes = rows.flatMap((row): Change[] => {
      if (!row.open) return [];
      const sourceId = atsBoardSourceId(row.provider as AtsProvider, row.slug);
      if (!this.isRead.get(sourceId) || this.ownSource.get(row.companyKey)) return [];
      const ref = { ...row, sourceId };
      const verdict = this.judge(ref);
      return verdict ? [{ ref, verdict, evidence: 'placement+name' }] : [];
    });
    this.count(changes);
    this.apply(changes);
    const last = rows[rows.length - 1];
    if (last) this.placementCursor = last.placementId;
    if (rows.length < this.chunk)
      this.phase = (this.options.cards ?? 'off') === 'off' ? 'recheck' : 'cards';
    return this.report(false);
  }

  /** Companies whose board is known from the collected card alone: no board place was ever added. */
  private cardStep(): BoardLinkReport {
    this.cards ??= new CardBoards(this.database, this.chunk);
    const { rows, last } = this.cards.next();
    const changes = rows.flatMap(({ companyKey, provider, identity }): Change[] => {
      const sourceId = atsBoardSourceId(provider as AtsProvider, identity);
      if (!this.isRead.get(sourceId)) return [];
      if (this.ownSource.get(companyKey) || this.boardPlace.get(companyKey)) return [];
      const ref = { companyKey, provider, slug: identity, sourceId };
      const verdict = this.judge(ref, true);
      if (!verdict) return [];
      return [{ ref, verdict, evidence: verdict.kind === 'network' ? 'card' : 'card+name' }];
    });
    this.count(changes, true);
    if (this.options.cards === 'on') this.apply(changes);
    if (last) this.phase = 'recheck';
    return this.report(false);
  }

  /** A stored link loses its ground when the board leaves the poll, the admin rejects it or the company is hidden. */
  private recheckStep(): BoardLinkReport {
    const { companyKey, sourceId } = this.linkCursor;
    const rows = this.linkPage.all(companyKey, sourceId, this.chunk) as unknown as {
      companyKey: string;
      sourceId: string;
    }[];
    const lost = rows.filter((row) => {
      const board = boardOfSource(row.sourceId);
      const ref = { ...row, provider: board?.provider ?? '', slug: board?.slug ?? '' };
      return (
        !this.isRead.get(row.sourceId) || !this.store.namesOf(ref) || this.refusal(ref) !== null
      );
    });
    this.remove(lost);
    const last = rows[rows.length - 1];
    if (last) this.linkCursor = last;
    return rows.length < this.chunk ? this.finish() : this.report(false);
  }

  /** What people already decided about the pair: the admin, then the check of 22.12. */
  private refusal(ref: BoardRef): BoardLinkRefusal | null {
    return this.store.adminRefusal(ref) ?? knownRefusal(ref.companyKey, ref.sourceId);
  }

  private judge(ref: BoardRef, fromCard = false): BoardLinkVerdict | undefined {
    const names = this.store.namesOf(ref);
    if (!names) return undefined;
    const refusal = this.refusal(ref);
    if (refusal) return { refusal };
    const otherCompanies = this.shared?.othersThan(ref.companyKey, ref.sourceId) ?? 0;
    return judgeBoardLink({
      companyKey: ref.companyKey,
      ...names,
      slug: ref.slug,
      otherCompanies,
      fromCard,
    });
  }

  private count(changes: readonly Change[], fromCards = false): void {
    const refused = { ...this.totals.refused };
    for (const { verdict } of changes)
      if (verdict.refusal) refused[verdict.refusal] = (refused[verdict.refusal] ?? 0) + 1;
    const kinds = changes.filter(({ verdict }) => verdict.kind);
    this.totals = {
      ...this.totals,
      checked: this.totals.checked + changes.length,
      linked: this.totals.linked + kinds.length,
      fromCards: this.totals.fromCards + (fromCards ? kinds.length : 0),
      network:
        this.totals.network + kinds.filter(({ verdict }) => verdict.kind === 'network').length,
      refused,
    };
  }

  private apply(changes: readonly Change[]): void {
    const differing = changes.filter(
      ({ ref, verdict }) =>
        this.store.kindOf(ref.companyKey, ref.sourceId) !== (verdict.kind ?? undefined),
    );
    this.remove(differing.filter(({ verdict }) => !verdict.kind).map(({ ref }) => ref));
    const writes = differing.filter(({ verdict }) => verdict.kind);
    if (this.options.mode !== 'on' || writes.length === 0) return;
    this.transaction(() => {
      for (const { ref, verdict, evidence } of writes)
        if (verdict.kind)
          this.store.write(ref.companyKey, ref.sourceId, verdict.kind, evidence, this.now());
    });
    this.totals = { ...this.totals, written: this.totals.written + writes.length };
  }

  private remove(links: readonly { companyKey: string; sourceId: string }[]): void {
    if (this.options.mode !== 'on' || links.length === 0) return;
    this.transaction(() => {
      for (const { companyKey, sourceId } of links) this.store.remove(companyKey, sourceId);
    });
    this.totals = { ...this.totals, removed: this.totals.removed + links.length };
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

  private report(done: boolean): BoardLinkReport {
    return { done, ...this.totals };
  }

  private finish(over: Partial<BoardLinkReport> = {}): BoardLinkReport {
    const report = { ...this.report(true), ...over };
    this.phase = 'count';
    this.shared = undefined;
    this.cards = undefined;
    this.placementCursor = 'ats:';
    this.linkCursor = { companyKey: '', sourceId: '' };
    this.totals = EMPTY;
    return report;
  }
}

export const BOARD_LINK_TICK_BUDGET_MS = 100;
export const BOARD_LINK_PASS_PAUSE_MS = 12 * 60 * 60_000;

/** Portions within the budget of one maintenance tick, then a rest until the next pass. */
export class BoardLinkTicker {
  private nextPassAt = 0;

  constructor(
    private readonly backfill: Pick<BoardLinkBackfill, 'step'>,
    private readonly now: () => number = Date.now,
  ) {}

  tick(): BoardLinkReport | undefined {
    const startedAt = this.now();
    if (startedAt < this.nextPassAt) return undefined;
    do {
      const report = this.backfill.step();
      if (report.done) {
        this.nextPassAt = this.now() + BOARD_LINK_PASS_PAUSE_MS;
        return report;
      }
    } while (this.now() - startedAt < BOARD_LINK_TICK_BUDGET_MS);
    return undefined;
  }
}
