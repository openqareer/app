import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { dropScratch, openScratch, type ScratchPlan } from './scratchDb';

// B916: черновик долгого расчёта переживает перезапуск процесса.
const HOUR = 60 * 60_000;
const PLAN: ScratchPlan = {
  name: 'draft',
  shape: 'CREATE TABLE done (n INTEGER NOT NULL)',
  nowMs: 1_000 * HOUR,
  maxAgeMs: 48 * HOUR,
};
const dirs: string[] = [];

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function mainDb(): { database: DatabaseSync; file: string } {
  const dir = mkdtempSync(join(tmpdir(), 'oq-scratch-'));
  dirs.push(dir);
  const path = join(dir, 'db.sqlite');
  return { database: new DatabaseSync(path), file: `${path}.draft` };
}

function write(database: DatabaseSync, plan: ScratchPlan = PLAN): void {
  const scratch = openScratch(database, plan);
  scratch.db.exec('INSERT INTO done VALUES (1)');
  scratch.db.close();
}

function rows(database: DatabaseSync, plan: ScratchPlan = PLAN): [number, number] {
  const scratch = openScratch(database, plan);
  const { n } = scratch.db.prepare('SELECT count(*) AS n FROM done').get() as { n: number };
  scratch.db.close();
  return [n, scratch.startedMs];
}

describe('черновик долгого расчёта', () => {
  it('после переоткрытия строки и время начала на месте', () => {
    const { database } = mainDb();
    write(database);

    expect(rows(database, { ...PLAN, nowMs: PLAN.nowMs + 40 * HOUR })).toEqual([1, PLAN.nowMs]);
  });

  it('старше срока начинается заново', () => {
    const { database } = mainDb();
    write(database);

    const later = PLAN.nowMs + 48 * HOUR;

    expect(rows(database, { ...PLAN, nowMs: later })).toEqual([0, later]);
  });

  it('с другой схемой начинается заново', () => {
    const { database } = mainDb();
    write(database);

    const shape = 'CREATE TABLE done (n INTEGER NOT NULL, extra TEXT)';

    expect(rows(database, { ...PLAN, shape })[0]).toBe(0);
  });

  it('испорченный файл начинается заново', () => {
    const { database, file } = mainDb();
    writeFileSync(file, 'это не база данных'.repeat(100));

    expect(rows(database)[0]).toBe(0);
  });

  it('удаляется вместе с файлом', () => {
    const { database, file } = mainDb();
    write(database);

    dropScratch(database, PLAN.name);

    expect(existsSync(file)).toBe(false);
  });

  it('у базы в памяти файла нет', () => {
    const database = new DatabaseSync(':memory:');
    write(database);

    expect(rows(database)[0]).toBe(0);
    expect(() => dropScratch(database, PLAN.name)).not.toThrow();
  });
});
