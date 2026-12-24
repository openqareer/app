/**
 * B910: boards several companies point at, counted by the link pass from `company_source`. The link
 * itself is the `kind` of a `company_source` row: `same_company` or `network`.
 * `company_board_adoption` marks the placements that got their company from such a link and from nothing
 * else: these, and only these, the placement pass takes back.
 */
export const BOARD_LINK_TABLES = `
CREATE TABLE IF NOT EXISTS company_board_shared (
  source_id TEXT PRIMARY KEY,
  companies INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
) STRICT, WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS company_board_adoption (
  placement_id TEXT PRIMARY KEY,
  company_key TEXT NOT NULL,
  source_id TEXT NOT NULL,
  board_name TEXT NOT NULL,
  adopted_at INTEGER NOT NULL
) STRICT, WITHOUT ROWID;
`;
