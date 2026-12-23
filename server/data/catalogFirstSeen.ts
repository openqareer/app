/**
 * B890: when a card first entered the catalog. A table of its own keyed by the card,
 * because `ALTER TABLE catalog_entries ADD COLUMN` on a STRICT big table scans every
 * row at start (B878). A row is written once, when the card is first projected;
 * cards that were there before have no row and are never «new». Removing a card
 * removes its row, so the table never outgrows the catalog.
 */
export const CATALOG_FIRST_SEEN_TABLE = `
CREATE TABLE IF NOT EXISTS catalog_first_seen (
  cluster_id TEXT PRIMARY KEY,
  first_seen_ms INTEGER NOT NULL
) STRICT, WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS catalog_first_seen_at ON catalog_first_seen(first_seen_ms);
`;
