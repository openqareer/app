import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it, vi } from 'vitest';
import { createPassCursor } from './passCursor';

interface State {
  cursor: string;
}

const isState = (value: unknown): value is State =>
  typeof value === 'object' && value !== null && typeof (value as State).cursor === 'string';

function open(database: DatabaseSync, version = '1', onReset = vi.fn()) {
  return createPassCursor<State>(database, { name: 'walk', version, accepts: isState, onReset });
}

describe('курсор обхода в базе (B761)', () => {
  it('переживает перезапуск процесса', () => {
    const database = new DatabaseSync(':memory:');
    expect(open(database).load()).toBeUndefined();
    open(database).save({ cursor: 'b' });
    open(database).save({ cursor: 'c' });
    expect(open(database).load()).toEqual({ cursor: 'c' });
  });

  it('при смене версии правил начинает круг заново и пишет в журнал', () => {
    const database = new DatabaseSync(':memory:');
    open(database).save({ cursor: 'b' });
    const onReset = vi.fn();
    expect(open(database, '2', onReset).load()).toBeUndefined();
    expect(onReset).toHaveBeenCalledExactlyOnceWith({ name: 'walk', reason: 'version' });
  });

  it.each(['{oops', '{"cursor":7}', 'null'])('битое значение %s — с нуля, с записью', (value) => {
    const database = new DatabaseSync(':memory:');
    open(database).save({ cursor: 'b' });
    database.prepare('UPDATE maintenance_cursors SET value = ?').run(value);
    const onReset = vi.fn();
    expect(open(database, '1', onReset).load()).toBeUndefined();
    expect(onReset).toHaveBeenCalledExactlyOnceWith({ name: 'walk', reason: 'broken' });
  });
});
