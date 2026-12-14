import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';

const SCRIPT = fileURLToPath(new URL('./ci-webkit-deps.sh', import.meta.url));
const AZURE = 'http://azure.archive.ubuntu.com/ubuntu/\tpriority:1\n';
const ARCHIVE = 'https://archive.ubuntu.com/ubuntu/\tpriority:2\n';

const dirs = [];
afterEach(() => dirs.splice(0).forEach((dir) => rmSync(dir, { recursive: true, force: true })));

/**
 * Runs the script with `sudo`, `timeout` and `dpkg` replaced: the fake `timeout`
 * fails the first `failures` installs and records the mirrors each one saw.
 */
function run({ failures }) {
  const dir = mkdtempSync(join(tmpdir(), 'webkit-deps-'));
  dirs.push(dir);
  const mirrors = join(dir, 'apt-mirrors.txt');
  writeFileSync(mirrors, AZURE + ARCHIVE);
  const stub = (name, body) => {
    writeFileSync(join(dir, name), `#!/usr/bin/env bash\n${body}\n`);
    chmodSync(join(dir, name), 0o755);
  };
  stub('sudo', 'exec "$@"');
  stub('dpkg', 'exit 0');
  stub(
    'timeout',
    [
      `n=$(($(cat "${dir}/count" 2>/dev/null || echo 0) + 1)); echo "$n" > "${dir}/count"`,
      `cat "${mirrors}" > "${dir}/mirrors.$n"`,
      `[ "$n" -gt ${failures} ]`,
    ].join('\n'),
  );
  const result = spawnSync('bash', [SCRIPT], {
    encoding: 'utf8',
    env: { ...process.env, PATH: `${dir}:${process.env.PATH}`, APT_MIRRORS_FILE: mirrors },
  });
  const attempts = existsSync(join(dir, 'count'))
    ? Number(readFileSync(join(dir, 'count'), 'utf8'))
    : 0;
  const seen = (n) => readFileSync(join(dir, `mirrors.${n}`), 'utf8');
  return { status: result.status, output: result.stdout + result.stderr, attempts, seen };
}

describe('ci-webkit-deps.sh (B851)', () => {
  it('a healthy mirror installs once and is left as it was', () => {
    const { status, attempts, seen } = run({ failures: 0 });
    expect(status).toBe(0);
    expect(attempts).toBe(1);
    expect(seen(1)).toBe(AZURE + ARCHIVE);
  });

  it('after a stalled attempt the next one goes without the Azure mirror', () => {
    const { status, attempts, seen } = run({ failures: 1 });
    expect(status).toBe(0);
    expect(attempts).toBe(2);
    expect(seen(2)).toBe(ARCHIVE);
  });

  it('gives up after three attempts', () => {
    const { status, attempts, output } = run({ failures: 9 });
    expect(status).toBe(1);
    expect(attempts).toBe(3);
    expect(output).toContain('apt attempt 3 failed');
  });
});
