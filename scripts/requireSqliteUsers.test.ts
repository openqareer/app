import { describe, expect, it } from 'vitest';
import { requireSqliteUsers } from './requireSqliteUsers.mjs';

describe('B859: отчёты по SQLite при пользователях на PostgreSQL', () => {
  it('отказывают явно, а не показывают пустые числа', () => {
    expect(() => requireSqliteUsers({ OPENQAREER_USERS_DB: 'postgres' })).toThrow('только SQLite');
    expect(() => requireSqliteUsers({})).not.toThrow();
  });
});
