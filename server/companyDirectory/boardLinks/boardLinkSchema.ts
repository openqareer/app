/**
 * B910: which board a company is read through when the board's `source_id` belongs to another card.
 * `company_placement.source_id` stays unique and never moves; one board may serve many companies.
 * `company_board_shared` keeps boards several companies point at.
 */
export const BOARD_LINK_TABLES = `
CREATE TABLE IF NOT EXISTS company_board_link (
  company_key TEXT NOT NULL,
  source_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('same_company', 'network')),
  evidence TEXT NOT NULL,
  linked_at INTEGER NOT NULL,
  PRIMARY KEY (company_key, source_id)
) STRICT, WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS company_board_shared (
  source_id TEXT PRIMARY KEY,
  companies INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
) STRICT, WITHOUT ROWID;
`;
