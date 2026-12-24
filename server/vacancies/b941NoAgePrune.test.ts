import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

/**
 * B941, владелец 22.12 и 24.12: вакансия снимается только по подтверждению, не по возрасту.
 * Подтверждение для досок — полное чтение доски после последнего показа, и неделя без показа.
 */
const DAY_MS = 24 * 60 * 60 * 1000;
const SOURCE = 'src-fh-greenhouse-acme';
const directories: string[] = [];

afterEach(() => {
  while (directories.length) rmSync(directories.pop()!, { recursive: true, force: true });
});

function left(input: { readonly source: string; readonly fullReadDaysAgo?: number }): number {
  const directory = mkdtempSync(join(tmpdir(), 'no-age-prune-'));
  directories.push(directory);
  const databasePath = join(directory, 'pool.sqlite');
  const store = new SqliteVacancyPoolStore({ databasePath });
  const database = new DatabaseSync(databasePath);
  const old = Date.now() - 90 * DAY_MS;
  const id = `${input.source}:1`;
  database
    .prepare(
      `INSERT INTO vacancy_pool (id, source_id, published_at, stored_at, payload)
       VALUES (?, ?, ?, ?, '{}')`,
    )
    .run(id, input.source, new Date(old).toISOString(), old);
  database
    .prepare(
      `INSERT INTO vacancy_pool_index
         (id, source_id, published_ms, observed_ms, is_active, url, search_text, expired)
       VALUES (?, ?, ?, ?, 1, '', '', 0)`,
    )
    .run(id, input.source, old, old);
  if (input.fullReadDaysAgo !== undefined) {
    const readAt = Date.now() - input.fullReadDaysAgo * DAY_MS;
    database
      .prepare(
        `INSERT INTO company_placement
           (placement_id, type, priority, source_id, last_full_read_at, discovered_by, updated_at)
         VALUES (?1, 'ats', 1, ?1, ?2, 'test', ?2)`,
      )
      .run(input.source, readAt);
  }

  store.prune([input.source]);

  const rows = database.prepare('SELECT id FROM vacancy_pool').all().length;
  database.close();
  store.close();
  return rows;
}

describe('B941: уборка снимает только подтверждённо закрытое', () => {
  it.each([SOURCE, 'src-hh-search'])('строка 90 дней без полного чтения остаётся (%s)', (source) => {
    expect(left({ source })).toBe(1);
  });

  it('доску прочли целиком, а вакансии в ней не было три месяца — уходит', () => {
    expect(left({ source: SOURCE, fullReadDaysAgo: 1 })).toBe(0);
  });

  it('полное чтение было раньше последнего показа — остаётся', () => {
    expect(left({ source: SOURCE, fullReadDaysAgo: 120 })).toBe(1);
  });
});
