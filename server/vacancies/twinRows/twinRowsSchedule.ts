/**
 * B973: уборка повторов Oracle. `OPENQAREER_ORACLE_TWIN_ROWS`: `off` (по умолчанию) ничего, `count`
 * только считает, `on` убирает, `on:<узел>` убирает на одном узле, `back` возвращает по файлу копий.
 */
import { existsSync } from 'node:fs';
import type { DatabaseSync } from 'node:sqlite';
import { createPassCursor } from '../../maintenance/passCursor';
import { walPressureHigh } from '../../maintenance/walPressure';
import { fetchWorkdayDetail, type WorkdayDetailFetch } from '../detailFetch';
import { readDiskCapacity } from '../diskCapacity';
import { missingReferenceTables } from '../expiredPurgeReferences';
import { BACKUP_CGROUP } from '../poolCompactSchedule';
import { createWalGate } from '../textFillGuard';
import { openTwinRowsFile, returnFileStillNeedsMb, twinRowsPath } from './twinRowsFile';
import type { TwinRowsFile } from './twinRowsFile';
import { TwinPass } from './twinRowsPass';
import { returnTwinRows } from './twinRowsStep';

export type TwinRowsMode =
  { readonly kind: 'off' | 'count' | 'back' } | { readonly kind: 'on'; readonly only?: string };

export function twinRowsMode(value: string | undefined): TwinRowsMode {
  if (value === 'count' || value === 'back' || value === 'on') return { kind: value };
  const only = /^on:([a-z0-9-]+-oraclecloud-com)$/u.exec(value ?? '')?.[1];
  return only ? { kind: 'on', only } : { kind: 'off' };
}

const FIRST_STEP_MS = 4 * 60_000;
/** Между порциями записи и между чтениями счёта. */
const AFTER_WRITE_MS = 5_000;
const AFTER_READ_MS = 100;
const WAIT_MS = 30_000;
const THROTTLED_MS = 10 * 60_000;
const BETWEEN_PASSES_MS = 24 * 60 * 60_000;
const WAL_STOP_MB = 700;
const WAL_RESUME_MB = 500;
export const DISK_FLOOR_MB = 7 * 1024;
const REPORT_EVERY_STEPS = 500;
const SQLITE_BUSY = 5;

interface Log {
  info(context: Record<string, unknown>, message: string): void;
  error(context: Record<string, unknown>, message: string): void;
}

export interface TwinRowsInput {
  readonly database: DatabaseSync;
  readonly mode: TwinRowsMode;
  readonly log: Log;
  /** Копия карточек движка в памяти записала бы убранные источники назад. */
  readonly dropClusterSnapshot: () => void;
  /** Почему уступить сайту или остальному обслуживанию. */
  readonly load?: () => string | undefined;
  /** Другой тяжёлый ход, включённый сейчас: два сразу не идут. */
  readonly otherHeavy?: string;
  /** B859: данные людей уже не в этой базе, ссылок отсюда не увидеть. */
  readonly peopleElsewhere?: boolean;
  readonly fetchDetail?: WorkdayDetailFetch;
}

/** Места хватает, если после полного файла копий на диске останется не меньше 7 ГиБ. */
export function hasTwinRowsRoom(diskFreeMb: number, fileStillNeedsMb: number): boolean {
  return diskFreeMb - fileStillNeedsMb >= DISK_FLOOR_MB;
}

function waitingFor(input: TwinRowsInput, path: string): () => string | undefined {
  const walOpen = createWalGate(WAL_STOP_MB, WAL_RESUME_MB);
  const { database, mode, load } = input;
  return () => {
    if (database.isTransaction) return 'transaction';
    if (existsSync(BACKUP_CGROUP)) return 'backup';
    const disk = readDiskCapacity(path);
    if (!walOpen(disk?.walSizeMb ?? 0) || walPressureHigh()) return 'wal';
    if (mode.kind === 'count') return undefined;
    // Возврат файл копий уже не растит, ему нужен только запас.
    const needs = mode.kind === 'on' ? returnFileStillNeedsMb(twinRowsPath(path)) : 0;
    if (!disk || !hasTwinRowsRoom(disk.diskFreeMb, needs)) return 'disk';
    return load?.();
  };
}

const freelist = (database: DatabaseSync): number =>
  (database.prepare('PRAGMA freelist_count').get() as { freelist_count: number }).freelist_count;

/** Почему уборку нельзя начинать вовсе. */
function refusal(input: TwinRowsInput): string | undefined {
  if (input.mode.kind === 'count') return undefined;
  if (input.otherHeavy) return `other heavy job is on: ${input.otherHeavy}`;
  if (input.mode.kind === 'back') return undefined;
  const stopped = stopMark(input.database).load();
  if (stopped) return `stopped earlier: ${stopped}`;
  if (input.peopleElsewhere) return 'people data is not in SQLite';
  const missing = missingReferenceTables(input.database);
  return missing.length > 0 ? `reference tables are missing: ${missing.join(', ')}` : undefined;
}

/** Остановка уборки по ошибке переживает перезапуск: дальше после разбора и запуска с `off`; возврату не мешает. */
function stopMark(database: DatabaseSync) {
  return createPassCursor<string>(database, {
    name: 'twin-rows-stop',
    version: '1',
    accepts: (value): value is string => typeof value === 'string',
  });
}

