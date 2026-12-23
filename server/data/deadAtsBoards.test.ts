import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import {
  COMPANY_DIRECTORY_MIGRATION,
  COMPANY_DIRECTORY_TABLE,
} from './companyDirectorySchema';
import { DEAD_ATS_BOARD_GUARD_SQL, hasActiveDeadAtsBoards } from './deadAtsBoards';

function directory(): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  db.exec(COMPANY_DIRECTORY_MIGRATION);
  return db;
}

function add(db: DatabaseSync, key: string, provider: string, slug: string, status: string): void {
  db.prepare(
    `INSERT INTO ${COMPANY_DIRECTORY_TABLE} (company_key, company_name, source_type, ats_provider, ats_slug, status, created_at, updated_at)
     VALUES (?, ?, 'ats_direct', ?, ?, ?, 'x', 'x')`,
  ).run(key, key, provider, slug, status);
}

describe('hasActiveDeadAtsBoards (B901: проверка на старте не сканирует 1,2 млн строк)', () => {
  it('ищет по индексу доски, а не по статусу всей таблицы', () => {
    const db = directory();
    const plan = db
      .prepare(`EXPLAIN QUERY PLAN ${DEAD_ATS_BOARD_GUARD_SQL}`)
      .all()
      .map((row) => String((row as { detail: string }).detail));
    expect(plan.join('\n')).toContain('idx_company_directory_board');
    expect(plan.join('\n')).not.toContain('idx_company_directory_status');
  });

  it('находит действующую мёртвую доску и не трогает остальные', () => {
    const db = directory();
    add(db, 'a', 'greenhouse', 'other', 'active');
    add(db, 'b', 'greenhouse', 'amplitude', 'dormant');
    add(db, 'c', 'greenhouse', 'Amplitude', 'active');
    expect(hasActiveDeadAtsBoards(db)).toBe(false);
    add(db, 'd', 'recruitee', 'olx', 'active');
    expect(hasActiveDeadAtsBoards(db)).toBe(true);
  });
});
