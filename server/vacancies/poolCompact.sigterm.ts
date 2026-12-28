/** Дочерний процесс `poolCompactShutdown.test.ts`: проход идёт, пока службу не остановят по SIGTERM. */
import { writeSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { applySqliteBusyTimeout } from '../data/sqliteBusyTimeout';
import { leaveProcess } from '../maintenance/leaveProcess';
import { shutdownMaintenance } from '../maintenance/maintenanceShutdown';
import { createPoolCompact } from './poolCompact';
import { schedulePoolCompact } from './poolCompactSchedule';

// Паузы расписания — минуты и секунды; здесь не дольше ста миллисекунд.
const later = globalThis.setTimeout;
globalThis.setTimeout = ((action: () => void, ms: number) =>
  later(action, Math.min(ms, 100))) as typeof setTimeout;

const db = new DatabaseSync(process.argv[2]!);
applySqliteBusyTimeout(db);
const say = (line: unknown) => void writeSync(1, `${JSON.stringify(line)}\n`);
const log = {
  info: (_: object, message: string) => say(message),
  warn: (_: object, message: string) => say(message),
  error: (_: object, message: string) => say(message),
};
const stop = schedulePoolCompact(db, 'on', log, { waiting: () => undefined });
const seen = createPoolCompact(db, 'on');
const watch = setInterval(() => {
  if (!seen.state().running) return;
  clearInterval(watch);
  say('running');
}, 5);
// Служба живёт и без таймеров расписания: они процесс не держат.
const alive = setInterval(() => undefined, 1_000);
/** Незаконченная транзакция другого соединения этого же потока: дождаться её можно только через цикл. */
function holdLock(ms: number): void {
  const other = new DatabaseSync(process.argv[2]!);
  applySqliteBusyTimeout(other);
  other.exec('BEGIN IMMEDIATE');
  later(() => other.exec('COMMIT'), ms);
}
process.once('SIGTERM', () => {
  if (process.argv[3]) holdLock(Number(process.argv[3]));
  void shutdownMaintenance('SIGTERM', {
    stopTimers: () => {
      clearInterval(alive);
      return stop();
    },
    abortCollection: () => say('abort'),
    stopWorker: () => Promise.resolve({ waveFinished: true }),
    startup: undefined,
    closeStores: () => db.close(),
    busyReads: () => [],
    log,
    exit: (code) => leaveProcess(code, process),
  });
});