function backStep(input: TwinRowsInput, file: TwinRowsFile): number | undefined {
  const result = returnTwinRows(input.database, file);
  if (result.returned > 0) input.dropClusterSnapshot();
  input.log.info({ ...result }, 'twin-rows-returned');
  return result.packsLeft > 0 ? AFTER_WRITE_MS : undefined;
}

/** Одна порция прохода; возвращает паузу до следующей. */
function passStep(input: TwinRowsInput, pass: TwinPass, file: TwinRowsFile | undefined) {
  const { database, mode, log } = input;
  let steps = 0;
  let maxLockMs = 0;
  let nodeFrom = freelist(database);
  return async (): Promise<number> => {
    const step = await pass.step();
    steps += 1;
    maxLockMs = Math.max(maxLockMs, step.lockMs);
    if (step.wrote) input.dropClusterSnapshot();
    const { examples, ...tally } = step.tally;
    const report = { mode: mode.kind, ...tally, portion: step.portion, maxLockMs };
    if (step.nodeDone && mode.kind === 'on') {
      const pages = freelist(database);
      log.info(
        { ...report, node: step.node, freelistBefore: nodeFrom, freelistAfter: pages },
        'twin-rows-node',
      );
      nodeFrom = pages;
    }
    if (step.passDone) {
      log.info({ ...report, examples, packs: file?.left() }, 'twin-rows-pass');
      file?.forgetOld(Date.now());
      return BETWEEN_PASSES_MS;
    }
    if (steps % REPORT_EVERY_STEPS === 0) log.info(report, 'twin-rows-progress');
    if (step.throttled) return THROTTLED_MS;
    return step.asked ? AFTER_WRITE_MS : AFTER_READ_MS;
  };
}

function stepOf(
  input: TwinRowsInput,
  file: TwinRowsFile | undefined,
  stopped: () => boolean,
): () => Promise<number | undefined> {
  const { database: db, mode, fetchDetail = fetchWorkdayDetail } = input;
  if (mode.kind === 'back' && file) return async () => backStep(input, file);
  const pass = new TwinPass({
    db,
    fetchDetail,
    stopped,
    mode: mode.kind === 'on' ? 'on' : 'count',
    ...(mode.kind === 'on' && mode.only ? { only: mode.only } : {}),
    ...(file ? { file } : {}),
  });
  return passStep(input, pass, file);
}

function start(input: TwinRowsInput, path: string): () => void {
  const { database, mode, log } = input;
  const waiting = waitingFor(input, path);
  let timer: NodeJS.Timeout;
  let stopped = false;
  let file: TwinRowsFile | undefined;
  let step: (() => Promise<number | undefined>) | undefined;
  let waitedFor: string | undefined;

  async function next(): Promise<number | undefined> {
    const reason = waiting();
    if (reason && reason !== waitedFor) log.info({ mode: mode.kind, reason }, 'twin-rows-waiting');
    waitedFor = reason;
    if (reason) return WAIT_MS;
    if (!step) {
      if (mode.kind !== 'count') file = openTwinRowsFile(twinRowsPath(path));
      step = stepOf(input, file, () => stopped);
    }
    return step();
  }

  async function run(): Promise<void> {
    let pause: number | undefined;
    try {
      pause = await next();
    } catch (error: unknown) {
      // Остановка службы закрыла файл копий и базу посреди шага: это не сбой уборки.
      if (stopped) return;
      // База могла уже измениться, а упасть файл копий: движок не должен записать прежние карточки.
      if (mode.kind !== 'count') input.dropClusterSnapshot();
      const { message, errcode } = error as { message: string; errcode?: number };
      const busy = errcode !== undefined && (errcode & 0xff) === SQLITE_BUSY;
      // Порция откатана. Занятая база проходит сама, всё остальное ждёт разбора и перезапуска.
      if (busy) log.info({ mode: mode.kind }, 'twin-rows-busy');
      else {
        log.error({ mode: mode.kind, message }, 'twin-rows-stopped');
        if (mode.kind === 'on') stopMark(database).save(message);
      }
      pause = busy ? WAIT_MS : undefined;
    }
    if (pause !== undefined && !stopped) plan(pause);
  }
  function plan(ms: number): void {
    timer = setTimeout(() => void run(), ms);
    timer.unref();
  }
  plan(FIRST_STEP_MS);
  return () => {
    stopped = true;
    clearTimeout(timer);
    file?.close();
  };
}

/** Ошибка здесь не должна мешать запуску обслуживания. */
function clearStop({ database, log }: TwinRowsInput): void {
  try {
    if (stopMark(database).load()) stopMark(database).save('');
  } catch (error: unknown) {
    log.error({ message: (error as Error).message }, 'twin-rows-clear-failed');
  }
}

export function scheduleTwinRows(input: TwinRowsInput): () => void {
  const path = input.database.location();
  if (!path) return () => undefined;
  if (input.mode.kind === 'off') {
    clearStop(input);
    return () => undefined;
  }
  const reason = refusal(input);
  if (reason) {
    input.log.error({ mode: input.mode.kind, reason }, 'twin-rows-refused');
    return () => undefined;
  }
  return start(input, path);
}
