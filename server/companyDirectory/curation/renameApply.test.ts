import { DatabaseSync } from 'node:sqlite';
import { packPayload, VACANCY_POOL_TEXT_TABLE } from '../../vacancies/poolText';
import { describe, expect, it } from 'vitest';
import { applyCurationLayer } from './curationSchema';
import { enqueueRename, renameProgress, renameStep } from './renameApply';
import { PLACEMENT_TABLES } from '../placement/placementSchema';
import { CLOSED_CARDS_TABLES } from '../../data/closedCardsSchema';
import { COMPANY_DIRECTORY_MIGRATION } from '../../data/companyDirectorySchema';

/**
 * B761 (prod 08.12): 6 285 renames queued after a name clean-up, and each of them walked all
 * 2.1 million clusters on its own. The queue now shares one walk.
 */
const CLUSTERS = 9_000;

function setup(): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  db.exec(COMPANY_DIRECTORY_MIGRATION);
  db.exec('ALTER TABLE company_directory ADD COLUMN evidence TEXT');
  db.exec(PLACEMENT_TABLES + CLOSED_CARDS_TABLES);
  db.exec(`CREATE TABLE vacancy_pool (id TEXT PRIMARY KEY, source_id TEXT NOT NULL, payload TEXT NOT NULL);
    CREATE TABLE vacancy_pool_index (id TEXT PRIMARY KEY, search_text TEXT NOT NULL DEFAULT '');
    CREATE TABLE vacancy_clusters (id TEXT PRIMARY KEY, company TEXT NOT NULL, cluster_json TEXT NOT NULL);
    CREATE TABLE catalog_entries (cluster_id TEXT PRIMARY KEY, company TEXT NOT NULL);`);
  applyCurationLayer(db);
  // A rename from a board code reads whole pool records, packed descriptions included.
  db.exec(VACANCY_POOL_TEXT_TABLE);
  return db;
}

function addCluster(db: DatabaseSync, id: string, company: string, json?: string): void {
  db.prepare('INSERT INTO vacancy_clusters (id, company, cluster_json) VALUES (?, ?, ?)').run(
    id,
    company,
    json ?? JSON.stringify({ canonicalCompany: company, sources: [{ company }] }),
  );
  db.prepare('INSERT INTO catalog_entries VALUES (?, ?)').run(id, company);
}

function fill(db: DatabaseSync, names: readonly string[]): void {
  db.exec('BEGIN');
  for (let i = 0; i < CLUSTERS; i += 1) {
    addCluster(db, `c${i}`, i % 100 === 0 ? names[(i / 100) % names.length]! : 'Other Ltd');
  }
  db.exec('COMMIT');
}

function drain(db: DatabaseSync): number {
  let steps = 0;
  while (!renameStep(db).done) {
    steps += 1;
    if (steps > 10_000) throw new Error('rename queue never ends');
  }
  return steps;
}

const companies = (db: DatabaseSync) =>
  db.prepare('SELECT id, company, cluster_json FROM vacancy_clusters ORDER BY id').all();

describe('shared cluster walk of queued renames (B761)', () => {
  const names = Array.from({ length: 30 }, (_, index) => `Firm ${index}`);

  it('needs one walk for the whole queue, not one per job', () => {
    const db = setup();
    fill(db, names);
    names.forEach((name, index) => enqueueRename(db, `key${index}`, name, `${name} Group`, 1));

    const steps = drain(db);

    // 30 pool portions, then the walk: 3 windows of 4000 plus the extra ones the 40-row cap makes.
    expect(steps).toBeLessThan(30 + 8);
    expect(
      db
        .prepare("SELECT count(*) AS n FROM vacancy_clusters WHERE company LIKE 'Firm % Group'")
        .get(),
    ).toEqual({ n: 90 });
    expect(db.prepare('SELECT DISTINCT status FROM company_rename_job').all()).toEqual([
      { status: 'done' },
    ]);
    expect(renameProgress(db, 'key0')).toMatchObject({ status: 'done', rowsDone: 3 });
    expect(db.prepare("SELECT company FROM catalog_entries WHERE cluster_id = 'c0'").get()).toEqual(
      {
        company: 'Firm 0 Group',
      },
    );
  });

  it('gives what the jobs would give one after another: chains and a shared old name', () => {
    const jobs = [
      ['a', 'Alpha', 'Beta'],
      ['b', 'Beta', 'Gamma'],
      ['c', 'Delta', 'First'],
      ['d', 'Delta', 'Second'],
      ['e', 'Gamma Careers', 'Never'],
    ] as const;
    const build = () => {
      const db = setup();
      for (const [index, name] of ['Alpha', 'alpha careers', 'Beta', 'Delta', 'Gamma'].entries()) {
        addCluster(db, `c${index}`, name);
      }
      return db;
    };
    const oneByOne = build();
    for (const [key, from, to] of jobs) {
      enqueueRename(oneByOne, key, from, to, 1);
      drain(oneByOne);
    }
    const together = build();
    for (const [key, from, to] of jobs) enqueueRename(together, key, from, to, 1);
    drain(together);

    expect(companies(together)).toEqual(companies(oneByOne));
  });

  it('lets a job that is already half way keep its place', () => {
    const db = setup();
    fill(db, ['Old', 'Late']);
    enqueueRename(db, 'late', 'Late', 'Later', 1);
    db.exec(
      "UPDATE company_rename_job SET phase = 'clusters', status = 'running', cluster_cursor = 5000",
    );
    enqueueRename(db, 'old', 'Old', 'New', 2);

    drain(db);

    const left = (name: string, from: number, to: number) =>
      (
        db
          .prepare(
            'SELECT count(*) AS n FROM vacancy_clusters WHERE company = ? AND rowid > ? AND rowid <= ?',
          )
          .get(name, from, to) as { n: number }
      ).n;
    expect(left('Old', 0, CLUSTERS)).toBe(0);
    expect(left('Late', 5000, CLUSTERS)).toBe(0);
    // Below its saved position the job does not walk again.
    expect(left('Late', 0, 5000)).toBeGreaterThan(0);
  });

  it('a broken cluster is left as it is and does not fail the queue', () => {
    const db = setup();
    addCluster(db, 'bad', 'Alpha', '{broken');
    addCluster(db, 'bad-shape', 'Alpha', 'null');
    addCluster(db, 'good', 'Alpha');
    enqueueRename(db, 'a', 'Alpha', 'Beta', 1);

    drain(db);

    expect(db.prepare('SELECT id, company FROM vacancy_clusters ORDER BY id').all()).toEqual([
      { id: 'bad', company: 'Alpha' },
      { id: 'bad-shape', company: 'Alpha' },
      { id: 'good', company: 'Beta' },
    ]);
    expect(renameProgress(db, 'a')).toMatchObject({ status: 'done' });
  });
});

