import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

// B972: при малом свободном месте выкатка не начинается, работающий релиз не трогается.

const DEPLOY = import.meta.dirname;
const GIB = 1024 ** 3;
const made: string[] = [];

afterEach(() => made.splice(0).forEach((dir) => rmSync(dir, { recursive: true, force: true })));

function activate(freeBytes: number, env: Record<string, string> = {}) {
  const base = mkdtempSync(join(tmpdir(), 'oq-floor-'));
  made.push(base);
  const root = mkdtempSync(join(base, 'srv-'));
  const stubs = {
    id: 'echo openqareer-deploy',
    systemctl: 'echo 5min',
    flock: 'exit 0',
    df: `printf '     Avail\\n%s\\n' ${freeBytes}`,
  };
  for (const [name, body] of Object.entries(stubs)) {
    writeFileSync(join(base, name), `#!/usr/bin/env bash\n${body}\n`);
    chmodSync(join(base, name), 0o755);
  }
  const run = spawnSync(
    'bash',
    [join(DEPLOY, 'openqareer-activate'), 'a'.repeat(40), 'b'.repeat(64)],
    {
      encoding: 'utf8',
      env: {
        ...process.env,
        PATH: `${base}:${process.env.PATH ?? ''}`,
        OPENQAREER_RELEASE_ROOT: root,
        OPENQAREER_DATABASE_PATH: join(base, 'openqareer.db'),
        OPENQAREER_SLOTS_LIB: join(DEPLOY, 'openqareer-slots.sh'),
        ...env,
      },
    },
  );
  return { status: run.status, log: run.stderr, touched: readdirSync(root) };
}

describe('openqareer-activate: порог свободного места (B972)', () => {
  it('меньше 4 ГиБ — отказ до любых изменений, причина в журнале', () => {
    const run = activate(4 * GIB - 1);
    expect(run.status).not.toBe(0);
    expect(run.log).toMatch(/not enough free space.*need 4 GiB.*previous release still serving/u);
    expect(run.touched).toEqual([]);
  });

  it('места хватает — выкатка идёт дальше', () => {
    expect(activate(4 * GIB).log).toContain('release archive is missing');
  });

  it('порог меняется переменной окружения', () => {
    const run = activate(5 * GIB, { OPENQAREER_DEPLOY_MIN_FREE_GIB: '6' });
    expect(run.log).toContain('need 6 GiB');
  });

  it('место не прочиталось — это не «хватает»', () => {
    const run = activate(Number.NaN);
    expect(run.log).toContain('cannot read free space');
  });
});
