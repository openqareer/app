import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';

const SCRIPT = fileURLToPath(new URL('./ci-deploy-release.sh', import.meta.url));
const SHA = 'a'.repeat(40);
const OLD = 'b'.repeat(40);
const CHECKSUM = 'c'.repeat(64);
const BUSY = '1:openqareer-activate: another deploy or rollback is in progress';
const NO_ARCHIVE = '1:openqareer-activate: release archive is missing';

const dirs = [];
afterEach(() => dirs.splice(0).forEach((dir) => rmSync(dir, { recursive: true, force: true })));

/**
 * Builds a fake PATH with scp, ssh, curl and timeout. Each fake pops the next
 * line of its queue (the last line repeats): `<exit code>` or
 * `<exit code>:<output>`. For curl a line is the SHA the site answers with,
 * or FAIL when the request does not complete. `timeout` only records the limit.
 */
function setup({ scp = ['0'], ssh = ['0'], curl = [OLD], env = {} }) {
  const dir = mkdtempSync(join(tmpdir(), 'deploy-release-'));
  dirs.push(dir);
  const queue = (name, lines) => writeFileSync(join(dir, `q.${name}`), `${lines.join('\n')}\n`);
  const stub = (name, body) => {
    writeFileSync(join(dir, name), `#!/usr/bin/env bash\n${body}\n`);
    chmodSync(join(dir, name), 0o755);
  };
  const pop = (name) =>
    [
      `D="${dir}"`,
      `n=$(( $(cat "$D/n.${name}" 2>/dev/null || echo 0) + 1 )); echo "$n" > "$D/n.${name}"`,
      `line="$(sed -n "\${n}p" "$D/q.${name}")"; [ -n "$line" ] || line="$(tail -n 1 "$D/q.${name}")"`,
      `echo "${name} $*" >> "$D/calls"`,
    ].join('\n');
  queue('scp', scp);
  queue('ssh', ssh);
  queue('curl', curl);
  const fake = (name) =>
    stub(
      name,
      `${pop(name)}\nrc="\${line%%:*}"; msg="\${line#*:}"; [ "$msg" = "$line" ] || echo "$msg"\nexit "$rc"`,
    );
  fake('scp');
  fake('ssh');
  stub('curl', `${pop('curl')}\n[ "$line" = FAIL ] && exit 22\nprintf '%s' "$line"`);
  stub(
    'timeout',
    [
      `echo "timeout $*" >> "${dir}/calls"`,
      'while [[ "${1:-}" == -* ]]; do [ "$1" = -k ] && shift; shift; done',
      `echo "$1" >> "${dir}/limits"; shift`,
      'exec "$@"',
    ].join('\n'),
  );
  stub('sleep', `echo "sleep $*" >> "${dir}/calls"`);
  const fullEnv = {
    ...process.env,
    PATH: `${dir}:${process.env.PATH}`,
    HOME: dir,
    GITHUB_SHA: SHA,
    CHECKSUM,
    DEPLOY_HOST: 'host.example',
    DEPLOY_USER: 'deploy',
    DEPLOY_ARCHIVE: join(dir, 'archive.tar.gz'),
    DEPLOY_RETRY_PAUSE: '0',
    DEPLOY_POLL_SECONDS: '0',
    DEPLOY_LOCK_WAIT: '0',
    ...env,
  };
  const calls = () =>
    existsSync(join(dir, 'calls')) ? readFileSync(join(dir, 'calls'), 'utf8') : '';
  const count = (name) =>
    calls()
      .split('\n')
      .filter((l) => l.startsWith(`${name} `)).length;
  const limits = () =>
    existsSync(join(dir, 'limits'))
      ? readFileSync(join(dir, 'limits'), 'utf8').split('\n').filter(Boolean).map(Number)
      : [];
  return { dir, env: fullEnv, calls, count, limits, stub };
}

function run(options) {
  const ctx = setup(options);
  const result = spawnSync('bash', [SCRIPT], { encoding: 'utf8', env: ctx.env });
  return { ...ctx, status: result.status, output: result.stdout + result.stderr };
}

const errorLines = (output) => output.split('\n').filter((line) => line.startsWith('::error::'));

