import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { watchSlowStatements, type SlowStatement } from './sqliteSlowStatements';
import { watchWriteHolds, type WriteHold } from './sqliteWriteHolds';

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
    const long = `AND ${'id > 0 AND '.repeat(40)}1`;

    database
      .prepare(`SELECT json_extract(body, '$.status') FROM notes WHERE body = 'it''s me' ${long}`)
      .all();

    expect(slow[0]?.sql).toContain("json_extract(body, '$.status')");
    expect(slow[0]?.sql).toContain("body = '?'");
    expect(slow[0]?.sql).not.toContain('me');
    expect(slow[0]?.sql.length).toBeLessThanOrEqual(200);
  });

  it('апостроф в комментарии не открывает следующее значение', () => {
    const { database, slow } = setup();

    database
      .prepare("SELECT id FROM notes -- don't\n WHERE body = 'secret' /* it's */ AND id > 0")
      .all();

    expect(slow[0]?.sql).toBe("SELECT id FROM notes WHERE body = '?' AND id > 0");
  });

  it('обёртка не вытесняет вызывающего из кадров удержания записи', () => {
    const holds: WriteHold[] = [];
    cleanups.push(watchWriteHolds((hold) => holds.push(hold), 0));
    const { database } = setup();
    const insert = database.prepare('INSERT INTO notes (body) VALUES (?)');
    const innerCommit = () => {
      database.exec('BEGIN IMMEDIATE');
      insert.run('a');
      database.exec('COMMIT');
    };
    const middleCaller = () => innerCommit();
    function outerCaller(): void {
      middleCaller();
    }

    outerCaller();

    const frames = holds.at(-1)?.frames.join('\n');
    expect(frames).toContain('middleCaller');
    expect(frames).toContain('outerCaller');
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
