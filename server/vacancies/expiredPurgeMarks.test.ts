import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { dropTextCheckMarks, ensureTextCheckMarks, prepareMarkWriter } from './textCheckMarks';

describe('B901: отметки удалённой вакансии уходят вместе с ней', () => {
  it('убирает отметку hh по id и отметку адреса по cluster-id, чужие не трогает', () => {
    const database = new DatabaseSync(':memory:');
    ensureTextCheckMarks(database);
    const hh = prepareMarkWriter(database, 'hh');
    const address = prepareMarkWriter(database, 'address');
    for (const id of ['hh:1', 'hh:2']) {
      hh(id, 's');
      address(`cluster-${id}`, 's');
    }
    for (const drop of dropTextCheckMarks(database)) drop.run('hh:1');
    expect(database.prepare('SELECT scope, id FROM vacancy_text_check_mark').all()).toEqual([
      { scope: 'address', id: 'cluster-hh:2' },
      { scope: 'hh', id: 'hh:2' },
    ]);
  });

  it('таблицы ещё нет — создаёт и не падает', () => {
    const database = new DatabaseSync(':memory:');
    expect(() => dropTextCheckMarks(database).forEach((drop) => drop.run('hh:1'))).not.toThrow();
  });
});
