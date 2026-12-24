import type { DatabaseSync, StatementSync } from 'node:sqlite';
import { atsBoardSourceId, type AtsProvider } from '../../vacancies/atsBoardAdapters';
import { PLACEMENT_TABLES } from '../placement/placementSchema';
import { judgeBoardLink, type BoardLinkRefusal, type BoardLinkVerdict } from './boardLinkRules';
import { CountryCheck } from './countryCheck';
import { BoardLinkStore, boardOfSource, type BoardRef } from './boardLinkStore';
import { knownRefusal } from './knownRefusals';
import { isCardBoard, SharedBoards, SourceRows } from './sharedBoards';

/**
 * B910: confirms the boards of `company_source` that are already read under a second card, and adds
 * those known only from a placement. A pass counts the companies of every board, walks the placements
 * without a source of their own, then the boards the cards name, then rechecks the confirmed links.
 * Cards, placements and `source_id` are only read. A second pass over the same data writes nothing.
 */
export type BoardLinkMode = 'off' | 'count' | 'on';

export interface BoardLinkReport {
  readonly done: boolean;
  /** False until the sources of the cards are written: without them a shared board looks like an own one. */
  readonly ready: boolean;
  readonly checked: number;
  readonly linked: number;
  /** Of the linked ones: named by the card alone. */
  readonly fromCards: number;
  readonly network: number;
  readonly written: number;
  readonly removed: number;
  readonly refused: Readonly<Partial<Record<BoardLinkRefusal, number>>>;
}

interface Options {
  readonly mode: Exclude<BoardLinkMode, 'off'>;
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
}

type Phase = 'count' | 'placements' | 'cards' | 'recheck';

/** Sources per page: reads only, and most rows are job sites passed by. */
const SOURCE_CHUNK = 500;
/** Placements per page: each row costs several point reads. */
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
  private readonly countries: CountryCheck;
  private readonly placementPage: StatementSync;
  private readonly ownSource: StatementSync;
  private readonly boardPlace: StatementSync;
  private readonly isRead: StatementSync;
  private phase: Phase = 'count';
  private shared: SharedBoards | undefined;
  private sources: SourceRows | undefined;
  private placementCursor = 'ats:';
  private totals = EMPTY;

  constructor(
    private readonly database: DatabaseSync,
    private readonly options: Options,
  ) {
    this.chunk = options.chunk ?? ROW_CHUNK;
    this.now = options.now ?? Date.now;
    database.exec(PLACEMENT_TABLES);
    this.store = new BoardLinkStore(database);
    this.countries = new CountryCheck(database);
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
    this.isRead = database.prepare('SELECT 1 AS hit FROM vacancy_source_state WHERE source_id = ?');
  }

  /** One short portion; `done` ends the pass and the next call starts a new one. */
  step(): BoardLinkReport {
    if (this.phase === 'count') return this.countStep();
    if (this.phase === 'placements') return this.placementStep();
    return this.phase === 'cards' ? this.cardStep() : this.recheckStep();
  }

  private countStep(): BoardLinkReport {
    this.shared ??= new SharedBoards(this.database, this.options.chunk ?? SOURCE_CHUNK);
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
      return verdict ? [{ ref, verdict }] : [];
    });
    // Counted and passed after the write: a busy database repeats the same page on the next tick.
    this.apply(changes);
    this.count(changes);
    const last = rows[rows.length - 1];
    if (last) this.placementCursor = last.placementId;
    if (rows.length < this.chunk) this.phase = 'cards';
    return this.report(false);
  }

  /** Companies whose board only the card names: no board place was ever added. */
  private cardStep(): BoardLinkReport {
    const sources = this.sourceRows();
    const { rows, last } = sources.read();
    const changes = rows.filter(isCardBoard).flatMap(({ companyKey, source }): Change[] => {
      const board = boardOfSource(source);
      if (!board || !this.isRead.get(source)) return [];
      if (this.ownSource.get(companyKey) || this.boardPlace.get(companyKey)) return [];
      const ref = { companyKey, ...board, sourceId: source };
      const verdict = this.judge(ref, true);
      return verdict ? [{ ref, verdict }] : [];
    });
    this.apply(changes);
    this.count(changes, true);
    sources.passed(rows);
    if (last) this.nextPhase('recheck');
    return this.report(false);
  }

  /** A confirmed link loses its ground when nothing points at the board any more, the board leaves the poll, the admin rejects it or the company is hidden. */
  private recheckStep(): BoardLinkReport {
    const sources = this.sourceRows();
    const { rows, last } = sources.read();
    const lost = rows
      .filter(({ kind }) => kind === 'same_company' || kind === 'network')
      .map(({ companyKey, source }) => {
        const board = boardOfSource(source);
        return {
          companyKey,
          sourceId: source,
          provider: board?.provider ?? '',
          slug: board?.slug ?? '',
        };
      })
      .filter(
        (ref) =>
          !this.isRead.get(ref.sourceId) ||
          !this.store.namesOf(ref) ||
          !this.store.hasEvidence(ref.companyKey, ref.sourceId) ||
          this.refusal(ref) !== null,
      );
    this.remove(lost);
    sources.passed(rows);
    return last ? this.finish() : this.report(false);
  }

  private sourceRows(): SourceRows {
    this.sources ??= new SourceRows(this.database, this.options.chunk ?? SOURCE_CHUNK);
    return this.sources;
  }

  private nextPhase(phase: Phase): void {
    this.phase = phase;
    this.sources = undefined;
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
    const verdict = judgeBoardLink({
      companyKey: ref.companyKey,
      ...names,
      provider: ref.provider,
      // A placement may keep a longer address of the same board; both must get one verdict.
      slug: boardOfSource(ref.sourceId)?.slug ?? ref.slug,
      otherCompanies: this.shared?.othersThan(ref.companyKey, ref.sourceId) ?? 0,
      oneBrand: this.shared?.oneBrand(ref.companyKey, ref.sourceId) ?? false,
      fromCard,
    });
    return verdict.kind && this.countries.differ(ref.companyKey, ref.sourceId)
      ? { refusal: 'country_differs' }
      : verdict;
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
      for (const { ref, verdict } of writes)
        if (verdict.kind) this.store.write(ref.companyKey, ref.sourceId, verdict.kind);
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
    this.sources = undefined;
    this.placementCursor = 'ats:';
    this.totals = EMPTY;
    return report;
  }
}
