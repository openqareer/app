import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MIGRATION_23, VACANCY_CATALOG_ENTRIES_TABLE } from '../data/sqliteSchema';
import { VACANCY_POOL_TEXT_TABLE } from '../vacancies/poolText';
import { prepareSitemapTables } from './catalogSitemapJob';
import { nextSize, scanCardCandidates } from './catalogSitemapCardScan';
import { selectSitemapCards } from './catalogSitemapCardSelection';

/** Разбор ступени «стоит» 300 мс: так видно, входит ли он во время порции. */
const slow = vi.hoisted(() => ({ tierMs: 0 }));
vi.mock('./catalogCardAudience', async (original) => {
  const real = await original<typeof import('./catalogCardAudience')>();
  return {
    ...real,
    cardTier: (card: Parameters<typeof real.cardTier>[0]) => {
      if (slow.tierMs > 0) vi.setSystemTime(Date.now() + slow.tierMs);
      return real.cardTier(card);
    },
  };
});

const NOW = new Date('2026-12-27T12:00:00.000Z');
const dirs: string[] = [];

afterEach(() => {
  slow.tierMs = 0;
  vi.useRealTimers();
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function fill(db: DatabaseSync, count: number): void {
  db.exec(VACANCY_CATALOG_ENTRIES_TABLE);
  db.exec(MIGRATION_23);
  db.exec(VACANCY_POOL_TEXT_TABLE);
  prepareSitemapTables(db);
  const entry = db.prepare(
    `INSERT INTO catalog_entries (cluster_id, entry_key, path, title, company, location, is_remote,
       summary, skills_json, source_url, published_at, last_seen_at, source_count, status,
       role_slug, published_ms, last_seen_ms)
     VALUES (?, ?, ?, 'Developer', 'Acme', 'Berlin, Germany', 0, ?, '[]', 'https://x', ?, ?, 1,
       'active', 'developer', ?, ?)`,
  );
  const cluster = db.prepare(
    `INSERT INTO vacancy_clusters (id, fingerprint, title, company, cluster_json, items_count, updated_at)
     VALUES (?, ?, 't', 'c', ?, 1, 0)`,
  );
  for (let i = 0; i < count; i += 1) {
    const at = NOW.toISOString();
    entry.run(
      `c${i}`,
      `k${i}`,
      `/vacancies/job/k${i}`,
      'Build the product. '.repeat(10),
      at,
      at,
      +NOW,
      +NOW,
    );
    cluster.run(`c${i}`, `k${i}`, JSON.stringify({ sources: [{ sourceId: `s${i}` }] }));
  }
}

describe('порции обхода (B976)', () => {
  it('размер подстраивается под 250 мс и не превышает 10 000 строк', () => {
    expect(nextSize(1_000, 500)).toBe(500);
    expect(nextSize(2_000, 250)).toBe(2_000);
    expect(nextSize(9_000, 1)).toBe(10_000);
  });

  it('растёт не быстрее чем на четверть за порцию', () => {
    expect(nextSize(4_000, 1)).toBe(5_000);
  });

  it('время порции включает разбор ступеней, а не только чтение', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const db = new DatabaseSync(':memory:');
    fill(db, 3);
    slow.tierMs = 300;
    const times: number[] = [];
    await scanCardCandidates(db, NOW, {
      chunkRows: 3,
      pause: async () => undefined,
      onChunk: (chunk) => times.push(chunk.syncMs),
    });
    expect(times).toEqual([900]);
  });

  it('во время паузы нет открытого чтения: контрольная точка проходит без busy', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'oq-scan-'));
    dirs.push(dir);
    const path = join(dir, 'db.sqlite');
    const writer = new DatabaseSync(path);
    writer.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 0;');
    fill(writer, 450);
    const reader = new DatabaseSync(path, { readOnly: true });
    const busy: number[] = [];
    const pause = async () => {
      writer.exec('UPDATE catalog_entries SET source_count = source_count + 1 WHERE rowid = 1');
      const row = writer.prepare('PRAGMA wal_checkpoint(TRUNCATE)').get() as { busy: number };
      busy.push(row.busy);
    };
    // 450 кандидатов: паузы и после порций обхода, и в проверке кандидатов.
    await selectSitemapCards(reader, NOW, 450, { chunkRows: 100, pause });
    reader.close();
    writer.close();
    expect(busy.length).toBeGreaterThan(5);
    expect(busy.every((value) => value === 0)).toBe(true);
  });
});