describe('ci-deploy-release.sh (B865)', () => {
  it('uploads once and activates once', () => {
    const r = run({});
    expect(r.status).toBe(0);
    expect(r.count('scp')).toBe(1);
    expect(r.count('ssh')).toBe(1);
    expect(errorLines(r.output)).toEqual([]);
  });

  it('every ssh and scp call has a connect timeout, keepalive and batch mode', () => {
    const r = run({});
    const calls = r.calls();
    for (const name of ['scp', 'ssh']) {
      const line = calls.split('\n').find((l) => l.startsWith(`${name} `));
      expect(line).toContain('BatchMode=yes');
      expect(line).toContain('ConnectTimeout=');
      expect(line).toContain('ServerAliveInterval=');
      expect(line).toContain('ServerAliveCountMax=');
    }
  });

  it('a hung upload is cut by the outer timeout and the next attempt succeeds', () => {
    const r = run({ scp: ['124', '0'] });
    expect(r.status).toBe(0);
    expect(r.count('scp')).toBe(2);
    expect(r.count('ssh')).toBe(1);
    expect(r.output).toContain('upload attempt 1 failed');
  });

  it('three failed uploads end red with one line: release, step and what production runs', () => {
    const r = run({ scp: ['124'], curl: [OLD] });
    expect(r.status).toBe(1);
    expect(r.count('scp')).toBe(3);
    expect(r.count('ssh')).toBe(0);
    const errors = errorLines(r.output);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain(`release=${SHA}`);
    expect(errors[0]).toContain('step=upload');
    expect(errors[0]).toContain(`prod_serving=${OLD}`);
  });

  it('a dropped ssh is always followed by another activation, even when /health already shows the release', () => {
    // openqareer-activate switches traffic before it restarts the workers and
    // removes the archive: the new SHA on /health does not prove it finished.
    const r = run({ ssh: ['255', '0'], curl: [SHA] });
    expect(r.status).toBe(0);
    expect(r.count('ssh')).toBe(2);
    expect(r.count('scp')).toBe(1);
  });

  it('a dropped ssh is finished only by "archive is missing" together with the release on /health', () => {
    const r = run({ ssh: ['255', NO_ARCHIVE], curl: [SHA] });
    expect(r.status).toBe(0);
    expect(r.count('ssh')).toBe(2);
    expect(r.count('scp')).toBe(1);
    expect(r.output).toContain('already finished');
  });

  it('a hung activation (timeout) is repeated like a drop', () => {
    const r = run({ ssh: ['124', NO_ARCHIVE], curl: [SHA] });
    expect(r.status).toBe(0);
    expect(r.count('ssh')).toBe(2);
  });

  it('an activation still running on the host is waited for and then repeated, not accepted by /health', () => {
    const r = run({
      ssh: ['255', BUSY, BUSY, '0'],
      curl: [SHA],
      env: { DEPLOY_LOCK_WAIT: '5' },
    });
    expect(r.status).toBe(0);
    expect(r.count('ssh')).toBe(4);
    expect(r.count('scp')).toBe(1);
  });

  it('a lock that is never released ends red even though /health shows the release', () => {
    const r = run({ ssh: [BUSY], curl: [SHA], env: { DEPLOY_LOCK_WAIT: '1' } });
    expect(r.status).toBe(1);
    const errors = errorLines(r.output);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('step=activate');
    expect(errors[0]).toContain('lock');
  });

  it('after a drop the archive that is gone is uploaded again when the release is not live', () => {
    const r = run({ ssh: ['255', NO_ARCHIVE, '0'], curl: [OLD] });
    expect(r.status).toBe(0);
    expect(r.count('scp')).toBe(2);
    expect(r.count('ssh')).toBe(3);
  });

  it('a refusal by the activation script is final and carries its message', () => {
    const r = run({ ssh: ['1:openqareer-activate: release checksum mismatch'] });
    expect(r.status).toBe(1);
    expect(r.count('ssh')).toBe(1);
    const errors = errorLines(r.output);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('step=activate');
    expect(errors[0]).toContain('release checksum mismatch');
  });

  it('three drops in a row end red even when /health shows the release', () => {
    const r = run({ ssh: ['255'], curl: [SHA] });
    expect(r.status).toBe(1);
    expect(r.count('ssh')).toBe(3);
    const errors = errorLines(r.output);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('step=activate');
    expect(errors[0]).toContain(`prod_serving=${SHA}`);
  });

  it('says so when production cannot be reached', () => {
    const r = run({ scp: ['124'], curl: ['FAIL'] });
    expect(r.status).toBe(1);
    expect(errorLines(r.output)[0]).toContain('prod_serving=unreachable');
  });

  it('no operation is allowed to run past the total budget', () => {
    const r = run({
      scp: ['124'],
      env: { DEPLOY_BUDGET_SECONDS: '40', DEPLOY_UPLOAD_TIMEOUT: '150' },
    });
    expect(r.limits().length).toBeGreaterThan(0);
    expect(Math.max(...r.limits())).toBeLessThanOrEqual(40);
  });

  it('with no time left it ends red at once', () => {
    const r = run({ env: { DEPLOY_BUDGET_SECONDS: '0' } });
    expect(r.status).toBe(1);
    expect(r.count('scp')).toBe(0);
    expect(errorLines(r.output)[0]).toContain('reason=out of time');
  });

  it('a cancel from outside says so and is not reported as a hang', async () => {
    const ctx = setup({});
    ctx.stub('scp', 'sleep 30');
    // the sleep fake above would end at once: use the real one for this stub
    ctx.stub('sleep', 'exec /bin/sleep "$@"');
    const child = spawn('bash', [SCRIPT], { env: ctx.env });
    let output = '';
    child.stdout.on('data', (chunk) => (output += chunk));
    child.stderr.on('data', (chunk) => (output += chunk));
    await new Promise((resolve) => setTimeout(resolve, 700));
    child.kill('SIGTERM');
    const code = await new Promise((resolve) => child.on('close', resolve));
    expect(code).toBe(143);
    expect(output).toContain('interrupted from outside');
    expect(output).toContain('step=upload');
  });
});
