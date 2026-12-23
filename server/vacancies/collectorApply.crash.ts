/**
 * Только для теста `collectorApply`: настоящий обрыв процесса после замены среза
 * и до транзакции с номером `applied`.
 */
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { applyNext } from './collectorApply';
import { openCollectorBuffer } from './collectorBuffer';
import { collectorLedger } from './collectorLedger';

const dir = process.argv[2]!;
const database = new DatabaseSync(join(dir, 'main.db'));
const buffer = openCollectorBuffer(join(dir, 'collector.db'), {
  log: { warn: () => undefined, info: () => undefined },
})!;

await applyNext(
  { database, buffer, ledger: collectorLedger(database) },
  {
    replaceSlice: (item) => {
      for (const vacancy of item.vacancies)
        database.prepare('INSERT OR REPLACE INTO pool VALUES (?)').run(vacancy.id);
    },
    commit: () => {
      database.exec("UPDATE source SET misses = misses + 1 WHERE id = 'a'");
      process.kill(process.pid, 'SIGKILL');
    },
  },
);
