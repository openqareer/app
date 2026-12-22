import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { leaveProcess, type LeaveSystem } from './leaveProcess';

const MODULE = fileURLToPath(new URL('./leaveProcess.ts', import.meta.url));

/** Поток в запросе без конца — тот же случай, что долгое чтение диска на проде. */
const BUSY_THREAD = `
const { parentPort } = require('node:worker_threads');
const { DatabaseSync } = require('node:sqlite');
const query = new DatabaseSync(':memory:').prepare(
  'WITH RECURSIVE c(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM c) SELECT count(*) FROM c');
parentPort.postMessage('reading');
query.get();
`;

const CHILD = `
import { Worker } from 'node:worker_threads';
import { leaveProcess } from ${JSON.stringify(MODULE)};
new Worker(${JSON.stringify(BUSY_THREAD)}, { eval: true, execArgv: [] }).once('message', () => {
  setTimeout(() => {
    process.stdout.write('last journal line\\n');
    leaveProcess(Number(process.argv[1]), process);
  }, 100);
});
`;

const run = (code: number) =>
  spawnSync(process.execPath, ['--input-type=module', '-e', CHILD, String(code)], {
    encoding: 'utf8',
    timeout: 30_000,
  });

const fake = (overrides: Partial<LeaveSystem>) => {
  const exit = vi.fn<(code: number) => void>();
  const stdout = { write: (_: string, done: () => void) => done() };
  return { exit, system: { stdout, exit, ...overrides } };
};

describe('выход из обслуживания при занятом потоке (B916)', () => {
  it('уходит сразу, с тем же кодом и не теряя строки журнала', () => {
    for (const code of [0, 3]) {
      const child = run(code);
      expect(child.signal).toBeNull();
      expect(child.status).toBe(code);
      expect(child.stdout).toBe('last journal line\n');
    }
  }, 70_000);

  it('без execve выходит обычным путём', () => {
    const { exit, system } = fake({});
    leaveProcess(0, system);
    expect(exit).toHaveBeenCalledWith(0);
  });

  it('если execve не удался, выходит обычным путём', () => {
    const { exit, system } = fake({
      execve: () => {
        throw new Error('ENOENT');
      },
    });
    leaveProcess(0, system);
    expect(exit).toHaveBeenCalledWith(0);
  });
});
