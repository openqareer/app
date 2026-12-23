import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { CANDIDATE_AUTOMATION_SCHEDULE_SCHEMA } from '../candidate/sqliteCandidateAutomationScheduleRepository';
import { PLATFORM_CHECK_WITH_SITE, widenCheck } from './widenCheck';

const { from: FROM, to: TO } = PLATFORM_CHECK_WITH_SITE;
const CHANGE = { table: 'candidate_auto_apply_journal', from: FROM, to: TO };

const insert = (database: DatabaseSync, id: string, platform: string) =>
  database
    .prepare(
      `INSERT INTO candidate_auto_apply_journal
        (id, candidate_id, event_key, queue_item_id, platform, result, attempted, local_date, company_cipher, occurred_at)
       VALUES (?, 'c-1', ?, 'q-1', ?, 'delivered', 1, '2026-12-22', 'x', '2026-12-22T10:00:00.000Z')`,
    )
    .run(id, id, platform);

function oldDatabase(): DatabaseSync {
  const database = new DatabaseSync(':memory:');
  database.exec('PRAGMA foreign_keys = ON; CREATE TABLE candidates (id TEXT PRIMARY KEY) STRICT;');
  database.exec("INSERT INTO candidates VALUES ('c-1')");
  database.exec(CANDIDATE_AUTOMATION_SCHEDULE_SCHEMA.replaceAll(TO, FROM));
  // Чужой триггер называет таблицу, как в боевой базе.
  database.exec(`CREATE TRIGGER candidate_gone AFTER DELETE ON candidates
    BEGIN DELETE FROM candidate_auto_apply_journal WHERE candidate_id = OLD.id; END`);
  insert(database, 'j-1', 'hh');
  return database;
}

describe('B922: расширение CHECK у готовой таблицы', () => {
  it('строки, индекс, триггеры и внешний ключ остаются, новое значение проходит', () => {
    const database = oldDatabase();
    expect(() => insert(database, 'j-2', 'site')).toThrow(/CHECK/u);
    expect(widenCheck(database, CHANGE)).toBe(true);
    insert(database, 'j-2', 'site');
    expect(database.prepare('SELECT id, platform FROM candidate_auto_apply_journal ORDER BY id').all()).toEqual([
      { id: 'j-1', platform: 'hh' },
      { id: 'j-2', platform: 'site' },
    ]);
    expect(() => insert(database, 'j-3', 'other')).toThrow(/CHECK/u);
    expect(() => database.exec("DELETE FROM candidate_auto_apply_journal WHERE id = 'j-1'")).toThrow(/immutable/u);
    expect(() => database.exec("UPDATE candidate_auto_apply_journal SET platform = 'hh'")).toThrow(/immutable/u);
    const names = database.prepare("SELECT name FROM sqlite_master WHERE tbl_name = ?").all(CHANGE.table).map((row) => row.name);
    expect(names).toContain('candidate_auto_apply_journal_recent');
    database.exec("DELETE FROM candidates WHERE id = 'c-1'");
    expect(database.prepare('SELECT COUNT(*) AS n FROM candidate_auto_apply_journal').get()).toEqual({ n: 0 });
  });

  it('старая строка без кандидата переезжает, внешний ключ после сборки снова проверяется', () => {
    const database = oldDatabase();
    database.exec("PRAGMA foreign_keys = OFF; DROP TRIGGER candidate_gone; DELETE FROM candidates; PRAGMA foreign_keys = ON");
    expect(widenCheck(database, CHANGE)).toBe(true);
    expect(database.prepare('SELECT COUNT(*) AS n FROM candidate_auto_apply_journal').get()).toEqual({ n: 1 });
    expect(() => insert(database, 'j-2', 'site')).toThrow(/FOREIGN KEY/u);
  });

  it('повтор ничего не делает, сбой посреди сборки оставляет прежнюю таблицу', () => {
    const database = oldDatabase();
    database.exec('CREATE TABLE candidate_auto_apply_journal_kept (id TEXT)');
    expect(() => widenCheck(database, CHANGE)).toThrow();
    expect(database.prepare('SELECT COUNT(*) AS n FROM candidate_auto_apply_journal').get()).toEqual({ n: 1 });
    database.exec('DROP TABLE candidate_auto_apply_journal_kept');
    expect(widenCheck(database, CHANGE)).toBe(true);
    expect(widenCheck(database, CHANGE)).toBe(false);
  });
});
