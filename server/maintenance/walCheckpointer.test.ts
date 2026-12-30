import { mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  checkpointInWorker,
  checkpointOnThisThread,
  createWalCheckpointer,
  type CheckpointResult,
} from './walCheckpointer';

const done: CheckpointResult = { busy: 0, log: 100, checkpointed: 100 };

function harness(results: CheckpointResult[], walMb: () => number) {
  const lines: { message: string; context: Record<string, unknown> }[] = [];
  const modes: string[] = [];
  const log = {
    info: (context: Record<string, unknown>, message: string) => lines.push({ message, context }),
    warn: (context: Record<string, unknown>, message: string) => lines.push({ message, context }),
  };
  const checkpointer = createWalCheckpointer({
    run: async (mode) => {
      modes.push(mode);
      return results.shift() ?? done;
    },
    readWalMb: walMb,
    log,
    busyLogEvery: 3,
  });
  return { checkpointer, lines, modes };
}

const mb = (n: number) => Math.round((n * 1_048_576) / 4_096);
const nearlyDone: CheckpointResult = { busy: 0, log: mb(600), checkpointed: mb(590) };
const farFromDone: CheckpointResult = { busy: 1, log: mb(900), checkpointed: mb(300) };

describe('сброс WAL (B901)', () => {
  it('маленький WAL не трогает', async () => {
    const { checkpointer, modes } = harness([], () => 100);
    await checkpointer.tick();
    expect(modes).toEqual([]);
  });

  it('сначала PASSIVE; TRUNCATE только когда осталось не больше 20 МБ, время режимов отдельно', async () => {
    let wal = 700;
    const { checkpointer, lines, modes } = harness([nearlyDone, done], () => {
      const current = wal;
      wal = 0;
      return current;
    });
    await checkpointer.tick();
    expect(modes).toEqual(['PASSIVE', 'TRUNCATE']);
    expect(lines[0]).toMatchObject({
      message: 'wal-checkpoint',
      context: { walMbBefore: 700, walMbAfter: 0, restMb: 10 },
    });
    expect(lines[0]?.context).toHaveProperty('passiveMs');
    expect(lines[0]?.context).toHaveProperty('truncateMs');
  });

  it('большой остаток после PASSIVE: TRUNCATE не берёт блокировку записи', async () => {
    const { checkpointer, lines, modes } = harness(
      [farFromDone, farFromDone, farFromDone, farFromDone],
      () => 800,
    );
    for (let i = 0; i < 4; i += 1) await checkpointer.tick();
    expect(modes).toEqual(['PASSIVE', 'PASSIVE', 'PASSIVE', 'PASSIVE']);
    // Первая неудача и четвёртая (каждая третья после первой), вторая и третья молчат.
    expect(lines.map((l) => l.context.busyStreak)).toEqual([1, 4]);
    expect(lines[0]?.context).not.toHaveProperty('truncate');
  });

  it('сбой записывается и не роняет следующий такт', async () => {
    const lines: string[] = [];
    let calls = 0;
    const checkpointer = createWalCheckpointer({
      run: async () => {
        calls += 1;
        if (calls === 1) throw new Error('disk');
        return nearlyDone;
      },
      readWalMb: () => 900,
      log: { info: (_c, m) => lines.push(m), warn: (_c, m) => lines.push(m) },
    });
    await checkpointer.tick();
    await checkpointer.tick();
    expect(lines).toEqual(['wal-checkpoint-failed', 'wal-checkpoint']);
  });
});

describe('сброс WAL в отдельном потоке на настоящей базе (B901)', () => {
  let dir = '';
  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
    vi.restoreAllMocks();
  });

  it('читатель на старом снимке не пускает TRUNCATE; после него WAL сброшен до нуля', async () => {
    dir = mkdtempSync(join(tmpdir(), 'wal-'));
    const path = join(dir, 'db.sqlite');
    const writer = new DatabaseSync(path);
    writer.exec(
      'PRAGMA journal_mode = WAL; PRAGMA wal_autocheckpoint = 0; CREATE TABLE t (id INTEGER PRIMARY KEY, v TEXT)',
    );
    const insert = writer.prepare('INSERT INTO t (v) VALUES (?)');
    for (let i = 0; i < 200; i += 1) insert.run('x'.repeat(2_000));
    const reader = new DatabaseSync(path, { readOnly: true });
    reader.exec('BEGIN');
    reader.prepare('SELECT count(*) FROM t').get();
    for (let i = 0; i < 200; i += 1) insert.run('y'.repeat(2_000));

    const run = checkpointInWorker(path, 50);
    const blocked = await run('TRUNCATE');
    expect(blocked.busy).toBe(1);

    reader.exec('COMMIT');
    const freed = await run('TRUNCATE');
    expect(freed.busy).toBe(0);
    expect(statSync(`${path}-wal`).size).toBe(0);
    reader.close();
    writer.close();
  });

  it('пока PASSIVE переносит большой WAL, другой писатель проходит без busy', async () => {
    dir = mkdtempSync(join(tmpdir(), 'wal-'));
    const path = join(dir, 'db.sqlite');
    const writer = new DatabaseSync(path);
    writer.exec(
      'PRAGMA journal_mode = WAL; PRAGMA wal_autocheckpoint = 0; CREATE TABLE t (id INTEGER PRIMARY KEY, v TEXT)',
    );
    const insert = writer.prepare('INSERT INTO t (v) VALUES (?)');
    for (let i = 0; i < 3_000; i += 1) insert.run('x'.repeat(2_000));
    writer.exec('PRAGMA busy_timeout = 0');

    const passive = checkpointInWorker(path, 50)('PASSIVE');
    let written = 0;
    for (let i = 0; i < 300; i += 1) {
      insert.run('z'.repeat(500));
      written += 1;
      await new Promise((resolve) => setImmediate(resolve));
    }
    const result = await passive;
    expect(written).toBe(300);
    expect(result.log).toBeGreaterThan(0);
    writer.close();
  });
});

