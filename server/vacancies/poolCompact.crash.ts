/** Дочерний процесс `poolCompact.test.ts`: гибнет посреди порции, когда половина строк возвращена. */
import { statSync, writeSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createPoolCompact } from './poolCompact';

const path = process.argv[2]!;
const db = new DatabaseSync(path);
// Малый кеш: незаконченная порция успевает лечь в WAL, как при нехватке памяти.
db.exec('PRAGMA cache_size = 10; PRAGMA cache_spill = 1; PRAGMA wal_autocheckpoint = 0');
const compact = createPoolCompact(db, 'on');
compact.step(100);
const { after } = compact.step(100).state;
const walSize = () => statSync(`${path}-wal`).size;
const committed = walSize();
db.function('die', () => {
  writeSync(1, walSize() > committed ? 'spilled' : 'clean');
  process.kill(process.pid, 'SIGKILL');
  return 0;
});
db.exec(`CREATE TEMP TRIGGER crash AFTER UPDATE ON main.vacancy_pool
  WHEN new.rowid > ${after + 60} BEGIN SELECT die(); END`);
compact.step(100);
