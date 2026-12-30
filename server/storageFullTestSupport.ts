import { DatabaseSync, StatementSync } from 'node:sqlite';
import { vi } from 'vitest';

/** Прод-подобный отказ: записи падают SQLITE_FULL, а SQLite сам откатывает транзакцию. */
export function fillDisk(failing: RegExp = /[\s\S]/u) {
  const run = StatementSync.prototype.run;
  const writers: DatabaseSync[] = [];
  const exec = DatabaseSync.prototype.exec;
  vi.spyOn(DatabaseSync.prototype, 'exec').mockImplementation(function (this: DatabaseSync, sql) {
    if (sql.startsWith('BEGIN')) writers.push(this);
    return exec.call(this, sql);
  });
  vi.spyOn(StatementSync.prototype, 'run').mockImplementation(function (
    this: StatementSync,
    ...args
  ) {
    if (!failing.test(this.sourceSQL)) return run.apply(this, args);
    const writer = writers.at(-1);
    if (writer?.isTransaction) exec.call(writer, 'ROLLBACK');
    throw Object.assign(new Error('database or disk is full'), {
      code: 'ERR_SQLITE_ERROR',
      errcode: 13,
    });
  });
}
