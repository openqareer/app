/**
 * B910: every source of vacancies a company is known by, one row each. `source` is the FreeHire label
 * of a job site («linkedin») or the `source_id` of a board («ats-greenhouse-acme»), so a company has as
 * many rows as it has sources. The company's own sources stay in `company_placement`.
 * `jobs` is what FreeHire counted there; NULL when several boards share one label and cannot be told
 * apart. There is no timestamp: a million rows are written once and the card keeps its own date.
 */
export const COMPANY_SOURCE_TABLES = `
CREATE TABLE IF NOT EXISTS company_source (
  company_key TEXT NOT NULL,
  source TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('platform', 'board', 'same_company', 'network')),
  jobs INTEGER,
  example TEXT,
  evidence TEXT NOT NULL,
  PRIMARY KEY (company_key, source)
) STRICT, WITHOUT ROWID;
`;
