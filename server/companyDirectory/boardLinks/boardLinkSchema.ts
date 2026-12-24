/**
 * B910: boards several companies point at, counted by the link pass from `company_source`. The link
 * itself is the `kind` of a `company_source` row: `same_company` or `network`.
 */
export const BOARD_LINK_TABLES = `
CREATE TABLE IF NOT EXISTS company_board_shared (
  source_id TEXT PRIMARY KEY,
  companies INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
) STRICT, WITHOUT ROWID;
`;
