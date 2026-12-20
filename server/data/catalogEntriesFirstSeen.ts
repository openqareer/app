/**
 * B890: when this card first entered the catalog; written once, never updated, so a
 * re-projection or a database repack cannot make an old card «new».
 */
export const CATALOG_ENTRIES_FIRST_SEEN_COLUMN = `
ALTER TABLE catalog_entries ADD COLUMN first_seen_ms INTEGER;
`;
