import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createPoolCompact } from './poolCompact';

const ROWS = 4_000;
const dir = mkdtempSync(join(tmpdir(), 'pool-compact-sigterm-'));
const script = join(dir, 'child.mjs');

beforeAll(async () => {
  await build({
    entryPoints: [fileURLToPath(new URL('./poolCompact.sigterm.ts', import.meta.url))],
    bundle: true,
    platform: 'node',
    format: 'esm',
    outfile: script,
    logLevel: 'silent',
  });
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

function pool(name: string): DatabaseSync {
  const db = new DatabaseSync(join(dir, name));
  db.exec(`PRAGMA journal_mode = WAL;
    CREATE TABLE vacancy_pool (id TEXT PRIMARY KEY, payload TEXT NOT NULL) STRICT;
    WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < ${ROWS})
    INSERT INTO vacancy_pool SELECT 'v' || i, hex(zeroblob(500)) FROM n;`);
  return db;
}

/** Останавливает настоящий процесс посреди прохода; `lockMs` — сколько базу держит чужая запись. */
async function stopRunning(name: string, lockMs?: number) {
  const child = spawn(process.execPath, [
    script,
    join(dir, name),
    ...(lockMs ? [String(lockMs)] : []),
  ]);
  let output = '';
  const exited = new Promise<[number | null, string | null]>((resolve) => {
    child.once('exit', (code, signal) => resolve([code, signal]));
  });
  await new Promise<void>((resolve, reject) => {
    child.stdout.on('data', (chunk: Buffer) => {
      output += chunk.toString();
      if (output.includes('"running"')) resolve();
    });
    void exited.then(() => reject(new Error(`процесс вышел раньше сигнала: ${output}`)));
  });
  child.kill('SIGTERM');
  const [code, signal] = await exited;
  return { code, signal, lines: output.trim().split('\n') };
}

describe('уплотнение при остановке службы по SIGTERM (B995)', () => {
  it('отметка снята до закрытия базы: следующий запуск продолжит сам', async () => {
    const db = pool('plain.sqlite');
    const { code, signal, lines } = await stopRunning('plain.sqlite');
    expect({ code, signal }).toEqual({ code: 0, signal: null });
    expect(lines).toContain('"maintenance-shutdown-finished"');
    expect(lines).not.toContain('"pool-compact-release-failed"');
    const state = createPoolCompact(db, 'on').state();
    expect(state).not.toHaveProperty('running');
    expect(state).not.toHaveProperty('stopped');
    expect(state.done).toBe(false);
    expect(state.rows).toBeGreaterThan(0);
    db.close();
  });

  it('базу держит транзакция того же потока — остановка идёт дальше, отметка снята после неё', async () => {
    const db = pool('busy.sqlite');
    const { code, lines } = await stopRunning('busy.sqlite', 700);
    expect(code).toBe(0);
    expect(lines).toContain('"abort"');
    expect(lines).toContain('"maintenance-shutdown-finished"');
    expect(lines).not.toContain('"pool-compact-release-failed"');
    const state = createPoolCompact(db, 'on').state();
    expect(state).not.toHaveProperty('running');
    expect(state.done).toBe(false);
    db.close();
  });
});
