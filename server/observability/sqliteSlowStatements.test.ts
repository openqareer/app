import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { watchSlowStatements, type SlowStatement } from './sqliteSlowStatements';

const cleanups: Array<() => void> = [];

afterEach(() => {
  cleanups.splice(0).forEach((cleanup) => cleanup());
});

function setup(thresholdMs = 0) {
  const database = new DatabaseSync(':memory:');
  database.exec('CREATE TABLE notes (id INTEGER PRIMARY KEY, body TEXT)');
  const slow: SlowStatement[] = [];
  const stop = watchSlowStatements((statement) => slow.push(statement), thresholdMs);
  cleanups.push(() => {
    stop();
    database.close();
  });
  return { database, slow, stop };
}

describe('watchSlowStatements (B761: стоянки по 13–15 минут без имени)', () => {
  it('называет запрос и способ вызова для run, get, all и exec', () => {
    const { database, slow } = setup();

    database.prepare('INSERT INTO notes (body)\n   VALUES (?)').run('private text');
    database.prepare('SELECT body FROM notes WHERE id = ?').get(1);
    database.prepare('SELECT id FROM notes').all();
    database.exec('PRAGMA optimize');

    expect(slow.map((entry) => [entry.method, entry.sql])).toEqual([
      ['run', 'INSERT INTO notes (body) VALUES (?)'],
      ['get', 'SELECT body FROM notes WHERE id = ?'],
      ['all', 'SELECT id FROM notes'],
      ['exec', 'PRAGMA optimize'],
    ]);
    expect(slow[0]?.frames.length).toBeGreaterThan(0);
    expect(JSON.stringify(slow)).not.toContain('private text');
  });

  it('называет шаг обхода курсором, а строки отдаёт без изменений', () => {
    const { database, slow } = setup();
    database.prepare('INSERT INTO notes (body) VALUES (?), (?)').run('a', 'b');
    slow.length = 0;

    const bodies = [...database.prepare('SELECT body FROM notes ORDER BY id').iterate()].map(
      (row) => (row as { body: string }).body,
    );

    expect(bodies).toEqual(['a', 'b']);
    expect(slow[0]).toMatchObject({ method: 'iterate', sql: 'SELECT body FROM notes ORDER BY id' });
  });

  it('значения из текста запроса не пишет, пути JSON оставляет, длинный текст обрезает', () => {
    const { database, slow } = setup();
    const long = `-- ${'x'.repeat(400)}`;

    database
      .prepare(`SELECT json_extract(body, '$.status') FROM notes WHERE body = 'it''s me' ${long}`)
      .all();

    expect(slow[0]?.sql).toContain("json_extract(body, '$.status')");
    expect(slow[0]?.sql).toContain("body = '?'");
    expect(slow[0]?.sql).not.toContain('me');
    expect(slow[0]?.sql.length).toBeLessThanOrEqual(200);
  });

  it('быстрые запросы не пишет, после остановки молчит', () => {
    const quiet = setup(60_000);
    quiet.database.prepare('SELECT 1').get();
    expect(quiet.slow).toEqual([]);

    quiet.stop();
    const stopped = setup();
    stopped.stop();
    stopped.database.prepare('SELECT 1').get();
    expect(stopped.slow).toEqual([]);
  });
});
