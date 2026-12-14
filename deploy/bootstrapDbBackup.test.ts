import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

const BOOTSTRAP = readFileSync(new URL('./bootstrap-db-backup.sh', import.meta.url), 'utf8');
const dirs: string[] = [];

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('B777: установка скриптов бэкапа', () => {
  it('сбой install в bootstrap не проглатывается и не оставляет обрезанный файл', () => {
    const fn = /install_if_changed\(\) \{[\s\S]*?\n\}/u.exec(BOOTSTRAP)?.[0] ?? '';
    const root = mkdtempSync(join(tmpdir(), 'openqareer-install-'));
    dirs.push(root);
    writeFileSync(join(root, 'new'), 'new');
    writeFileSync(join(root, 'target'), 'old');
    const program = `set -Eeuo pipefail
${fn}
install() { printf 'trunc' > "\${@: -1}"; return 1; }
install_if_changed "${root}/new" "${root}/target" 0644 || true
echo continued`;
    const run = spawnSync('bash', ['-c', program], { encoding: 'utf8' });
    expect(run.status).not.toBe(0);
    expect(run.stdout).not.toContain('continued');
    expect(readFileSync(join(root, 'target'), 'utf8')).toBe('old');
  });
});
