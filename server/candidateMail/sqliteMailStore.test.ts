import { spawn } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MailSeal } from './mailSeal';
import type { NewLetter } from './mailStore';
import { SqliteMailStore, type SqliteMailLimits } from './sqliteMailStore';

const T0 = new Date('2027-01-02T10:00:00.000Z');
const HOUR = 60 * 60_000;
const seal = new MailSeal(Buffer.alloc(32, 5));

let directory: string;
let path: string;
let stores: SqliteMailStore[];
const open = (limits: Partial<SqliteMailLimits> = {}) => {
  const store = new SqliteMailStore(path, seal, { minFreeBytes: 0, ...limits });
  stores.push(store);
  return store;
};
const box = (store: SqliteMailStore, candidateId = 'c1') =>
  store.openMailbox({ candidateId, personalEmail: `${candidateId}@example.com`, language: 'ru', displayName: null }, T0);
const letter = (rawHash: string, changes: Partial<NewLetter> = {}): NewLetter => ({
  candidateId: 'c1', rawHash, kind: 'letter', verified: true, accountId: null,
  content: { fromAddress: null, fromName: '', replyTo: null, subject: rawHash, text: 'секретный текст', attachments: [] },
  raw: Buffer.from(`исходник ${rawHash}`), receivedAt: T0, forward: 'none', forwardAfter: T0, ...changes,
});
/** Это имя ищет ночная копия писем. */
const rawDirectory = () => join(dirname(path), 'candidate-mail-raw');
const rawFiles = () => (existsSync(rawDirectory()) ? readdirSync(rawDirectory()) : []);

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'openqareer-mail-'));
  path = join(directory, 'candidate-mail.db');
  stores = [];
});
afterEach(async () => {
  await Promise.all(stores.map((store) => store.close()));
  rmSync(directory, { recursive: true, force: true });
});

describe('файлы писем', () => {
  it('база и исходники доступны только серверу, содержимое зашифровано', async () => {
    const store = open();
    await box(store);
    await store.saveLetter(letter('a', { forward: 'full' }), [], T0);
    const mode = (target: string) => statSync(target).mode & 0o777;
    expect([mode(path), mode(`${path}-wal`), mode(rawDirectory()), mode(join(rawDirectory(), rawFiles()[0]))]).toEqual([0o600, 0o600, 0o700, 0o600]);
    const stored = Buffer.concat([path, `${path}-wal`, join(rawDirectory(), rawFiles()[0])].map((file) => readFileSync(file)));
    for (const open of ['секретный', 'исходник', 'c1@example.com', '@openqareer.com']) expect(stored.includes(open)).toBe(false);
    expect((await store.takeForwards(T0, T0, 1))[0].raw?.toString()).toBe('исходник a');
  });

  it('исходник стёрт после пересылки, удаления письма и повтора', async () => {
    const store = open();
    await box(store);
    await store.saveLetter(letter('a', { forward: 'full' }), [], T0);
    expect(await store.saveLetter(letter('a', { forward: 'full' }), [], T0)).toBe('duplicate');
    expect(rawFiles()).toHaveLength(1);
    await store.finishForward((await store.takeForwards(T0, T0, 1))[0], true);
    expect(rawFiles()).toEqual([]);
    await store.saveLetter(letter('b'), [], T0);
    const [shown] = await store.letters('c1');
    await store.deleteLetter('c1', shown.id, T0);
    await store.deleteLetter('c1', (await store.letters('c1'))[0].id, T0);
    expect(rawFiles()).toEqual([]);
  });

  it('файлы без строки стираются через час, свежие и нужные остаются', async () => {
    const store = open();
    await box(store);
    await store.saveLetter(letter('a'), [], T0);
    const [kept] = rawFiles();
    for (const [name, age] of [['old', 2 * HOUR], ['old.tmp', 2 * HOUR], ['fresh', HOUR / 2], [kept, 2 * HOUR]] as const) {
      const file = join(rawDirectory(), name);
      if (name !== kept) writeFileSync(file, 'x');
      utimesSync(file, new Date(T0.getTime() - age), new Date(T0.getTime() - age));
    }
    await store.expire(T0);
    expect(rawFiles().sort()).toEqual(['fresh', kept].sort());
  });

  it('удаление кабинета стирает и файлы; не вышло — строки остались, повтор доводит до конца', async () => {
    const store = open();
    await box(store);
    await store.saveLetter(letter('a'), [], T0);
    chmodSync(rawDirectory(), 0o500);
    await expect(store.purge('c1')).rejects.toThrow();
    expect(await store.letters('c1')).toHaveLength(1);
    chmodSync(rawDirectory(), 0o700);
    await store.purge('c1');
    expect([rawFiles(), await store.mailbox('c1'), await store.letters('c1')]).toEqual([[], null, []]);
  });

  it('письмо в уже удалённый ящик не оставляет файла', async () => {
    const store = open();
    await expect(store.saveLetter(letter('a'), [], T0)).rejects.toThrow('FOREIGN KEY');
    expect(rawFiles()).toEqual([]);
  });
});

