import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';

const directories: string[] = [];
afterEach(() => {
  for (const directory of directories.splice(0)) rmSync(directory, { recursive: true, force: true });
});

function seededDatabase(): string {
  const directory = mkdtempSync(join(tmpdir(), 'oq-census-'));
  directories.push(directory);
  const path = join(directory, 'app.db');
  const database = new DatabaseSync(path);
  database.exec(`CREATE TABLE users (id TEXT PRIMARY KEY, email TEXT, role TEXT, is_test INTEGER, candidate_id TEXT);
    CREATE TABLE resume_drafts (candidate_id TEXT PRIMARY KEY, draft_cipher TEXT, evidence_snapshot_cipher TEXT, created_at TEXT, updated_at TEXT);`);
  const insert = database.prepare('INSERT INTO users VALUES (?,?,?,?,?)');
  for (let i = 0; i < 6; i += 1) insert.run(`u${i}`, `person${i}@mail.ru`, 'candidate', 0, `c${i}`);
  insert.run('t1', 'tester@mail.ru', 'candidate', 1, 'ct');
  insert.run('a1', 'admin@mail.ru', 'admin', 0, null);
  insert.run('d1', 'de@web.de', 'candidate', 0, 'cd');
  database.close();
  return path;
}

describe('перепись регионов запускается как на сервере: процесс с флагом, ключ из окружения', () => {
  it('печатает один JSON с числами, группы меньше 5 как «<5», флаг не принимается за путь', () => {
    const path = seededDatabase();
    const output = execFileSync(
      process.execPath,
      ['--import', 'tsx', 'scripts/user-region-census.ts', '--user-region-census'],
      {
        env: {
          ...process.env,
          OPENQAREER_DATABASE_PATH: path,
          OPENQAREER_DATA_ENCRYPTION_KEY: Buffer.alloc(32, 7).toString('base64'),
        },
        encoding: 'utf8',
      },
    );
    const lines = output.trim().split('\n');
    expect(lines).toHaveLength(1);
    expect(JSON.parse(lines[0]!)).toEqual({
      total: 7,
      ru: 7,
      eu: 0,
      contested: 0,
      withAnySignal: 7,
      noSignal: 0,
      withProfileCountry: 0,
      resumeReadErrors: 0,
    });
    expect(output).not.toContain('person0');
  });

  it('без базы завершается ошибкой, а не открывает файл с именем флага', () => {
    expect(() =>
      execFileSync(process.execPath, ['--import', 'tsx', 'scripts/user-region-census.ts', '--user-region-census'], {
        env: { PATH: process.env.PATH ?? '', OPENQAREER_DATA_ENCRYPTION_KEY: Buffer.alloc(32, 7).toString('base64') },
        encoding: 'utf8',
        stdio: 'pipe',
      }),
    ).toThrow();
  });
});
