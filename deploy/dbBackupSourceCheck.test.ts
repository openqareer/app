import { spawnSync } from 'node:child_process';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';

const SCRIPT = new URL('./openqareer-db-backup', import.meta.url).pathname;
const dirs: string[] = [];

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/** Заглушки Linux-команд: тест идёт и на Mac, а аргументы ограничения видны в журнале. */
function stubs(dir: string, timeoutBody: string): string {
  const bin = join(dir, 'bin');
  mkdirSync(bin);
  const files: Record<string, string> = {
    'systemd-run': `printf '%s\\n' "$*" > "${dir}/systemd-run.args"\nwhile [[ "$1" != -- ]]; do shift; done; shift; exec "$@"`,
    ionice: 'shift; exec "$@"',
    timeout: timeoutBody,
  };
  for (const [name, body] of Object.entries(files)) {
    writeFileSync(join(bin, name), `#!/usr/bin/env bash\n${body}\n`);
    chmodSync(join(bin, name), 0o755);
  }
  return bin;
}

type CheckOptions = {
  corrupt?: boolean;
  stallMs?: number;
  timeoutBody?: string;
  terminate?: boolean;
};

function runCheck(options: CheckOptions = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'openqareer-check-'));
  dirs.push(dir);
  const database = join(dir, 'live.db');
  if (options.corrupt) {
    writeFileSync(database, 'это не база данных '.repeat(500));
  } else {
    const db = new DatabaseSync(database);
    db.exec('CREATE TABLE t (id INTEGER); INSERT INTO t VALUES (1);');
    db.close();
  }
  const bin = stubs(dir, options.timeoutBody ?? 'shift; exec "$@"');
  const program = `
    source "${SCRIPT}"
    web_stall_since() { echo ${options.stallMs ?? 0}; }
    sleep() { command sleep 0.2; }
    on_error() { echo "on_error: $*" >&2; exit 1; }
    ${
      options.terminate
        ? '(while [[ ! -s "$OPENQAREER_BACKUP_DIR/check.pid" ]]; do command sleep 0.1; done; command sleep 0.5; kill -TERM $$) >/dev/null 2>&1 &'
        : ''
    }
    check_source
    printf '%s' "$source_check"`;
  const run = spawnSync('bash', ['-c', program], {
    encoding: 'utf8',
    env: {
      ...process.env,
      PATH: `${bin}:${process.env.PATH}`,
      OPENQAREER_DATABASE_PATH: database,
      OPENQAREER_BACKUP_DIR: dir,
      OPENQAREER_NODE: process.execPath,
    },
  });
  const args = join(dir, 'systemd-run.args');
  return { ...run, dir, database, args: existsSync(args) ? readFileSync(args, 'utf8') : '' };
}

describe('B777: quick_check живой базы не роняет полную копию и не мешает сайту', () => {
  it('здоровая база — ok; чтение идёт под ограничением полосы и памяти', () => {
    const run = runCheck();
    expect(run.status, run.stderr).toBe(0);
    expect(run.stdout).toBe('ok');
    expect(run.args).toContain(`IOReadBandwidthMax=${run.database} 40M`);
    expect(run.args).toContain('MemoryHigh=512M');
  });

  it('задержка сайта останавливает проверку, а не бэкап', () => {
    const run = runCheck({ stallMs: 9000, timeoutBody: 'command sleep 20; shift; exec "$@"' });
    expect(run.status, run.stderr).toBe(0);
    expect(run.stdout).toBe('skipped: задержка сайта 9000 мс');
  }, 15_000);

  it('проверка дольше отведённого времени — пропущена', () => {
    const run = runCheck({ timeoutBody: 'exit 124' });
    expect(run.status, run.stderr).toBe(0);
    expect(run.stdout).toMatch(/^skipped: /u);
  });

  it('остановка сервиса (TERM) останавливает и проверку в её отдельном scope', () => {
    const run = runCheck({
      // Проверка гаснет не мгновенно: скрипт обязан дождаться её, а не только послать TERM.
      timeoutBody: [
        'exec >/dev/null 2>&1',
        "trap 'command sleep 1; exit 0' TERM",
        'echo $$ > "$OPENQAREER_BACKUP_DIR/check.pid"',
        'sleep 20 & wait',
      ].join('\n'),
      terminate: true,
    });
    expect(run.status).toBe(143);
    const pid = Number(readFileSync(join(run.dir, 'check.pid'), 'utf8'));
    expect(() => process.kill(pid, 0)).toThrow();
  }, 15_000);

  it('повреждённая база — не «пропущено», а текст ошибки sqlite', () => {
    const run = runCheck({ corrupt: true });
    expect(run.status, run.stderr).toBe(0);
    expect(run.stdout).toMatch(/not a database/u);
  });
});
