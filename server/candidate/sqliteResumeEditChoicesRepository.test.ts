import { DatabaseSync } from 'node:sqlite';
import { expect, it } from 'vitest';
import { NO_EDIT_CHOICES } from '../../shared/resumeVacancyEdits';
import { SqliteResumeEditChoicesRepository } from './sqliteResumeEditChoicesRepository';

const NOW = '2026-12-30T10:00:00.000Z';

it('B989: отметка решений меняется с любым сохранением, даже в ту же минуту, и только у своего кандидата', () => {
  const database = new DatabaseSync(':memory:');
  database.exec("CREATE TABLE candidates (id TEXT PRIMARY KEY) STRICT; INSERT INTO candidates VALUES ('a'), ('b')");
  const choices = new SqliteResumeEditChoicesRepository(database, Buffer.alloc(32, 1));
  expect(choices.mark('a')).toBe('');
  choices.save('a', 'v-1', NO_EDIT_CHOICES, NOW);
  const saved = choices.mark('a');
  expect(choices.mark('a')).toBe(saved);
  choices.save('a', 'v-1', NO_EDIT_CHOICES, NOW);
  expect(choices.mark('a')).not.toBe(saved);
  expect(choices.mark('b')).toBe('');
  database.close();
});
