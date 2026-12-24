import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { deleteApplicationRows } from './applicationDeletion';

/** B943: строки без внешнего ключа на отклик удаляются вместе с ним. */
describe('deleteApplicationRows', () => {
  function database() {
    const db = new DatabaseSync(':memory:');
    db.exec(`
      CREATE TABLE applications (id TEXT PRIMARY KEY, candidate_id TEXT);
      CREATE TABLE application_interviews (id TEXT, application_id TEXT);
      CREATE TABLE interview_employer_feedback (interview_id TEXT);
      CREATE TABLE candidate_interview_design_tasks (application_id TEXT);
      CREATE TABLE apply_consent_journal (application_id TEXT);
      INSERT INTO applications VALUES ('a1', 'c1'), ('a2', 'c1');
      INSERT INTO application_interviews VALUES ('i1', 'a1'), ('i2', 'a2');
      INSERT INTO interview_employer_feedback VALUES ('i1'), ('i2');
      INSERT INTO candidate_interview_design_tasks VALUES ('a1'), ('a2');
      INSERT INTO apply_consent_journal VALUES ('a1');
    `);
    return db;
  }
  const count = (db: DatabaseSync, table: string) =>
    (db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;

  it('убирает строки своего отклика и не трогает чужие и журнал согласий', () => {
    const db = database();
    deleteApplicationRows(db, 'c1', 'a1');
    expect(count(db, 'applications')).toBe(1);
    expect(count(db, 'interview_employer_feedback')).toBe(1);
    expect(count(db, 'candidate_interview_design_tasks')).toBe(1);
    expect(count(db, 'apply_consent_journal')).toBe(1);
  });

  it('по чужому кандидату ничего не удаляет', () => {
    const db = database();
    deleteApplicationRows(db, 'other', 'a1');
    expect(count(db, 'applications')).toBe(2);
    expect(count(db, 'candidate_interview_design_tasks')).toBe(2);
  });
});
