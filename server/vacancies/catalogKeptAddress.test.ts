import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { VACANCY_CATALOG_ENTRIES_TABLE } from '../data/sqliteSchema';
import { prepareCatalogProjectionStatements, writeCatalogEntry } from './catalogEntryWriter';
import type { VacancyCluster } from '../domain/unifiedVacancy';
import type { CatalogEntryRow } from './vacancyCatalogProjection';

/** B969: the employer's name arrives where a board number stood; the card address stays. */
function setup() {
  const db = new DatabaseSync(':memory:');
  db.exec(VACANCY_CATALOG_ENTRIES_TABLE);
  db.exec(
    `CREATE TABLE IF NOT EXISTS vacancy_catalog_redirects (old_key TEXT, old_path TEXT, new_cluster_id TEXT, step_id TEXT)`,
  );
  const statements = prepareCatalogProjectionStatements(db);
  const write = (company: string, path: string, board = '1'): string => {
    const entry: CatalogEntryRow = {
      clusterId: 'c1',
      key: 'k1',
      path,
      title: 'Cook',
      company,
      isRemote: false,
      summary: 's',
      skills: [],
      sourceUrl: 'u',
      publishedAt: '2026-12-20',
      lastSeenAt: '2026-12-20',
      sourceCount: 1,
      status: 'active',
    };
    const sources = [{ sourceId: `ats-jobappnetwork-${board}` }];
    writeCatalogEntry({ id: 'c1', sources } as unknown as VacancyCluster, statements, entry);
    return (db.prepare('SELECT path FROM catalog_entries').get() as { path: string }).path;
  };
  return { write };
}

describe('card address after a board number got a name (B969)', () => {
  it.each(['21843', '21ed60f6-1c2b-4d3e-9f10-0a1b2c3d4e5f'])(
    'keeps «%s» in the address',
    (code) => {
      const { write } = setup();
      const published = `/vacancies/job/cook-at-${code}-k1`;
      write(code, published, code);
      expect(write('Winona PR', '/vacancies/job/cook-at-winona-pr-k1', code)).toBe(published);
    },
  );

  it('moves the address of a company whose digits are its name, not its board', () => {
    const { write } = setup();
    write('1440', '/vacancies/job/cook-at-1440-k1', '21843');
    expect(write('1440 Group', '/vacancies/job/cook-at-1440-group-k1', '21843')).toBe(
      '/vacancies/job/cook-at-1440-group-k1',
    );
  });

  it('moves the address of a renamed company with a real name', () => {
    const { write } = setup();
    write('Acme', '/vacancies/job/cook-at-acme-k1');
    expect(write('Acme Foods', '/vacancies/job/cook-at-acme-foods-k1')).toBe(
      '/vacancies/job/cook-at-acme-foods-k1',
    );
  });
});