describe('место на сервере', () => {
  it('общий предел один на все ящики, и часть его ждёт только писем для пересылки', async () => {
    const store = open({ sharedBytes: 60, totalBytes: 100 });
    await box(store);
    await box(store, 'c2');
    expect(await store.saveLetter(letter('a'), [], T0)).toBe('stored');
    expect(await store.saveLetter(letter('b', { candidateId: 'c2' }), [], T0)).toBe('stored_text');
    expect(await store.saveLetter(letter('c', { candidateId: 'c2', forward: 'full' }), [], T0)).toBe('stored');
    expect(await store.saveLetter(letter('d', { candidateId: 'c2', forward: 'full' }), [], T0)).toBe('full');
    expect((await store.letters('c2')).map((item) => item.subject).sort()).toEqual(['b', 'c']);
    expect(rawFiles()).toHaveLength(2);
  });

  it('проход уборки и подсчёт места не перечитывают тексты всех писем', async () => {
    const store = open();
    await box(store);
    await store.expire(T0);
    const database = new DatabaseSync(path, { readOnly: true });
    const plan = (sql: string) => database.prepare(`EXPLAIN QUERY PLAN ${sql}`).all().map((row) => String(row.detail)).join();
    expect(plan('DELETE FROM candidate_mail_letters WHERE received_at <= 1')).toContain('candidate_mail_letters_age');
    expect(plan('SELECT raw_file FROM candidate_mail_letters WHERE raw_file IS NOT NULL AND (stored_at <= 1 OR received_at <= 1)')).toContain('COVERING INDEX candidate_mail_letters_raw');
    expect(plan('SELECT raw_file FROM candidate_mail_letters WHERE raw_file IS NOT NULL')).toContain('COVERING INDEX');
    database.close();
  });

  it('место кончилось, пока писался файл: лишнего файла нет', async () => {
    const freeBytes = vi.fn(() => 0).mockReturnValueOnce(10);
    const store = open({ minFreeBytes: 10, freeBytes });
    await box(store);
    expect(await store.saveLetter(letter('a', { forward: 'full' }), [], T0)).toBe('full');
    expect(freeBytes).toHaveBeenCalledTimes(2);
    expect([rawFiles(), await store.letters('c1')]).toEqual([[], []]);
  });
});

