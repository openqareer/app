import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { PLACEMENT_TABLES } from '../placement/placementSchema';
import { checkRepoBoards } from './freehireRepoCheck';

function database(ids: readonly string[]): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  db.exec('CREATE TABLE company_directory (company_key TEXT PRIMARY KEY, ats_provider TEXT, ats_slug TEXT, source_type TEXT, updated_at TEXT, evidence TEXT, status TEXT)');
  db.exec(PLACEMENT_TABLES);
  const insert = db.prepare(
    `INSERT INTO company_placement (placement_id, company_key, type, provider, slug, url, priority, discovered_by, updated_at)
     VALUES (?, ?, 'ats', 'greenhouse', ?, NULL, 1, 'freehire', 0)`,
  );
  for (const id of ids) insert.run(id, `c-${id}`, id);
  return db;
}

describe('проверка досок freehire идёт с наибольшего проверенного ключа (B901)', () => {
  it('берёт следующие по порядку, а новое размещение с меньшим ключом ждёт суточного прохода', async () => {
    const db = database(['b', 'c', 'd']);
    const counted: string[] = [];
    const count = async (_provider: string, slug: string) => {
      counted.push(slug);
      return 0;
    };
    const day = 86_400_000;

    await checkRepoBoards(db, count, 2, 100, () => 1_000);
    expect(counted).toEqual(['b', 'c']);

    db.prepare(
      `INSERT INTO company_placement (placement_id, company_key, type, provider, slug, url, priority, discovered_by, updated_at)
       VALUES ('a', 'c-a', 'ats', 'greenhouse', 'a', NULL, 1, 'freehire', 0)`,
    ).run();
    await checkRepoBoards(db, count, 2, 100, () => 2_000);
    expect(counted).toEqual(['b', 'c', 'd']);

    await checkRepoBoards(db, count, 2, 100, () => 3_000);
    // Ключ ниже проверенных не берётся до суточного прохода с начала.
    expect(counted).toEqual(['b', 'c', 'd']);

    await checkRepoBoards(db, count, 2, 100, () => 3_000 + day);
    expect(counted).toEqual(['b', 'c', 'd', 'a']);
  });
});
