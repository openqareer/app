/**
 * B934: проверка большого файла буфера после старта, в своём потоке — на старте
 * она читала бы весь файл и держала обслуживание.
 */
import { Worker } from 'node:worker_threads';

const SCRIPT = `
const { parentPort, workerData } = require('node:worker_threads');
const { DatabaseSync } = require('node:sqlite');
let ok = true;
try {
  const database = new DatabaseSync(workerData, { readOnly: true });
  ok = database.prepare('PRAGMA quick_check(1)').get().quick_check === 'ok';
  database.close();
} catch (error) {
  const code = (error.errcode ?? 0) & 0xff;
  ok = code !== 11 && code !== 26;
}
parentPort.postMessage(ok);
`;

/** `false` — только испорченный файл; сбой самой проверки файл не порочит. */
export function checkDatabaseInThread(path: string): Promise<boolean> {
  return new Promise((resolve) => {
    const worker = new Worker(SCRIPT, { eval: true, workerData: path });
    worker.unref();
    worker.once('message', (ok: boolean) => resolve(ok));
    worker.once('error', () => resolve(true));
    worker.once('exit', () => resolve(true));
  });
}
