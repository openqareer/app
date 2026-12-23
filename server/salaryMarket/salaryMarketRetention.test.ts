import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { SALARY_MARKET_ROLE_LIMIT } from '../../shared/salaryMarketSnapshot';
import { publishedSalaryRoles, selectSalaryRolesToPublish } from './salaryMarketRetention';

function classified(counts: Record<string, number>): DatabaseSync {
  const database = new DatabaseSync(':memory:');
  database.exec('CREATE TEMP TABLE salary_market_classified (role TEXT, profession_kind TEXT)');
  const insert = database.prepare("INSERT INTO salary_market_classified VALUES (?, 'b267')");
  for (const [role, count] of Object.entries(counts))
    for (let i = 0; i < count; i += 1) insert.run(role);
  return database;
}

/** `limit` roles with ten vacancies each: anything smaller is outside the top. */
function fullTop(): Record<string, number> {
  return Object.fromEntries(
    Array.from({ length: SALARY_MARKET_ROLE_LIMIT }, (_, i) => [`top-${i}`, 10]),
  );
}

describe('salary page retention (B912)', () => {
  it('keeps a published role that left the top while its sample is at least half', () => {
    const database = classified({ ...fullTop(), 'left-the-top': 6, shrunk: 5, gone: 0 });
    const selection = selectSalaryRolesToPublish(database, [
      { role: 'left-the-top', openedSampleSize: 12 },
      { role: 'shrunk', openedSampleSize: 11 },
      { role: 'gone', openedSampleSize: 12 },
    ]);
    expect(selection.roles).toContain('left-the-top');
    expect(selection.roles).not.toContain('shrunk');
    expect(selection.roles).not.toContain('gone');
    expect(selection.roles).toHaveLength(SALARY_MARKET_ROLE_LIMIT + 1);
    expect(selection.openedSampleSizes).toEqual(new Map([['left-the-top', 12]]));
  });

  it('never keeps a sample below the publication minimum', () => {
    const database = classified({ ...fullTop(), tiny: 4 });
    const selection = selectSalaryRolesToPublish(database, [{ role: 'tiny', openedSampleSize: 6 }]);
    expect(selection.roles).not.toContain('tiny');
  });

  it('does not open a role that was never published', () => {
    const database = classified({ ...fullTop(), newcomer: 9 });
    expect(selectSalaryRolesToPublish(database, []).roles).not.toContain('newcomer');
  });

  it('reads the sample a page was opened with, not the last one', () => {
    const database = new DatabaseSync(':memory:');
    expect(publishedSalaryRoles(database)).toEqual([]);
    database.exec('CREATE TABLE salary_market_snapshots (role TEXT PRIMARY KEY, payload TEXT)');
    const insert = database.prepare('INSERT INTO salary_market_snapshots VALUES (?, ?)');
    insert.run('fresh', JSON.stringify({ sampleSize: 40 }));
    insert.run('held', JSON.stringify({ sampleSize: 25, openedSampleSize: 40 }));
    expect(publishedSalaryRoles(database)).toEqual([
      { role: 'fresh', openedSampleSize: 40 },
      { role: 'held', openedSampleSize: 40 },
    ]);
  });
});
