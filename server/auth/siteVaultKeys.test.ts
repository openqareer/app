/* eslint-disable max-lines-per-function -- один набор случаев на обе базы */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { closePgLite, closePgTestPools, freshPgPool } from './postgres/pgTestPool';
import { PostgresSiteVaultKeyRows } from './postgres/postgresSiteVaultKeyRows';
import { SiteVaultKeyStore, VAULTS_MAX, VAULTS_PER_DAY } from './siteVaultKeys';
import { SqliteSiteVaultKeyRows } from './sqliteSiteVaultKeyRows';

type Sql = (sql: string) => Promise<readonly Record<string, unknown>[]>;
interface Harness { readonly keys: SiteVaultKeyStore; readonly sql: Sql }

const KEY = Buffer.alloc(32, 7);
const NOW = new Date('2027-01-05T10:00:00.000Z');
const cleanup: (() => void | Promise<void>)[] = [];
const hours = (count: number): Date => new Date(NOW.getTime() + count * 60 * 60_000);

async function fill(sql: Sql): Promise<void> {
  for (const [id, candidate] of [['u1', 'c1'], ['u2', 'c2']]) {
    await sql(`INSERT INTO candidates (id, token_hash, data_class, locale, created_at, updated_at) VALUES ('${candidate}', '${candidate}', 'synthetic', 'ru-RU', 'n', 'n')`);
    await sql(`INSERT INTO users (id, username, role, password_salt, password_hash, candidate_id, is_test, created_at, updated_at)
      VALUES ('${id}', '${id}', 'candidate', 's', 'h', '${candidate}', 1, 'n', 'n')`);
  }
  await addSession(sql, 'app', 'u1', 'mac-1');
  await addSession(sql, 'browser', 'u1', 'browser-1');
  await addSession(sql, 'other-mac', 'u1', 'mac-2');
  await addSession(sql, 'stranger', 'u2', 'mac-1');
}

const addSession = (sql: Sql, token: string, user: string, device: string | null, admin: string | null = null) =>
  sql(`INSERT INTO sessions (token_hash, user_id, expires_at, created_at, last_seen_at, device_id_hash, impersonated_by)
    VALUES ('${token}', '${user}', '2027-02-01', 'n', 'n', ${device ? `'${device}'` : 'NULL'}, ${admin ? `'${admin}'` : 'NULL'})`);

async function sqlite(): Promise<Harness> {
  const directory = mkdtempSync(join(tmpdir(), 'openqareer-vault-'));
  const databasePath = join(directory, 'app.db');
  const database = new DatabaseSync(databasePath);
  database.exec(`PRAGMA journal_mode = WAL;
    CREATE TABLE candidates (id TEXT PRIMARY KEY, token_hash TEXT, data_class TEXT, locale TEXT, created_at TEXT, updated_at TEXT);
    CREATE TABLE users (id TEXT PRIMARY KEY, username TEXT, role TEXT, password_salt TEXT, password_hash TEXT,
      candidate_id TEXT REFERENCES candidates(id) ON DELETE CASCADE, is_test INTEGER, created_at TEXT, updated_at TEXT);
    CREATE TABLE sessions (token_hash TEXT PRIMARY KEY, user_id TEXT REFERENCES users(id) ON DELETE CASCADE, expires_at TEXT,
      created_at TEXT, last_seen_at TEXT, device_id_hash TEXT, impersonated_by TEXT);`);
  const keys = new SiteVaultKeyStore(new SqliteSiteVaultKeyRows(databasePath), KEY);
  cleanup.push(async () => {
    await keys.close();
    database.close();
    rmSync(directory, { recursive: true, force: true });
  });
  return { keys, sql: async (sql) => database.prepare(sql).all() };
}

async function postgres(): Promise<Harness> {
  const pool = await freshPgPool();
  return { keys: new SiteVaultKeyStore(new PostgresSiteVaultKeyRows(pool), KEY), sql: (sql) => pool.query(sql) };
}

