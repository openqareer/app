import type { DatabaseSync } from 'node:sqlite';

/**
 * B901 (прод 21.12, 09:30 CET): новый веб-слот упал на старте с `database is locked`: `CREATE ... IF NOT
 * EXISTS` берёт замок записи даже тогда, когда всё уже на месте, а обслуживание держало его 14,8 с при
 * ожидании в 5 с. Скрипт идёт в базу, только если в `sqlite_master` нет хотя бы одного его объекта;
 * тогда ждём замок дольше, в пределах срока проверки выкатки (180 с).
 */
export const SCHEMA_BUSY_TIMEOUT_MS = 90_000;

const CREATED_OBJECT =
  /CREATE\s+(?:UNIQUE\s+)?(?:TABLE|INDEX|TRIGGER|VIEW)\s+IF\s+NOT\s+EXISTS\s+([A-Za-z0-9_]+)/giu;

export function missingSchemaObjects(db: DatabaseSync, script: string): string[] {
  const names = [...script.matchAll(CREATED_OBJECT)].map((match) => match[1] as string);
  if (names.length === 0) return [];
  const present = new Set(
    (db.prepare('SELECT name FROM sqlite_master').all() as unknown as { name: string }[]).map(
      (row) => row.name.toLowerCase(),
    ),
  );
  return names.filter((name) => !present.has(name.toLowerCase()));
}

/** Выполняет скрипт, только если чего-то нет. Возвращает, писал ли он. */
export function execSchemaIfMissing(db: DatabaseSync, script: string): boolean {
  if (missingSchemaObjects(db, script).length === 0) return false;
  const before = (db.prepare('PRAGMA busy_timeout').get() as { timeout: number }).timeout;
  db.exec(`PRAGMA busy_timeout = ${SCHEMA_BUSY_TIMEOUT_MS}`);
  try {
    db.exec(script);
  } finally {
    db.exec(`PRAGMA busy_timeout = ${before}`);
  }
  return true;
}
