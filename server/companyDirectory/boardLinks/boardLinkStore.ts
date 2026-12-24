import type { DatabaseSync, StatementSync } from 'node:sqlite';
import { atsBoardSourceId, type AtsProvider } from '../../vacancies/atsBoardAdapters';
import type { BoardLinkKind, BoardLinkRefusal } from './boardLinkRules';

/** Which record ties the company to the board; the name check comes on top of it. */
export type BoardLinkEvidence = 'placement+name' | 'card+name' | 'card' | 'placement';

export interface BoardRef {
  readonly companyKey: string;
  readonly provider: string;
  readonly slug: string;
  readonly sourceId: string;
}

export interface BoardParties {
  readonly companyName: string;
  readonly holderName: string | null;
}

interface AdminRow {
  readonly provider: string | null;
  readonly slug: string | null;
  readonly held?: number | null;
}

/** Point reads and writes of `company_source`, shared by the pass and by the board adoption. */
export class BoardLinkStore {
  private readonly parties: StatementSync;
  private readonly rejected: StatementSync;
  private readonly off: StatementSync;
  private readonly offPlaces: StatementSync;
  private readonly current: StatementSync;
  private readonly upsert: StatementSync;
  private readonly demote: StatementSync;
  private readonly drop: StatementSync;
  private readonly places: StatementSync;

  constructor(database: DatabaseSync) {
    this.parties = database.prepare(`SELECT d.company_name AS companyName, (
        SELECT h.company_name FROM company_placement p JOIN company_directory h ON h.company_key = p.company_key
         WHERE p.source_id = ?) AS holderName
      FROM company_directory d WHERE d.company_key = ? AND d.status <> 'hidden'`);
    this.rejected =
      database.prepare(`SELECT provider, slug, (placement_id <> '' AND placement_id = (
          SELECT placement_id FROM company_placement WHERE source_id = ?2)) AS held
        FROM company_link_rejection WHERE company_key = ?1`);
    this.off =
      database.prepare(`SELECT 1 AS hit WHERE EXISTS (SELECT 1 FROM vacancy_source_switch WHERE source_id = ?1 AND polled = 0)
        OR EXISTS (SELECT 1 FROM company_link_admin WHERE polled = 0 AND placement_id IN (?2,
          (SELECT placement_id FROM company_placement WHERE source_id = ?1)))`);
    this.offPlaces =
      database.prepare(`SELECT p.provider, p.slug FROM company_placement p JOIN company_link_admin a
        ON a.placement_id = p.placement_id AND a.polled = 0 WHERE p.company_key = ? AND p.type = 'ats'`);
    this.current = database.prepare(
      'SELECT kind, evidence FROM company_source WHERE company_key = ? AND source = ?',
    );
    this.upsert = database.prepare(`INSERT INTO company_source (company_key, source, kind, evidence)
      VALUES (?, ?, ?, ?) ON CONFLICT(company_key, source) DO UPDATE SET
        kind = excluded.kind, evidence = excluded.evidence`);
    this.demote = database.prepare(`UPDATE company_source SET kind = 'board', evidence = 'card'
      WHERE company_key = ? AND source = ? AND evidence LIKE 'card%'`);
    this.drop = database.prepare(`DELETE FROM company_source
      WHERE company_key = ? AND source = ? AND evidence NOT LIKE 'card%'`);
    this.places =
      database.prepare(`SELECT p.provider, p.slug, p.source_id AS sourceId FROM company_placement p
      WHERE p.company_key = ? AND p.type = 'ats'
        AND NOT EXISTS (SELECT 1 FROM company_board_adoption a WHERE a.placement_id = p.placement_id)`);
  }

  /** Both names, or undefined for a hidden or missing company. */
  namesOf(ref: BoardRef): BoardParties | undefined {
    return this.parties.get(ref.sourceId, ref.companyKey) as unknown as BoardParties | undefined;
  }

  /** The admin's word on this pair: a removed link or a switched-off board. */
  adminRefusal(ref: BoardRef): Extract<BoardLinkRefusal, 'rejected' | 'switched_off'> | null {
    const { companyKey, provider, slug, sourceId } = ref;
    // Compared by source id: some platforms name the source by a part of the address the admin saw.
    const sameBoard = (row: AdminRow): boolean =>
      Boolean(row.held) ||
      (Boolean(row.provider && row.slug) &&
        atsBoardSourceId(row.provider as AtsProvider, String(row.slug)) === sourceId);
    if ((this.rejected.all(companyKey, sourceId) as unknown as AdminRow[]).some(sameBoard))
      return 'rejected';
    const off =
      this.off.get(sourceId, `ats:${provider}:${slug}`) !== undefined ||
      (this.offPlaces.all(companyKey) as unknown as AdminRow[]).some(sameBoard);
    return off ? 'switched_off' : null;
  }

  /** Whether the card or a placement still points at the board; what the link itself brought does not count. */
  hasEvidence(companyKey: string, sourceId: string): boolean {
    if (this.rowOf(companyKey, sourceId)?.evidence.startsWith('card')) return true;
    const places = this.places.all(companyKey) as unknown as (AdminRow & {
      sourceId: string | null;
    })[];
    return places.some(
      (place) =>
        place.sourceId === sourceId ||
        (Boolean(place.provider && place.slug) &&
          atsBoardSourceId(place.provider as AtsProvider, String(place.slug)) === sourceId),
    );
  }

  /** The confirmed kind of the link; undefined for a board nobody confirmed. */
  kindOf(companyKey: string, sourceId: string): BoardLinkKind | undefined {
    const kind = this.rowOf(companyKey, sourceId)?.kind;
    return kind === 'same_company' || kind === 'network' ? kind : undefined;
  }

  /** What the card said stays in the evidence: the shared boards are counted by it. */
  write(companyKey: string, sourceId: string, kind: BoardLinkKind): void {
    const fromCard = this.rowOf(companyKey, sourceId)?.evidence.startsWith('card') ?? false;
    const base = fromCard ? 'card' : 'placement';
    const evidence: BoardLinkEvidence = kind === 'network' ? base : `${base}+name`;
    this.upsert.run(companyKey, sourceId, kind, evidence);
  }

  /** The link goes; the source the card named stays as an unconfirmed board. */
  remove(companyKey: string, sourceId: string): void {
    this.demote.run(companyKey, sourceId);
    this.drop.run(companyKey, sourceId);
  }

  private rowOf(
    companyKey: string,
    sourceId: string,
  ): { readonly kind: string; readonly evidence: string } | undefined {
    return this.current.get(companyKey, sourceId) as { kind: string; evidence: string } | undefined;
  }
}

const SOURCE_ID = /^ats-([a-z0-9]+)-(.+)$/;

/** Provider and board address of an ATS source id. */
export function boardOfSource(sourceId: string): { provider: string; slug: string } | null {
  const match = SOURCE_ID.exec(sourceId);
  return match ? { provider: match[1]!, slug: match[2]! } : null;
}
