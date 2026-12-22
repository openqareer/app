import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { scheduleWorkdayRestore } from './workdayRestore';

const entries = Array.from({ length: 12 }, (_, i) => [`v${i}`, `https://x/site/job/${i}`] as const);

function run(database: DatabaseSync) {
  const restored: string[] = [];
  const events: Record<string, unknown>[] = [];
  scheduleWorkdayRestore(database, {
    entries,
    restore: (id) => restored.push(id),
    log: (event) => events.push(event),
    later: (task) => task(),
  });
  return { restored, events };
}

describe('B878 one-time Workday restore', () => {
  it('restores only rows that are still expired, once', () => {
    const database = new DatabaseSync(':memory:');
    database.exec('CREATE TABLE vacancy_pool (id TEXT, expired_at TEXT)');
    const add = database.prepare('INSERT INTO vacancy_pool VALUES (?, ?)');
    for (const [id] of entries) add.run(id, id === 'v3' ? null : '2026-12-06');
    const first = run(database);
    expect(first.restored).toHaveLength(11);
    expect(first.restored).not.toContain('v3');
    expect(first.events).toEqual([{ event: 'workday_restore_done', restored: 11, listed: 12 }]);
    expect(run(database).restored).toEqual([]);
  });
});
