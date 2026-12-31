import { spawnSync } from 'node:child_process';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';

// B1013: письма кандидатов лежат вне openqareer.db и копируются отдельным архивом.
const SCRIPT = new URL('./openqareer-db-backup', import.meta.url).pathname;
const DRILL = new URL('./openqareer-db-restore-drill', import.meta.url).pathname;
const LIB = new URL('.', import.meta.url).pathname;
const hasZstd = spawnSync('zstd', ['--version']).status === 0;
const dirs: string[] = [];

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/** S3 — папка, шифрование проходное: проверяется путь данных, а не чужие программы. */
const STUBS: Record<string, string> = {
  ionice: 'while [[ "$1" == -* ]]; do shift; done; exec "$@"',
  age: 'if [[ "$1" == -d ]]; then exec cat "${@:4}"; fi; exec cat',
  // Папки выпусков на машине теста нет.
  readlink: 'echo /srv/openqareer/releases/test',
  stat: 'if [[ "$1" == -c ]]; then wc -c < "$3" | tr -d " "; else exec /usr/bin/stat "$@"; fi',
  rclone: `
remote="$FAKE_REMOTE"; sub="$1"; shift
at() { printf '%s/%s' "$remote" "\${1#oqs3:}"; }
case "$sub" in
  rcat) path="$(at "\${!#}")"; mkdir -p "$(dirname "$path")"; cat > "$path" ;;
  cat) cat "$(at "$1")" ;;
  lsjson) path="$(at "$1")"; [[ -f "$path" ]] || exit 3; printf '[{"Size":%s}]\\n' "$(wc -c < "$path" | tr -d ' ')" ;;
  lsf) cd "$(at "\${!#}")" && find . -type f | sed 's|^\\./||' ;;
  copyto) if [[ "$1" == oqs3:* ]]; then cp "$(at "$1")" "$2"; else cp "$1" "$(at "$2")"; fi ;;
  deletefile) rm -f "$(at "$1")" ;;
  backend) ;;
  *) exit 2 ;;
esac`,
};

function sandbox(settings: readonly string[]) {
  const root = mkdtempSync(join(tmpdir(), 'openqareer-b1013-'));
  dirs.push(root);
  const [work, remote, bin] = ['work', 'remote', 'bin'].map((name) => join(root, name));
  for (const dir of [work, remote, bin]) mkdirSync(dir);
  for (const [name, body] of Object.entries(STUBS)) {
    writeFileSync(join(bin, name), `#!/usr/bin/env bash\n${body}\n`);
    chmodSync(join(bin, name), 0o755);
  }
  const mailDb = join(root, 'candidate-mail.db');
  const appEnv = join(root, 'app.env');
  writeFileSync(appEnv, settings.map((line) => `${line.replace('MAIL_DB', mailDb)}\n`).join(''));
  const env = {
    ...process.env,
    PATH: `${bin}:${process.env.PATH}`,
    OPENQAREER_BACKUP_DIR: work,
    OPENQAREER_BACKUP_LIB: LIB,
    OPENQAREER_APP_ENV: appEnv,
    OPENQAREER_BACKUP_ENV: appEnv,
    OPENQAREER_DRILL_DIR: work,
    OPENQAREER_LIB: LIB,
    OPENQAREER_NODE: process.execPath,
    OPENQAREER_BACKUP_BUCKET: 'bkt',
    CLOUDRU_PROJECT_ID: 'test',
    CLOUDRU_S3_KEY_ID: 'test',
    CLOUDRU_S3_KEY_SECRET: 'test',
    FAKE_REMOTE: remote,
  };
  const backup = (before = '') =>
    spawnSync(
      'bash',
      ['-c', `source "${SCRIPT}"\ntelegram() { echo "$*" >> "${root}/tg.log"; }\nweb_stall_since() { echo 0; }\nsleep() { command sleep 0.2; }\n${before}\nrun_mail`],
      { encoding: 'utf8', env },
    );
  const drill = () => spawnSync('bash', [DRILL, 'mail'], { encoding: 'utf8', env, input: 'AGE-SECRET-KEY-TEST\n' });
  const telegram = () => (existsSync(join(root, 'tg.log')) ? readFileSync(join(root, 'tg.log'), 'utf8') : '');
  const objects = () => readdirSync(remote, { recursive: true, encoding: 'utf8' }).filter((name) => /\.(age|json)$/u.test(name));
  return { root, work, mailDb, backup, drill, telegram, objects };
}

/** Открытое соединение: последние письма лежат в WAL, как у работающего сервера. */
function openMail(path: string): DatabaseSync {
  const db = new DatabaseSync(path);
  db.exec('PRAGMA journal_mode = WAL; CREATE TABLE letters (id TEXT PRIMARY KEY, content BLOB)');
  for (const id of ['a', 'b', 'c']) db.prepare('INSERT INTO letters VALUES (?, ?)').run(id, Buffer.from([0, 255, 7]));
  return db;
}

const ON = ['OPENQAREER_MAIL_DATABASE_PATH=MAIL_DB', 'OPENQAREER_CANDIDATE_MAIL=on'];

describe.skipIf(!hasZstd)('B1013: копия писем', () => {
  it('база с WAL и исходники уходят одним архивом, учебное восстановление их находит', () => {
    const box = sandbox(ON);
    const live = openMail(box.mailDb);
    const raw = join(box.root, 'candidate-mail-raw');
    mkdirSync(raw);
    writeFileSync(join(raw, 'a.bin'), Buffer.from([1, 0, 2]));
    writeFileSync(join(raw, 'b.bin'), 'x'.repeat(300_000));

    const run = box.backup();
    expect(run.status, run.stdout + run.stderr).toBe(0);
    expect(box.objects()).toHaveLength(2);
    expect(readdirSync(box.work).filter((name) => /mail|sum/u.test(name))).toEqual([]);

    const drill = box.drill();
    expect(drill.status, drill.stderr).toBe(0);
    expect(drill.stdout).toContain('mail raw files: 2');
    expect(drill.stdout).toContain('"result":{"check":"ok","tables":{"letters":3}}');
    live.close();
  }, 30_000);

  it('исходников ещё нет — архив из одной базы', () => {
    const box = sandbox(ON);
    openMail(box.mailDb).close();
    expect(box.backup().status).toBe(0);
    expect(box.drill().stdout).toContain('mail raw files: 0');
  }, 30_000);

  it('исходник удалён во время чтения — копия удаётся; другой сбой tar — нет', () => {
    const fails = (code: number) => `tar() { command tar "$@"; return ${code}; }`;
    const gone = sandbox(ON);
    openMail(gone.mailDb).close();
    expect(gone.backup(fails(1)).status).toBe(0);

    const broken = sandbox(ON);
    openMail(broken.mailDb).close();
    expect(broken.backup(fails(2)).status).toBe(1);
    expect(broken.telegram()).toContain('копия писем — не удался');
    expect(broken.objects()).toEqual([]);
  }, 30_000);
});

describe('B1013: когда писем нет', () => {
  it.each([
    ['путь не задан', []],
    ['путь задан, почта выключена, файла нет', [ON[0]]],
  ])('%s: шаг молча пропускается', (_name, settings) => {
    const box = sandbox(settings);
    const run = box.backup();
    expect(run.status, run.stderr).toBe(0);
    expect(run.stdout + box.telegram()).toBe('');
    expect(box.objects()).toEqual([]);
  });

  it('почта включена, а файла нет — сообщение владельцу', () => {
    const box = sandbox(ON);
    expect(box.backup().status).toBe(1);
    expect(box.telegram()).toContain('базы писем');
  });
});
