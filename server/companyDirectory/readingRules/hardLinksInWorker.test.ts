import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { applyCurationLayer } from '../curation/curationSchema';
import { PLACEMENT_TABLES } from '../placement/placementSchema';
import { enqueueHardLinks, enqueueHardLinksInWorker } from './hardLinks';
import { readReview } from './reviewStore';

/**
 * B761 (вторая правка): выборка «трудных» ссылок идёт по всей таблице состояний площадок
 * (прод 15.12: 16 с без единой строки) и держала цикл событий. Она идёт в потоке чтения,
 * запись в очередь остаётся в основном потоке; результат тот же, что у синхронного варианта.
 */
const directories: string[] = [];
const databases: DatabaseSync[] = [];

afterEach(() => {
  databases.splice(0).forEach((db) => db.close());
  directories.splice(0).forEach((d) => rmSync(d, { recursive: true, force: true }));
});

function fileDb(): DatabaseSync {
  const directory = mkdtempSync(join(tmpdir(), 'hard-links-'));
  directories.push(directory);
  const db = new DatabaseSync(join(directory, 'app.db'));
  databases.push(db);
  db.exec('PRAGMA journal_mode = WAL');
  db.exec(`CREATE TABLE company_directory (company_key TEXT PRIMARY KEY, company_name TEXT, website_url TEXT, careers_url TEXT,
    linkedin_url TEXT, linkedin_org_id TEXT, status TEXT, geo TEXT, industry TEXT, domain_group TEXT, notes TEXT,
    source_type TEXT, created_at TEXT, updated_at TEXT)`);
  db.exec(PLACEMENT_TABLES);
  db.exec(`CREATE TABLE IF NOT EXISTS vacancy_source_state (source_id TEXT PRIMARY KEY, last_sync_at TEXT, last_status TEXT,
    last_error_message TEXT, items_found_total INTEGER NOT NULL DEFAULT 0, items_active_total INTEGER NOT NULL DEFAULT 0,
    observations TEXT, sync_requested_at TEXT, sync_started_at TEXT)`);
  applyCurationLayer(db);
  db.exec(
    "INSERT INTO company_directory (company_key, company_name, status, source_type, created_at, updated_at) VALUES ('x5','X5','active','x','x','x')",
  );
  db.exec(`INSERT INTO company_placement (placement_id, company_key, type, priority, discovered_by, url, source_id, updated_at) VALUES
    ('p1','x5','employer_site',1,'admin','https://a.ru/jobs','src-a',1),
    ('p2','x5','employer_site',1,'admin','https://b.ru/jobs','src-b',1)`);
  db.exec(`INSERT INTO vacancy_source_state (source_id, last_status, last_error_message, last_sync_at) VALUES
    ('src-a','error','corporate_source_quality_failed: kept 0','2026-12-01'),
    ('src-b','error','fetch failed','2026-12-01')`);
  return db;
}

describe('B761: очередь трудных ссылок', () => {
  it('поток чтения ставит в очередь то же, что синхронный вариант', async () => {
    const db = fileDb();
    expect(await enqueueHardLinksInWorker(db, 5)).toBe(1);
    expect(readReview(db, 'src-a').queue).toMatchObject({ state: 'queued', origin: 'auto' });
    expect(readReview(db, 'src-b').queue).toBeNull();
    // Вторая выборка ничего нового не находит, как и у синхронного варианта.
    expect(await enqueueHardLinksInWorker(db, 6)).toBe(0);
    expect(enqueueHardLinks(db, 6)).toBe(0);
  });
});
