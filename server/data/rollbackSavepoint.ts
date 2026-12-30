import type { DatabaseSync } from 'node:sqlite';

/** B972: после `SQLITE_FULL` транзакция может быть уже откачена, и точки сохранения в ней нет. */
export function rollbackSavepoint(database: DatabaseSync, name: string): void {
  if (!database.isTransaction) return;
  database.exec(`ROLLBACK TO SAVEPOINT ${name}; RELEASE SAVEPOINT ${name}`);
}
