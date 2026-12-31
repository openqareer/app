import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import pairs from './caseTwinBoards.json';
import { isCaseTwin, silenceCaseTwin } from './caseTwinBoards';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const [twin, kept] = pairs[0]!;
const registry = (...ids: string[]) => new Map(ids.map((id) => [id, { enabled: true }]));

describe('двойники досок по регистру (B878)', () => {
  it('в списке только пары четырёх площадок, различающиеся одним регистром', () => {
    for (const [off, on] of pairs) {
      expect(off).not.toBe(on);
      expect(off!.toLowerCase()).toBe(on!.toLowerCase());
      expect(off).toMatch(/^ats-(oracle|ashby|ukg|dayforce)-/u);
    }
    expect(pairs.filter(([, on]) => isCaseTwin(on!))).toEqual([]);
  });

  it('выключает двойника, в каком порядке площадки ни пришли, и не трогает остающуюся', () => {
    const sources = registry(twin!, kept!);
    silenceCaseTwin(sources, kept!);
    expect(sources.get(twin!)!.enabled).toBe(false);
    expect(sources.get(kept!)!.enabled).toBe(true);
  });

  it('без остающейся площадки двойник продолжает опрашиваться', () => {
    const sources = registry(twin!);
    silenceCaseTwin(sources, twin!);
    expect(sources.get(twin!)!.enabled).toBe(true);
  });
});

describe('строки двойника переживают чистку «не видели» (B878)', () => {
  it('у остающейся площадки невиденная запись уходит, у двойника остаётся', () => {
    // Ashby временно не чистится по «не видели» (B911), поэтому пара другой площадки.
    const [twin, kept] = pairs.find(([off]) => off!.startsWith('ats-dayforce-'))!;
    const directory = mkdtempSync(join(tmpdir(), 'oq-twins-'));
    const databasePath = join(directory, 'pool.sqlite');
    const store = new SqliteVacancyPoolStore({ databasePath });
    const database = new DatabaseSync(databasePath);
    const old = Date.now() - 60 * 24 * 60 * 60 * 1000;
    for (const source of [twin!, kept!]) {
      database
        .prepare(
          `INSERT INTO vacancy_pool (id, source_id, published_at, stored_at, payload)
           VALUES (?, ?, ?, ?, '{}')`,
        )
        .run(`${source}:1`, source, new Date().toISOString(), Date.now());
      database
        .prepare(
          `INSERT INTO vacancy_pool_index
             (id, source_id, published_ms, observed_ms, is_active, url, search_text, expired)
           VALUES (?, ?, ?, ?, 1, '', '', 0)`,
        )
        .run(`${source}:1`, source, Date.now(), old);
      database
        .prepare(
          `INSERT INTO company_placement
             (placement_id, type, priority, source_id, last_full_read_at, discovered_by, updated_at)
           VALUES (?1, 'ats', 1, ?1, ?2, 'test', ?2)`,
        )
        .run(source, Date.now());
    }

    store.prune([twin!, kept!]);

    const left = database.prepare('SELECT source_id FROM vacancy_pool').all();
    database.close();
    store.close();
    rmSync(directory, { recursive: true, force: true });
    expect(left).toEqual([{ source_id: twin }]);
  });
});