afterEach(async () => {
  for (const close of cleanup.splice(0)) await close();
  await closePgTestPools();
});
afterAll(closePgLite);

describe.each([['SQLite', sqlite], ['PostgreSQL', postgres]] as const)('ключи паролей площадок, %s', (_name, open) => {
  const start = async () => {
    const harness = await open();
    await fill(harness.sql);
    return harness;
  };
  const keyOf = async (keys: SiteVaultKeyStore, request: ReturnType<typeof vault>, now: Date) => {
    const found = await keys.find(request, now);
    return found.state === 'found' ? found.key : null;
  };
  const vault = (vaultId: string, tokenHash = 'app', userId = 'u1') => ({ userId, vaultId, tokenHash });

  it('создание и возврат раздельны: неизвестному номеру ключ не выдаётся и не заводится', async () => {
    const { keys, sql } = await start();
    expect(await keyOf(keys, vault('v1'), NOW)).toBeNull();
    expect(await sql('SELECT * FROM site_vault_keys')).toEqual([]);
    const key = await keys.create(vault('v1'), NOW);
    expect(Buffer.from(key!, 'base64url')).toHaveLength(32);
    expect(await keyOf(keys, vault('v1'), NOW)).toBe(key);
    expect(await keys.create(vault('v2'), NOW)).not.toBe(key);
    expect(JSON.stringify(await sql('SELECT * FROM site_vault_keys'))).not.toContain(key);
  }, 60_000);

  it('одновременные запросы получают один ключ', async () => {
    const { keys, sql } = await start();
    const answers = await Promise.all(Array.from({ length: 5 }, () => keys.create(vault('v1'), NOW)));
    expect(new Set(answers).size).toBe(1);
    expect(answers[0]).not.toBeNull();
    expect(await sql('SELECT * FROM site_vault_keys')).toHaveLength(1);
  });

  it('чужой номер, чужая сессия и вход «от имени» ключа не дают', async () => {
    const { keys, sql } = await start();
    await keys.create(vault('v1'), NOW);
    expect(await keys.find(vault('v1', 'stranger', 'u2'), NOW)).toEqual({ state: 'other_account' });
    expect(await keys.find(vault('v9'), NOW)).toEqual({ state: 'missing' });
    await addSession(sql, 'admin', 'u1', null, 'boss');
    expect(await keys.create(vault('v2', 'admin'), NOW)).toBeNull();
    expect(await keys.create(vault('v2', 'stranger', 'u1'), NOW)).toBeNull();
    await keys.forgetThisDevice('admin');
    await keys.forgetOtherDevices('admin');
    expect(await keyOf(keys, vault('v1'), NOW)).not.toBeNull();
  });

  it('истёкшая сессия и повторный вход на том же устройстве ключ сохраняют', async () => {
    const { keys, sql } = await start();
    const key = await keys.create(vault('v1'), NOW);
    await sql("DELETE FROM sessions WHERE user_id = 'u1'");
    expect(await sql('SELECT * FROM site_vault_keys')).toHaveLength(1);
    await addSession(sql, 'app-again', 'u1', 'mac-1');
    expect(await keyOf(keys, vault('v1', 'app-again'), NOW)).toBe(key);
  });

  it('выход в браузере ключ приложения не трогает, выход в приложении стирает', async () => {
    const { keys } = await start();
    await keys.create(vault('v1'), NOW);
    await keys.create(vault('v2', 'other-mac'), NOW);
    await keys.forgetThisDevice('browser');
    expect(await keyOf(keys, vault('v1'), NOW)).not.toBeNull();
    await keys.forgetThisDevice('app');
    expect(await keyOf(keys, vault('v1'), NOW)).toBeNull();
    expect(await keyOf(keys, vault('v2', 'other-mac'), NOW)).not.toBeNull();
  });

  it('вход без номера устройства: выход стирает ключ этой сессии', async () => {
    const { keys, sql } = await start();
    await addSession(sql, 'plain', 'u1', null);
    await keys.create(vault('v1', 'plain'), NOW);
    await keys.forgetThisDevice('app');
    expect(await sql('SELECT * FROM site_vault_keys')).toHaveLength(1);
    await keys.forgetThisDevice('plain');
    expect(await sql('SELECT * FROM site_vault_keys')).toEqual([]);
  });

  it('«выйти на других» оставляет ключ этого устройства и стирает остальные, даже без живой сессии', async () => {
    const { keys, sql } = await start();
    await keys.create(vault('v1'), NOW);
    await keys.create(vault('v2', 'other-mac'), NOW);
    await keys.create(vault('v3', 'stranger', 'u2'), NOW);
    await sql("DELETE FROM sessions WHERE token_hash = 'other-mac'");
    await keys.forgetOtherDevices('app');
    expect((await sql('SELECT vault_id FROM site_vault_keys ORDER BY vault_id')).map((row) => row.vault_id)).toEqual(['v1', 'v3']);
  });

  it('отзыв одного устройства стирает только его ключ, своё устройство так не отозвать', async () => {
    const { keys, sql } = await start();
    const long = (letter: string) => letter.repeat(64);
    await addSession(sql, long('a'), 'u1', 'mac-3');
    await keys.create(vault('v1'), NOW);
    await keys.create(vault('v2', long('a')), NOW);
    await keys.forgetDevice(long('a'), long('a').slice(0, 16));
    await keys.forgetDevice('stranger', long('a').slice(0, 16));
    expect(await sql('SELECT * FROM site_vault_keys')).toHaveLength(2);
    await keys.forgetDevice('browser', long('a').slice(0, 16));
    expect((await sql('SELECT vault_id FROM site_vault_keys')).map((row) => row.vault_id)).toEqual(['v1']);
  });

  it('удаление кабинета и удаление пользователя стирают только его ключи', async () => {
    const { keys, sql } = await start();
    await keys.create(vault('v1'), NOW);
    await keys.create(vault('v2', 'stranger', 'u2'), NOW);
    await keys.forgetCandidate('c1');
    expect((await sql('SELECT vault_id FROM site_vault_keys')).map((row) => row.vault_id)).toEqual(['v2']);
    await sql("DELETE FROM users WHERE id = 'u2'").catch(() => sql("DELETE FROM candidates WHERE id = 'c2'"));
    expect(await sql('SELECT * FROM site_vault_keys')).toEqual([]);
  });

  it('предел: за сутки не больше трёх, всего десять; одиннадцатому уступает самое давно не открытое', async () => {
    const { keys } = await start();
    for (let index = 0; index < VAULTS_PER_DAY; index += 1) await keys.create(vault(`v${index}`), hours(index / 10));
    expect(await keys.create(vault('new'), hours(1))).toBeNull();
    expect(await keys.create(vault('v2'), hours(1))).not.toBeNull();
    for (let index = VAULTS_PER_DAY; index < VAULTS_MAX; index += 1) await keys.create(vault(`v${index}`), hours(index * 25));
    expect(await keyOf(keys, vault('v0'), hours(300))).not.toBeNull();
    expect(await keys.create(vault('new', 'gone'), hours(301))).toBeNull();
    expect(await keyOf(keys, vault('v1'), hours(300))).not.toBeNull();
    await keys.find(vault('v0'), hours(300.5));
    for (let index = 2; index < VAULTS_MAX; index += 1) await keys.find(vault(`v${index}`), hours(300.5));
    expect(await keys.create(vault('new'), hours(301))).not.toBeNull();
    expect(await keyOf(keys, vault('v0'), hours(302))).not.toBeNull();
    expect(await keyOf(keys, vault('v1'), hours(302))).toBeNull();
  });
});
