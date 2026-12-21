import { mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  checkpointInWorker,
  createWalCheckpointer,
  type CheckpointResult,
} from './walCheckpointer';

const done: CheckpointResult = { busy: 0, log: 100, checkpointed: 100 };
const stuck: CheckpointResult = { busy: 1, log: 100, checkpointed: 40 };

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

describe('сброс WAL (B901)', () => {
  it('маленький WAL не трогает', async () => {
    const { checkpointer, modes } = harness([], () => 100);
    await checkpointer.tick();
    expect(modes).toEqual([]);
  });

  it('при успехе TRUNCATE пишет размер до и после', async () => {
    let wal = 700;
    const { checkpointer, lines, modes } = harness([done], () => {
      const current = wal;
      wal = 0;
      return current;
    });
    await checkpointer.tick();
    expect(modes).toEqual(['TRUNCATE']);
    expect(lines[0]).toMatchObject({ message: 'wal-checkpoint', context: { mode: 'TRUNCATE', walMbBefore: 700, walMbAfter: 0 } });
  });

  it('при занятом читателе делает PASSIVE и пишет строку не на каждую неудачу', async () => {
    const { checkpointer, lines, modes } = harness(
      [stuck, done, stuck, done, stuck, done, stuck, done],
      () => 800,
    );
    for (let i = 0; i < 4; i += 1) await checkpointer.tick();
    expect(modes).toEqual(['TRUNCATE', 'PASSIVE', 'TRUNCATE', 'PASSIVE', 'TRUNCATE', 'PASSIVE', 'TRUNCATE', 'PASSIVE']);
    // Первая неудача и четвёртая (каждая третья после первой), вторая и третья молчат.
    expect(lines.map((l) => l.context.busyStreak)).toEqual([1, 4]);
  });

  it('сбой записывается и не роняет следующий такт', async () => {
    const lines: string[] = [];
    let calls = 0;
    const checkpointer = createWalCheckpointer({
      run: async () => {
        calls += 1;
        if (calls === 1) throw new Error('disk');
        return done;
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
    writer.exec('PRAGMA journal_mode = WAL; PRAGMA wal_autocheckpoint = 0; CREATE TABLE t (id INTEGER PRIMARY KEY, v TEXT)');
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
});
