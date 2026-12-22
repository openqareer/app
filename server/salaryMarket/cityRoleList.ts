import { existsSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { publicCatalogEntrySql } from '../vacancies/catalogTextHidden';
import { MIN_LISTING_SIZE } from '../vacancies/vacancyCatalogFacets';

/**
 * The salary page counts a profession by the ontology, the catalog lists it by the published
 * title: «SMM-менеджер» lives at `/moscow/smm-manager`, and `/moscow/social-media-manager`
 * answers 410 (prod 21.12). An index lookup of at most three rows.
 */
export function hasCityRoleList(databasePath: string, place: string, role: string): boolean {
  if (!existsSync(databasePath)) return false;
  const database = new DatabaseSync(databasePath, { readOnly: true });
  try {
    return (
      database
        .prepare(
          `SELECT 1 FROM catalog_entries
            WHERE ${publicCatalogEntrySql()} AND role_slug = ? AND place_slug = ? LIMIT ?`,
        )
        .all(role, place, MIN_LISTING_SIZE).length === MIN_LISTING_SIZE
    );
  } catch {
    return false;
  } finally {
    database.close();
  }
}
