import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import type { VacancyCluster } from '../domain/unifiedVacancy';
import { closeConfirmedOpenReaders, readConfirmedOpenMs } from './confirmedOpenReader';

const dirs: string[] = [];

afterEach(() => {
  closeConfirmedOpenReaders();
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function databaseWith(rows: ReadonlyArray<[string, number, number]>): string {
  const dir = mkdtempSync(join(tmpdir(), 'oq-confirmed-'));
  dirs.push(dir);
  const path = join(dir, 'db.sqlite');
  const db = new DatabaseSync(path);
  db.exec(
    'CREATE TABLE vacancy_pool_index (id TEXT PRIMARY KEY, expired INTEGER NOT NULL, observed_ms INTEGER)',
  );
  const insert = db.prepare('INSERT INTO vacancy_pool_index VALUES (?, ?, ?)');
  for (const row of rows) insert.run(...row);
  db.close();
  return path;
}

const cluster = (ids: readonly string[]) =>
  ({
    id: `cluster-${ids[0]}`,
    sources: ids.map((id) => {
      const [sourceId, externalId] = id.split(':');
      return { sourceId, externalId };
    }),
  }) as unknown as VacancyCluster;

describe('чтение подтверждения открытой вакансии (B962)', () => {
  it('берёт самую позднюю отметку среди всех участников склейки', () => {
    const path = databaseWith([
      ['a:1', 0, 100],
      ['b:2', 0, 300],
      ['c:3', 0, 200],
    ]);
    expect(readConfirmedOpenMs(path, cluster(['a:1', 'b:2', 'c:3']))).toBe(300);
  });

  it('подтверждённую закрытой запись не считает', () => {
    const path = databaseWith([
      ['a:1', 0, 100],
      ['b:2', 1, 300],
    ]);
    expect(readConfirmedOpenMs(path, cluster(['a:1', 'b:2']))).toBe(100);
    expect(readConfirmedOpenMs(path, cluster(['b:2']))).toBeUndefined();
  });

  it('без записи, без таблицы и без файла ответа нет', () => {
    expect(readConfirmedOpenMs(databaseWith([]), cluster(['a:1']))).toBeUndefined();
    const dir = mkdtempSync(join(tmpdir(), 'oq-confirmed-'));
    dirs.push(dir);
    const empty = join(dir, 'empty.sqlite');
    new DatabaseSync(empty).close();
    expect(readConfirmedOpenMs(empty, cluster(['a:1']))).toBeUndefined();
    expect(readConfirmedOpenMs(':memory:', cluster(['a:1']))).toBeUndefined();
  });
});
