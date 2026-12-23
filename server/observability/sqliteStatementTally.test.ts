import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { watchSlowStatements } from './sqliteSlowStatements';
import { createStatementTally } from './sqliteStatementTally';

const cleanups: Array<() => void> = [];
afterEach(() => cleanups.splice(0).forEach((cleanup) => cleanup()));

function setup() {
  const database = new DatabaseSync(':memory:');
  database.exec('CREATE TABLE notes (id INTEGER PRIMARY KEY, body TEXT)');
  const tally = createStatementTally();
  const stop = watchSlowStatements(() => undefined, 1_000_000, tally);
  cleanups.push(() => {
    stop();
    database.close();
  });
  return { database, tally };
}

describe('createStatementTally (B901: свод запросов, которых не видно по порогу)', () => {
  it('считает вызовы и время по шаблону запроса, без значений параметров', () => {
    const { database, tally } = setup();
    const insert = database.prepare('INSERT INTO notes (body) VALUES (?)');
    insert.run('secret one');
    insert.run('secret two');
    database.prepare("SELECT body FROM notes WHERE body = 'secret one'").all();

    const top = tally.take(10);

    const rows = top.find((entry) => entry.sql === 'INSERT INTO notes (body) VALUES (?)');
    expect(rows).toMatchObject({ calls: 2 });
    expect(rows?.totalMs).toBeGreaterThanOrEqual(0);
    expect(JSON.stringify(top)).not.toContain('secret');
  });

  it('списки параметров разной длины сводит в один шаблон', () => {
    const { database, tally } = setup();
    database.prepare('SELECT id FROM notes WHERE id IN (?, ?)').all(1, 2);
    database.prepare('SELECT id FROM notes WHERE id IN (?, ?, ?, ?)').all(1, 2, 3, 4);

    const top = tally.take(10).filter((entry) => entry.sql.startsWith('SELECT id FROM notes'));

    expect(top).toHaveLength(1);
    expect(top[0]).toMatchObject({ calls: 2, sql: 'SELECT id FROM notes WHERE id IN (?…)' });
  });

  it('сбрасывается после чтения и отдаёт не больше top записей по времени', () => {
    const tally = createStatementTally();
    tally.record('SELECT 1', 5);
    tally.record('SELECT 2', 50);
    tally.record('SELECT 3', 20);

    expect(tally.take(2).map((entry) => entry.sql)).toEqual(['SELECT 2', 'SELECT 3']);
    expect(tally.take(2)).toEqual([]);
  });

  it('держит число шаблонов в пределе: лишние идут в «прочее»', () => {
    const tally = createStatementTally(3);
    for (let n = 0; n < 10; n += 1) tally.record(`SELECT ${n}`, 1);

    const top = tally.take(10);

    expect(top.length).toBeLessThanOrEqual(4);
    expect(top.reduce((sum, entry) => sum + entry.calls, 0)).toBe(10);
  });
});
