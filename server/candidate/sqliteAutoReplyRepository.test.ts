import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { SqliteAutoReplyRepository } from './sqliteAutoReplyRepository';

const plan = (askedAt: string, answer: string) => ({
  askedAt,
  seenUntil: askedAt,
  text: answer,
  answers: [{ question: 'Вопрос?', answer }],
});

describe('B947: пределы ответов по поручению в одном чате', () => {
  const database = new DatabaseSync(':memory:');
  const repository = new SqliteAutoReplyRepository(database, Buffer.alloc(32, 1));
  database.exec('PRAGMA foreign_keys = OFF');
  const allowed = (answer: string, now = new Date()) =>
    repository.withinLimits('c', 'a', plan('x', answer).answers, 3, now);

  it('не больше трёх за сутки и не тот же ответ дважды', () => {
    repository.add('c', 'a', 'r1', plan('1', 'C1'));
    expect(allowed('C1')).toBe(false);
    expect(allowed('9 лет')).toBe(true);
    repository.add('c', 'a', 'r2', plan('2', '9 лет'));
    repository.add('c', 'a', 'r3', plan('3', 'ada@example.test'));
    expect(allowed('Да')).toBe(false);
    expect(allowed('Да', new Date(Date.now() + 25 * 60 * 60 * 1000))).toBe(true);
  });
});
