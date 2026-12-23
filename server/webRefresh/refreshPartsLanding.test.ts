import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { LANDING_VACANCY_ROWS } from '../../shared/landingStats';
import { VACANCY_CATALOG_ENTRIES_TABLE } from '../data/sqliteSchema';
import { writeLandingStats } from '../landing/landingStatsJob';
import { CATALOG_TEXT_HIDDEN_TABLE_SQL } from '../vacancies/catalogTextHidden';
import { readWebRefresh } from './refreshParts';

const dir = mkdtempSync(join(tmpdir(), 'oq-landing-'));
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe('B891: лента главной не ждёт пересчёта снимка', () => {
  it('отмеченная «без текста» карточка уходит из ленты сразу', async () => {
    const path = join(dir, 'db.sqlite');
    const db = new DatabaseSync(path);
    db.exec(VACANCY_CATALOG_ENTRIES_TABLE);
    db.exec(CATALOG_TEXT_HIDDEN_TABLE_SQL);
    const add = db.prepare(
      `INSERT INTO catalog_entries (cluster_id, entry_key, path, title, company, location, is_remote, salary_label, summary,
         skills_json, source_url, source_name, published_at, last_seen_at, source_count, status, place_slug, place_label,
         role_slug, role_label, published_ms, last_seen_ms)
       VALUES (?, ?, ?, ?, 'Acme', NULL, 0, '100 000 ₽', '', '[]', 'https://x', NULL, 'd', 'd', 1, 'active', NULL, NULL, NULL, NULL, ?, 1)`,
    );
    add.run('cluster-empty', 'a', '/vacancies/job/empty', 'Бухгалтер по расчётам', 2000);
    add.run('cluster-full', 'b', '/vacancies/job/full', 'Инженер по качеству', 1000);
    db.prepare('INSERT INTO catalog_text_hidden (cluster_id) VALUES (?)').run('cluster-empty');
    writeLandingStats(
      db,
      {
        activeCount: 2,
        sourceCount: 1,
        remoteCount: 0,
        updatedAt: '2026-12-22',
        vacancies: Array.from({ length: LANDING_VACANCY_ROWS }, () => ({}) as never),
        feed: [],
      },
      new Date('2026-12-22T00:00:00Z'),
    );
    db.close();

    for await (const part of readWebRefresh({ path, job: 'landing', sitemapSeen: null })) {
      if (part.kind !== 'landing') continue;
      // B926: карточка без текста в ленту не попадает вовсе.
      expect(part.stats?.feed?.map((row) => row.href)).toEqual(['/vacancies/job/full']);
      return;
    }
    throw new Error('landing part is missing');
  });
});
