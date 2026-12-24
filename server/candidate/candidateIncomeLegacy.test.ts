import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { SealedText } from '../data/sealedText';
import {
  CANDIDATE_INCOME_SCHEMA,
  SqliteCandidateIncomeRepository,
} from './sqliteCandidateIncomeRepository';

const key = Buffer.alloc(32, 7);

describe('B935: прежняя запись дохода без валюты', () => {
  it('читается как есть (рубли) и не переписывается', () => {
    const database = new DatabaseSync(':memory:');
    database.exec('CREATE TABLE candidates (id TEXT PRIMARY KEY)');
    database.exec(CANDIDATE_INCOME_SCHEMA);
    database.exec("INSERT INTO candidates VALUES ('c1')");
    const cipher = new SealedText(key).seal(
      JSON.stringify({ current: 440_000, expected: null }),
      'candidate:c1:income',
    );
    database
      .prepare('INSERT INTO candidate_income VALUES (?, ?, ?)')
      .run('c1', cipher, '2026-01-01T00:00:00Z');
    const repository = new SqliteCandidateIncomeRepository(database, key);

    expect(repository.get('c1')).toEqual({
      current: 440_000,
      expected: null,
      currentCurrency: 'RUB',
    });
  });
});
