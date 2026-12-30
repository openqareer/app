import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it, vi } from 'vitest';
import { timeReads } from './timedReads';

describe('самое долгое чтение шага (B1000)', () => {
  it('ответы те же, назван самый долгий оператор', () => {
    const database = new DatabaseSync(':memory:');
    database.exec('CREATE TABLE t (id INTEGER); INSERT INTO t VALUES (1), (2)');
    const clock = vi.spyOn(performance, 'now');
    [0, 5, 10, 90, 100, 101].forEach((ms) => clock.mockReturnValueOnce(ms));
    const reads = timeReads(database);
    expect(reads.longest()).toBeUndefined();
    expect(reads.database.prepare('SELECT id FROM t WHERE id = ?').get(1)).toEqual({ id: 1 });
    expect(reads.database.prepare('SELECT id\n    FROM t').all()).toHaveLength(2);
    expect(reads.database.prepare('SELECT 3 AS n').get()).toEqual({ n: 3 });
    clock.mockRestore();
    expect(reads.longest()).toMatchObject({ ms: 80, sql: 'SELECT id FROM t' });
    expect([...reads.database.prepare('SELECT id FROM t').iterate()]).toHaveLength(2);
    expect(reads.database.location()).toBe(database.location());
  });

  it('упавшее чтение тоже посчитано, ошибка не спрятана', () => {
    const reads = timeReads(new DatabaseSync(':memory:'));
    const statement = reads.database.prepare("SELECT json('{') AS broken");
    expect(() => statement.get()).toThrow(/malformed JSON/u);
    expect(reads.longest()?.sql).toContain('broken');
  });
});
