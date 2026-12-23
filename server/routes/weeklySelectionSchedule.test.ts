import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { SqliteUserDirectory } from '../auth/userDirectory';
import { candidateFlagsFor } from '../candidate/hhRaiseQueue';
import { flaggedCandidates } from './weeklySelectionSchedule';

describe('B649: недельная подборка соблюдает флаг кабинета', () => {
  it('кандидата без флага не берёт', async () => {
    const database = new DatabaseSync(':memory:');
    database.exec(
      `CREATE TABLE users (id TEXT, username TEXT, role TEXT, candidate_id TEXT);
       INSERT INTO users VALUES ('1', 'alice', 'candidate', 'a'), ('2', 'bob', 'candidate', 'b');`,
    );
    const lookup = await candidateFlagsFor(new SqliteUserDirectory(database), { cabinetB640Usernames: ['alice'] }, ['a', 'b', 'gone']);
    expect(flaggedCandidates(['a', 'b', 'gone'], lookup)).toEqual(['a']);
    database.close();
  });

  it('сбой чтения пользователей — ошибка прохода, а не пустой набор', async () => {
    const database = new DatabaseSync(':memory:');
    await expect(
      candidateFlagsFor(new SqliteUserDirectory(database), { cabinetB640Usernames: ['alice'] }, ['a']),
    ).rejects.toThrow();
    database.close();
  });
});