describe('сброс WAL не ждёт читателей, пока файл невелик (B878)', () => {
  const WAIT_MS = 250;
  let dir = '';
  let open: DatabaseSync[] = [];
  afterEach(() => {
    for (const db of open) db.close();
    open = [];
    rmSync(dir, { recursive: true, force: true });
  });

  /** База с WAL около 1 МБ; `hereFromMb` решает, какой стороной предела 512 МБ он считается. */
  function realBase(hereFromMb: number) {
    dir = mkdtempSync(join(tmpdir(), 'wal-'));
    const path = join(dir, 'db.sqlite');
    const connect = () => {
      const db = new DatabaseSync(path);
      open.push(db);
      return db;
    };
    const writer = connect();
    writer.exec(
      'PRAGMA journal_mode = WAL; PRAGMA wal_autocheckpoint = 0; PRAGMA busy_timeout = 5000; CREATE TABLE t (id INTEGER PRIMARY KEY, v TEXT)',
    );
    const fill = () => {
      const insert = writer.prepare('INSERT INTO t (v) VALUES (?)');
      for (let i = 0; i < 200; i += 1) insert.run('x'.repeat(2_000));
    };
    fill();
    const holdOldSnapshot = () => {
      const reader = connect();
      reader.exec('BEGIN');
      reader.prepare('SELECT count(*) FROM t').get();
      fill();
    };
    const lines: Record<string, unknown>[] = [];
    const walBytes = () => statSync(`${path}-wal`).size;
    const checkpointer = createWalCheckpointer({
      run: checkpointInWorker(path, WAIT_MS),
      runNow: checkpointInWorker(path, 0),
      runHere: checkpointOnThisThread(path, WAIT_MS),
      hereFromMb,
      minWalMb: 0.1,
      readWalMb: () => walBytes() / 1_048_576,
      log: { info: (context) => lines.push(context), warn: (context) => lines.push(context) },
    });
    return { writer, holdOldSnapshot, checkpointer, lines, walBytes };
  }

  it('читатель держит старый снимок: запись после чтения не получает отказа', async () => {
    const { writer, holdOldSnapshot, checkpointer, lines } = realBase(512);
    holdOldSnapshot();
    let finished = false;
    const tick = checkpointer.tick().finally(() => {
      finished = true;
    });
    let refused = 0;
    let written = 0;
    while (!finished) {
      try {
        writer.exec('BEGIN');
        writer.prepare('SELECT count(*) FROM t').get();
        writer.prepare('INSERT INTO t (v) VALUES (?)').run('после чтения');
        writer.exec('COMMIT');
        written += 1;
      } catch {
        refused += 1;
        if (writer.isTransaction) writer.exec('ROLLBACK');
      }
      await new Promise((resolve) => setTimeout(resolve, 3));
    }
    await tick;
    expect(lines[0]).toMatchObject({ truncate: { busy: 1 } });
    expect(written).toBeGreaterThan(0);
    // Замок берётся на доли миллисекунды: попасть в него можно разве что раз, а с ожиданием 250 мс — десятки раз.
    expect(refused).toBeLessThanOrEqual(1);
  });

  it('выше предела ожидание читателей прежнее', async () => {
    const { holdOldSnapshot, checkpointer, lines } = realBase(0.2);
    holdOldSnapshot();
    await checkpointer.tick();
    expect(lines[0]).toMatchObject({ truncate: { busy: 1 } });
    expect(lines[0]?.truncateMs).toBeGreaterThanOrEqual(WAIT_MS * 0.8);
  });

  it('без читателей файл сбрасывается до нуля', async () => {
    const { checkpointer, lines, walBytes } = realBase(512);
    await checkpointer.tick();
    expect(lines[0]).toMatchObject({ truncate: { busy: 0 } });
    expect(walBytes()).toBe(0);
  });

  it('ровно 512 МБ идут без ожидания, больше — прежним путём', async () => {
    const used: string[] = [];
    const runner = (name: string) => async (mode: string) => {
      used.push(`${name}:${mode}`);
      return nearlyDone;
    };
    for (const walMb of [512, 513]) {
      await createWalCheckpointer({
        run: runner('run'),
        runNow: runner('now'),
        runHere: runner('here'),
        readWalMb: () => walMb,
        log: { info: () => undefined, warn: () => undefined },
      }).tick();
    }
    expect(used).toEqual(['run:PASSIVE', 'now:TRUNCATE', 'run:PASSIVE', 'here:TRUNCATE']);
  });
});
