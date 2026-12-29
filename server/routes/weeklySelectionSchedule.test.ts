import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { SqliteUserDirectory } from '../auth/userDirectory';
import { candidateFlagsFor } from '../candidate/hhRaiseQueue';
import type { MatchedVacancyItem } from '../vacancies/multiSourceVacancyEngine';
import { flaggedCandidates, freshForSelection } from './weeklySelectionSchedule';

describe('B649: недельная подборка соблюдает флаг кабинета', () => {
  it('кандидата без флага не берёт', async () => {
    const database = new DatabaseSync(':memory:');
    database.exec(
      `CREATE TABLE users (id TEXT, username TEXT, role TEXT, candidate_id TEXT);
       INSERT INTO users VALUES ('1', 'alice', 'candidate', 'a'), ('2', 'bob', 'candidate', 'b');`,
    );
    const lookup = await candidateFlagsFor(
      new SqliteUserDirectory(database),
      { cabinetB640Usernames: ['alice'] },
      ['a', 'b', 'gone'],
    );
    expect(flaggedCandidates(['a', 'b', 'gone'], lookup)).toEqual(['a']);
    database.close();
  });

  it('сбой чтения пользователей — ошибка прохода, а не пустой набор', async () => {
    const database = new DatabaseSync(':memory:');
    await expect(
      candidateFlagsFor(new SqliteUserDirectory(database), { cabinetB640Usernames: ['alice'] }, [
        'a',
      ]),
    ).rejects.toThrow();
    database.close();
  });
});

it('B996: карточка, заведённая из-за закрытия другой, в недельное письмо не попадает', () => {
  const item = (id: string, firstObservedAt: string) =>
    ({
      cluster: { id, firstObservedAt },
      explanation: { roleMatch: 'target' },
    }) as MatchedVacancyItem;
  const matched = [
    item('moved', '2026-12-26T00:00:00.000Z'),
    item('fresh', '2026-12-26T00:00:00.000Z'),
    item('old', '2026-11-01T00:00:00.000Z'),
  ];
  const engine = { movedCards: () => new Set(['moved']) };
  expect(freshForSelection(engine, matched, new Date('2026-12-20T00:00:00.000Z'))).toEqual([
    'fresh',
  ]);
});
