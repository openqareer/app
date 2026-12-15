import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { findBoundaryCrossings } from './databaseBoundaryScan';
import { tableOwner, usersDatabasePathOf, poolDatabasePathOf } from './databaseOwners';
import { existsSync } from 'node:fs';
import { KNOWN_BOUNDARY_CROSSINGS, KNOWN_RUNTIME_COUPLINGS } from './databaseBoundaryKnown';

describe('tableOwner', () => {
  it('отдаёт пользователей, пул и таблицы региона', () => {
    expect(tableOwner('users')).toBe('users');
    expect(tableOwner('sessions')).toBe('users');
    expect(tableOwner('vacancy_pool')).toBe('pool');
    expect(tableOwner('company_directory')).toBe('pool');
    expect(tableOwner('schema_migrations')).toBe('region');
    expect(tableOwner('vacancy_subscription_items_v14')).toBe('users');
    expect(tableOwner('Users')).toBe('users');
  });

  it('по умолчанию оба подключения смотрят в один файл', () => {
    const config = { databasePath: '/data/app.sqlite' };
    expect(usersDatabasePathOf(config)).toBe('/data/app.sqlite');
    expect(poolDatabasePathOf(config)).toBe('/data/app.sqlite');
    expect(usersDatabasePathOf({ ...config, usersDatabasePath: '/u.sqlite' })).toBe('/u.sqlite');
  });
});

describe('findBoundaryCrossings', () => {
  it('находит JOIN пользователей с пулом', () => {
    const source = 'const q = `SELECT * FROM users JOIN vacancy_pool ON vacancy_pool.id = users.id`;';
    expect(findBoundaryCrossings(source)).toHaveLength(1);
  });

  it('не трогает запросы одной базы и таблицы региона', () => {
    const source = [
      'const a = `SELECT * FROM users JOIN sessions ON sessions.user_id = users.id`;',
      'const b = `SELECT * FROM vacancy_pool JOIN company_directory ON 1 = 1`;',
      'const c = `INSERT INTO admin_audit (id) VALUES (?)`;',
    ].join('\n');
    expect(findBoundaryCrossings(source)).toEqual([]);
  });

  it('разбирает несколько операторов в одной строке по отдельности', () => {
    const source = 'const m = `CREATE TABLE a_x (id TEXT); CREATE TABLE sessions (id TEXT); SELECT 1 FROM vacancy_pool;`;';
    expect(findBoundaryCrossings(source)).toEqual([]);
  });

  it('видит внешний ключ из таблицы пользователей на таблицу пула', () => {
    const source = 'const m = `CREATE TABLE sessions (id TEXT REFERENCES vacancy_pool(id))`;';
    expect(findBoundaryCrossings(source)).toHaveLength(1);
  });
});

function sourceFiles(): string[] {
  return execFileSync('git', ['ls-files', 'server/*.ts'], { encoding: 'utf8' })
    .split('\n')
    .filter((file) => file !== '' && !/\.test\.ts$/u.test(file) && !/\/testHelpers\//u.test(file));
}

describe('граница баз пользователей и пула (B859)', () => {
  it('новый SQL не соединяет таблицы пользователей и пула; старые места названы списком', () => {
    const found: Record<string, number> = {};
    for (const file of sourceFiles()) {
      const count = findBoundaryCrossings(readFileSync(file, 'utf8')).length;
      if (count > 0) found[file] = count;
    }
    expect(found).toEqual(KNOWN_BOUNDARY_CROSSINGS);
  });

  it('связи вне SQL названы и указывают на существующие файлы', () => {
    for (const file of Object.keys(KNOWN_RUNTIME_COUPLINGS)) expect(existsSync(file), file).toBe(true);
  });
});
