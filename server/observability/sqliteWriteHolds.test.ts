import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { Worker } from 'node:worker_threads';
import { afterEach, describe, expect, it } from 'vitest';
import { watchWriteHolds, type WriteHold } from './sqliteWriteHolds';

const cleanups: Array<() => void> = [];

afterEach(() => {
  cleanups.splice(0).forEach((cleanup) => cleanup());
});

function setup(thresholdMs = 0) {
  const directory = mkdtempSync(join(tmpdir(), 'write-holds-'));
  const holds: WriteHold[] = [];
  const stop = watchWriteHolds((hold) => holds.push(hold), thresholdMs);
  const database = new DatabaseSync(join(directory, 'holds.db'));
  database.exec('CREATE TABLE secret_notes (id INTEGER PRIMARY KEY, body TEXT)');
  holds.length = 0;
  cleanups.push(() => {
    stop();
    database.close();
    rmSync(directory, { recursive: true, force: true });
  });
  return { database, holds, stop };
}

describe('watchWriteHolds (PRB-041: holds of 2–4 s stayed unnamed)', () => {
  it('names a transaction by its first write and counts its writes', () => {
    const { database, holds } = setup();

    database.exec('BEGIN IMMEDIATE');
    database.prepare('INSERT INTO secret_notes (body) VALUES (?)').run('private text');
    database.prepare('DELETE FROM secret_notes WHERE id = ?').run(1);
    database.exec('COMMIT');

    expect(holds).toHaveLength(1);
    expect(holds[0]).toMatchObject({
      statement: 'INSERT INTO secret_notes',
      writes: 2,
      waitIncluded: false,
    });
    expect(holds[0]?.heldMs).toBeGreaterThanOrEqual(0);
    expect(JSON.stringify(holds[0])).not.toContain('private text');
  });

  it('splits a held transaction into write groups, the COMMIT and the WAL (B761)', () => {
    const { database, holds } = setup();
    database.exec('PRAGMA journal_mode = WAL');
    database.exec('CREATE TABLE cluster_keys (key TEXT PRIMARY KEY)');
    holds.length = 0;

    database.exec('BEGIN IMMEDIATE');
    database.prepare('INSERT INTO secret_notes (body) VALUES (?)').run('private text');
    const key = database.prepare('INSERT INTO cluster_keys (key) VALUES (?)');
    key.run('a');
    key.run('b');
    database.exec('COMMIT');

    const hold = holds.at(-1)!;
    expect(hold.groups).toEqual({
      secret_notes: { writes: 1, ms: expect.any(Number) },
      cluster_keys: { writes: 2, ms: expect.any(Number) },
    });
    expect(hold.commitMs).toBeGreaterThanOrEqual(0);
    expect(['INSERT INTO secret_notes', 'INSERT INTO cluster_keys']).toContain(
      hold.slowestWrite?.statement,
    );
    expect(hold.walBytesBefore).toBeGreaterThan(0);
    expect(hold.walBytesAfter).toBeGreaterThanOrEqual(hold.walBytesBefore!);
    expect(JSON.stringify(hold)).not.toContain('private text');
  });

  it('reports a write outside a transaction, whose time may include the wait for the lock', () => {
    const { database, holds } = setup();

    database.prepare('UPDATE secret_notes SET body = ? WHERE id = ?').run('x', 1);

    expect(holds).toEqual([
      expect.objectContaining({ statement: 'UPDATE secret_notes', writes: 1, waitIncluded: true }),
    ]);
  });

  it('sees a write that returns rows', () => {
    const { database, holds } = setup();

    database.prepare('INSERT INTO secret_notes (body) VALUES (?) RETURNING id').get('x');

    expect(holds[0]?.statement).toBe('INSERT INTO secret_notes');
  });

  it('counts a deferred transaction only from its first write', () => {
    const { database, holds } = setup();

    database.exec('BEGIN');
    database.prepare('SELECT count(*) FROM secret_notes').get();
    database.exec('COMMIT');
    expect(holds).toEqual([]);

    database.exec('BEGIN');
    database.prepare('INSERT INTO secret_notes (body) VALUES (?)').run('x');
    database.exec('COMMIT');
    expect(holds).toEqual([expect.objectContaining({ statement: 'INSERT INTO secret_notes' })]);
  });

  it('reports a rolled back transaction too: the lock was held all the same', () => {
    const { database, holds } = setup();

    database.exec('BEGIN IMMEDIATE');
    database.prepare('INSERT INTO secret_notes (body) VALUES (?)').run('x');
    database.exec('ROLLBACK');

    expect(holds).toHaveLength(1);
  });

  it('stays quiet about reads and about holds under the threshold', () => {
    const { database, holds } = setup(60_000);

    database.prepare('SELECT count(*) FROM secret_notes').all();
    database.exec('BEGIN IMMEDIATE');
    database.prepare('INSERT INTO secret_notes (body) VALUES (?)').run('x');
    database.exec('COMMIT');

    expect(holds).toEqual([]);
  });

  it('stops watching when told to', () => {
    const { database, holds, stop } = setup();

    stop();
    database.prepare('INSERT INTO secret_notes (body) VALUES (?)').run('x');

    expect(holds).toEqual([]);
  });

  it('names a transaction that waited long for the lock even if it held it briefly (B702)', async () => {
    const { database, holds } = setup(200);
    database.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');
    const other = new Worker(
      `
      const { DatabaseSync } = require('node:sqlite');
      const { parentPort, workerData } = require('node:worker_threads');
      const db = new DatabaseSync(workerData.path);
      db.exec('BEGIN IMMEDIATE');
      parentPort.postMessage('locked');
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 600);
      db.exec('COMMIT');
      db.close();
      `,
      { eval: true, workerData: { path: database.location() } },
    );
    await new Promise((resolve) => other.once('message', resolve));
    holds.length = 0;

    database.exec('BEGIN IMMEDIATE');
    database.prepare('INSERT INTO secret_notes (body) VALUES (?)').run('x');
    database.exec('COMMIT');
    await other.terminate();

    expect(holds).toHaveLength(1);
    expect(holds[0]!.lockWaitMs).toBeGreaterThanOrEqual(200);
    expect(holds[0]!.heldMs).toBeLessThan(200);
  });
});