describe('a board number renamed to a name (B969)', () => {
  const cluster = (company: string, sourceId: string) =>
    JSON.stringify({ canonicalCompany: company, sources: [{ company, sourceId }] });

  it('changes only the clusters of the company’s own sources', () => {
    const db = setup();
    db.prepare(
      'INSERT INTO company_placement (placement_id, company_key, type, source_id, discovered_by, priority, updated_at) VALUES (?, ?, ?, ?, ?, 1, 1)',
    ).run('p1', 'winona', 'ats', 'ats-jobappnetwork-21843', 'test');
    addCluster(db, 'own', '21843', cluster('21843', 'ats-jobappnetwork-21843'));
    addCluster(db, 'foreign', '21843', cluster('21843', 'ats-paycom-21843'));
    enqueueRename(db, 'winona', '21843', 'Winona PR', 1);

    drain(db);

    expect(companies(db)).toEqual([
      expect.objectContaining({ id: 'foreign', company: '21843' }),
      expect.objectContaining({ id: 'own', company: 'Winona PR' }),
    ]);
  });

  it('rolling back one of two same-named companies leaves the other as it is', () => {
    const db = setup();
    db.prepare(
      'INSERT INTO company_placement (placement_id, company_key, type, source_id, discovered_by, priority, updated_at) VALUES (?, ?, ?, ?, ?, 1, 1)',
    ).run('p1', 'winona', 'ats', 'ats-jobappnetwork-21843', 'test');
    addCluster(db, 'own', 'Winona PR', cluster('Winona PR', 'ats-jobappnetwork-21843'));
    addCluster(db, 'namesake', 'Winona PR', cluster('Winona PR', 'ats-greenhouse-winonapr'));
    enqueueRename(db, 'winona', 'Winona PR', '21843', 1);

    drain(db);

    expect(companies(db)).toEqual([
      expect.objectContaining({ id: 'namesake', company: 'Winona PR' }),
      expect.objectContaining({ id: 'own', company: '21843' }),
    ]);
  });

  it('rewrites the search text from the vacancy, not by replacing the number inside it', () => {
    const db = setup();
    const payload = {
      id: 'v1',
      company: '21843',
      title: 'Cook',
      description: 'Zip 218430',
      skills: [],
    };
    // No placement row: the directory's own board is the only link to the vacancies.
    db.prepare(
      `INSERT INTO company_directory (company_key, company_name, source_type, ats_provider, ats_slug,
         status, created_at, updated_at) VALUES ('winona', 'Winona PR', 'ats_direct', 'jobappnetwork', '21843', 'active', 'x', 'x')`,
    ).run();
    db.prepare('INSERT INTO vacancy_pool VALUES (?, ?, ?)').run(
      'v1',
      'ats-jobappnetwork-21843',
      JSON.stringify(payload),
    );
    db.prepare('INSERT INTO vacancy_pool_index VALUES (?, ?)').run('v1', 'cook 21843 zip 218430');
    const packed = packPayload(
      JSON.stringify({ ...payload, description: `Zip 218430 ${'kitchen '.repeat(90)}` }),
    );
    db.prepare('UPDATE vacancy_pool SET payload = ? WHERE id = ?').run(packed.payload, 'v1');
    db.prepare('INSERT INTO vacancy_pool_text VALUES (?, ?)').run('v1', packed.textPack);
    enqueueRename(db, 'winona', '21843', 'Winona PR', 1);

    drain(db);

    const row = db.prepare('SELECT search_text FROM vacancy_pool_index').get() as {
      search_text: string;
    };
    expect(row.search_text).toContain('winona pr');
    expect(row.search_text).toContain('218430');
  });
});
