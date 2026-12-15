import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { MAX_READ_WORKERS, readInWorker, readWorkerStats } from './readInWorker';

/** B761: потоков чтения не больше двух одновременно, остальные ждут и получают ответ. */
const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('readInWorker: предел одновременных потоков', () => {
  it('шесть чтений разом идут не более чем в двух потоках и все завершаются', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'read-limit-'));
    dirs.push(dir);
    const database = new DatabaseSync(join(dir, 'db.sqlite'));
    database.exec('CREATE TABLE t (id INTEGER)');
    const before = readWorkerStats();
    // Достаточно тяжёлый запрос, чтобы чтения перекрывались.
    const heavy =
      'WITH RECURSIVE c(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM c WHERE x < 400000) SELECT count(*) AS n FROM c';
    const answers = await Promise.all(
      Array.from({ length: 6 }, () => readInWorker<{ n: number }>(database, heavy)),
    );
    const after = readWorkerStats();
    expect(answers.every((rows) => rows[0]?.n === 400_000)).toBe(true);
    expect(after.started - before.started).toBe(6);
    expect(after.peak).toBeLessThanOrEqual(MAX_READ_WORKERS);
    expect(after.peak).toBe(MAX_READ_WORKERS);
    expect(after.active).toBe(0);
    database.close();
  });

  it('ошибка запроса освобождает слот', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'read-limit-'));
    dirs.push(dir);
    const database = new DatabaseSync(join(dir, 'db.sqlite'));
    database.exec('CREATE TABLE t (id INTEGER)');
    await Promise.all(
      Array.from({ length: 4 }, () =>
        readInWorker(database, 'SELECT nope FROM t').catch(() => undefined),
      ),
    );
    expect(readWorkerStats().active).toBe(0);
    await expect(readInWorker(database, 'SELECT 1 AS one')).resolves.toEqual([{ one: 1 }]);
    database.close();
  });
});
