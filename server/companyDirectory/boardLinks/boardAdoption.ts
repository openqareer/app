import type { DatabaseSync } from 'node:sqlite';
import { BoardLinkStore, boardOfSource } from './boardLinkStore';
import { mayOwn } from './boardOwner';

/** Remembers that the placement got its company from the link; the row itself must already say so. */
export function markAdoption(
  database: DatabaseSync,
  placementId: string,
  boardName: string,
  now: number,
): void {
  database
    .prepare(
      `INSERT OR REPLACE INTO company_board_adoption
        SELECT placement_id, company_key, source_id, ?, ? FROM company_placement
        WHERE placement_id = ? AND company_key IS NOT NULL AND source_id IS NOT NULL`,
    )
    .run(boardName, now, placementId);
}

interface Adoption {
  readonly placementId: string;
  readonly companyKey: string;
  readonly sourceId: string;
  readonly boardName: string;
  /** 1 when the placement no longer says what the mark says: a merge or an edit took it over. */
  readonly moved: number;
  /** 1 when the admin has a record of this placement: from then on it is the admin's. */
  readonly admin: number;
}

export interface AdoptionPage {
  readonly last: string | undefined;
  readonly released: number;
}

function stillOwned(database: DatabaseSync, store: BoardLinkStore, row: Adoption): boolean {
  const board = boardOfSource(row.sourceId);
  if (!board) return false;
  const ref = { companyKey: row.companyKey, ...board, sourceId: row.sourceId };
  return (
    // A board merely switched off keeps its owner; a rejected link does not.
    store.adminRefusal(ref) !== 'rejected' &&
    store.hasEvidence(row.companyKey, row.sourceId) &&
    mayOwn(database, store, row.companyKey, row.sourceId, row.boardName)
  );
}

/**
 * Asks every adopted board again and takes back the placements that lost their ground, or all of them
 * once the flag is off. The board stays known and gets a card of its own the usual way. Runs inside the
 * caller's transaction.
 */
export function releaseLostAdoptions(
  database: DatabaseSync,
  options: {
    readonly enabled: boolean;
    readonly after: string;
    readonly limit: number;
    readonly now: number;
  },
): AdoptionPage {
  const rows = database
    .prepare(
      `SELECT a.placement_id AS placementId, a.company_key AS companyKey, a.source_id AS sourceId,
        a.board_name AS boardName,
        (p.company_key IS NOT a.company_key OR p.source_id IS NOT a.source_id) AS moved,
        EXISTS (SELECT 1 FROM company_link_admin m WHERE m.placement_id = a.placement_id) AS admin
      FROM company_board_adoption a LEFT JOIN company_placement p ON p.placement_id = a.placement_id
      WHERE a.placement_id > ? ORDER BY a.placement_id LIMIT ?`,
    )
    .all(options.after, options.limit) as unknown as Adoption[];
  const store = new BoardLinkStore(database);
  const unmark = database.prepare('DELETE FROM company_board_adoption WHERE placement_id = ?');
  const detach = database.prepare(
    'UPDATE company_placement SET company_key = NULL, updated_at = ? WHERE placement_id = ?',
  );
  let released = 0;
  for (const row of rows) {
    const foreign = Boolean(row.moved || row.admin);
    if (!foreign && options.enabled && stillOwned(database, store, row)) continue;
    unmark.run(row.placementId);
    if (foreign) continue;
    detach.run(options.now, row.placementId);
    store.remove(row.companyKey, row.sourceId);
    released += 1;
  }
  return {
    last: rows.length < options.limit ? undefined : rows.at(-1)?.placementId,
    released,
  };
}