/** Настоящие процессы: внутри одного синхронные записи никогда не пересекаются. */
const CHILD = `
const [, path, role, name, ids] = process.argv;
const { SqliteMailStore } = await import(${JSON.stringify(new URL('./sqliteMailStore.ts', import.meta.url).href)});
const { MailSeal } = await import(${JSON.stringify(new URL('./mailSeal.ts', import.meta.url).href)});
const store = new SqliteMailStore(path, new MailSeal(Buffer.alloc(32, 5)), { minFreeBytes: 0 });
const now = new Date(${T0.getTime()});
const later = new Date(now.getTime() + 300000);
await store.mailbox('c1');
// Каждый шаг оба процесса начинают вместе, по общей команде.
const together = () => new Promise((resolve) => {
  process.stdin.once('data', resolve);
  process.stdout.write('ready\\n');
});
const out = [];
if (role === 'forward') {
  for (;;) {
    await together();
    const [due] = await store.takeForwards(now, later, 1);
    if (!due) break;
    out.push(due.letterId);
  }
} else {
  for (const claimId of ids.split(',')) {
    await together();
    out.push(await store.saveLetter({
      candidateId: 'c1', rawHash: name + claimId, kind: 'access', verified: true, accountId: null,
      content: { fromAddress: null, fromName: '', replyTo: null, subject: '', text: '', attachments: [] },
      raw: Buffer.from(name + claimId), receivedAt: now, forward: 'none', forwardAfter: now,
    }, [{ claimId, state: 'found', senderDomain: 'ats.example', secret: { kind: 'code', value: name } }], now));
  }
}
await store.close();
process.stdout.write(JSON.stringify(out) + '\\n');
process.exit(0);
`;

async function inTwoProcesses(role: 'forward' | 'save', ids = ''): Promise<string[][]> {
  const children = ['one', 'two'].map((name) => {
    const child = spawn(process.execPath, ['--import', 'tsx', '--input-type=module', '-e', CHILD, path, role, name, ids], { stdio: ['pipe', 'pipe', 'pipe'] });
    let [stdout, stderr] = ['', ''];
    child.stdout.on('data', (chunk) => (stdout += chunk));
    child.stderr.on('data', (chunk) => (stderr += chunk));
    const ended = new Promise<string[]>((resolve, reject) => {
      child.once('close', (code) => (code === 0 ? resolve(JSON.parse(stdout.trim().split('\n').at(-1)!) as string[]) : reject(new Error(stderr))));
    });
    const steps = () => stdout.split('ready\n').length - 1;
    return { child, ended, steps, isOver: () => child.exitCode !== null };
  });
  const all = Promise.all(children.map(({ ended }) => ended));
  // Ошибку процесса показывает `all`; до него её никто не ждёт.
  all.catch(() => undefined);
  for (let step = 1; !children.some(({ isOver }) => isOver()); step += 1) {
    await vi.waitFor(() => expect(children.every(({ steps, isOver }) => steps() >= step || isOver())).toBe(true), { timeout: 50_000, interval: 2 });
    for (const { child, isOver } of children) if (!isOver()) child.stdin.write('go');
  }
  // Один закончил раньше: второму ждать больше некого.
  for (const { child } of children) child.stdin.end('go');
  return all;
}

describe('два процесса сервера', () => {
  it('одно письмо пересылает только один', async () => {
    const store = open();
    await box(store);
    for (let index = 0; index < 60; index += 1) await store.saveLetter(letter(`n${index}`, { forward: 'notice' }), [], T0);
    const [first, second] = await inTwoProcesses('forward');
    // Поровну: на каждом шаге письмо досталось обоим, и ни разу одно и то же.
    expect([first.length, second.length]).toEqual([30, 30]);
    expect(new Set([...first, ...second]).size).toBe(60);
  }, 60_000);

  it('два письма с кодом сразу не дают двух «найдено»', async () => {
    const store = open();
    await box(store);
    const ids: string[] = [];
    for (let index = 0; index < 20; index += 1) {
      const claim = { candidateId: 'c1', deviceHash: 'd', host: `h${index}.example`, company: 'x', platform: 'ukg_pro' };
      ids.push((await store.createClaim(claim, T0, new Date(T0.getTime() + HOUR))).id);
    }
    const outcomes = await inTwoProcesses('save', ids.join(','));
    expect(outcomes.flat()).toEqual(Array(40).fill('stored'));
    const claims = await store.claims('c1');
    expect(claims.map(({ state, secret }) => [state, secret])).toEqual(Array(20).fill(['conflict', null]));
  }, 60_000);
});
