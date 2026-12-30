import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { packPayload, poolPayload, registerPoolText, rowPayload } from './poolText';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const directory = mkdtempSync(join(tmpdir(), 'oq-pool-text-'));
afterAll(() => rmSync(directory, { recursive: true, force: true }));

const LONG = 'Ведём продукт, считаем юнит-экономику и растим команду. '.repeat(40);
const RECORD = {
  id: 'ats-x-acme:1',
  title: 'Product Lead',
  description: LONG,
  fullDescription: LONG,
};

describe('сжатые описания пула (B878)', () => {
  it('запись с пакетом читается тем же JSON, в payload описания пустые', () => {
    const packed = packPayload(JSON.stringify(RECORD));
    expect(packed.textPack!.byteLength).toBeLessThan(Buffer.byteLength(LONG));
    expect(JSON.parse(packed.payload)).toEqual({ ...RECORD, description: '', fullDescription: '' });
    expect(JSON.parse(rowPayload(packed))).toEqual(RECORD);
  });

  it('короткое описание не сжимается, старая строка читается как есть', () => {
    const short = JSON.stringify({ id: '1', description: 'Коротко' });
    expect(packPayload(short)).toEqual({ payload: short, textPack: null });
    expect(rowPayload({ payload: short, textPack: null })).toBe(short);
  });

  it('непустое описание в payload новее пакета; испорченный пакет не прячет запись', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { textPack } = packPayload(JSON.stringify(RECORD));
    const newer = JSON.stringify({ ...RECORD, description: 'Новое', fullDescription: '' });
    expect(JSON.parse(rowPayload({ payload: newer, textPack }))).toMatchObject({
      description: 'Новое',
      fullDescription: LONG,
    });
    expect(rowPayload({ payload: newer, textPack: new Uint8Array([1, 2, 3]) })).toBe(newer);
    expect(JSON.parse(String(warn.mock.calls[0]?.[0]))).toMatchObject({
      event: 'vacancy-pool-text-pack-broken',
      vacancyId: RECORD.id,
      count: 1,
    });
    expect(warn.mock.calls[0]?.[0]).not.toContain('Новое');
    rowPayload({ payload: newer, textPack: new Uint8Array([1, 2, 3]) });
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it('json_extract видит описание и в сжатой, и в обычной строке', () => {
    const databasePath = join(directory, 'sql.sqlite');
    new SqliteVacancyPoolStore({ databasePath }).close();
    const database = new DatabaseSync(databasePath);
    registerPoolText(database);
    const packed = packPayload(JSON.stringify(RECORD));
    const insert = database.prepare(
      `INSERT INTO vacancy_pool (id, source_id, published_at, stored_at, payload)
       VALUES (?, 's', 'p', 't', ?)`,
    );
    const pack = database.prepare('INSERT INTO vacancy_pool_text (id, pack) VALUES (?, ?)');
    insert.run('packed', packed.payload);
    pack.run('packed', packed.textPack);
    insert.run('plain', JSON.stringify(RECORD));
    const rows = database
      .prepare(
        `SELECT json_extract(${poolPayload('p')}, '$.fullDescription') AS text
           FROM vacancy_pool p ORDER BY id`,
      )
      .all();
    const count = database.prepare('SELECT count(*) AS n FROM vacancy_pool_text');
    database
      .prepare("UPDATE vacancy_pool SET payload = json_set(payload, '$.company', 'Acme')")
      .run();
    const afterRename = count.get();
    database.prepare("DELETE FROM vacancy_pool WHERE id = 'packed'").run();
    const afterDelete = count.get();
    database.close();
    expect(rows).toEqual([{ text: LONG }, { text: LONG }]);
    expect([afterRename, afterDelete]).toEqual([{ n: 1 }, { n: 0 }]);
  });
});

describe('пул пишет описания сжатыми (B878)', () => {
  const vacancy = {
    ...RECORD,
    company: 'Acme',
    url: 'https://example.com/1',
    publishedAt: new Date().toISOString(),
    status: 'active' as const,
    provenance: { sourceId: 'ats-x-acme' },
  } as unknown as Parameters<SqliteVacancyPoolStore['mergeSourceSlice']>[1][number];

  it('приём кладёт текст в пакет, чтение отдаёт его целиком', () => {
    const databasePath = join(directory, 'write.sqlite');
    const store = new SqliteVacancyPoolStore({ databasePath });
    store.mergeSourceSlice('ats-x-acme', [vacancy]);
    const read = store.getVacancy(vacancy.id);
    store.close();
    const database = new DatabaseSync(databasePath, { readOnly: true });
    const row = database
      .prepare(
        `SELECT p.payload, octet_length(t.pack) AS packed
           FROM vacancy_pool p JOIN vacancy_pool_text t ON t.id = p.id`,
      )
      .get() as { payload: string; packed: number };
    database.close();
    expect(row.packed).toBeGreaterThan(0);
    expect(JSON.parse(row.payload)).toMatchObject({ description: '', fullDescription: '' });
    expect(read).toMatchObject({ description: LONG, fullDescription: LONG });
  });
});

/** Где пул читают в обход `poolPayload`/`rowPayload`, описание приходит пустым. */
describe('нет чтения описаний пула в обход распаковки (B878)', () => {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const sources = readdirSync(root, { recursive: true, encoding: 'utf8' })
    .filter((path) => path.endsWith('.ts') && !/\.test\.|Harness|TestDb/.test(path))
    .map((path) => ({ path: relative('.', path), code: readFileSync(join(root, path), 'utf8') }));

  /** Чтение через `poolPayload` и длина записи описаний не теряют. */
  const safe = /\$\{poolPayload\([^)]*\)\} AS payload|octet_length\(payload\)/g;
  const offenders = (pattern: RegExp) =>
    sources
      .filter(({ code }) => pattern.test(code.replace(safe, 'record')))
      .map(({ path }) => path);

  it('json_extract по описаниям берёт запись только через poolPayload', () => {
    expect(
      offenders(/json_extract\(\s*(?:\w+\.)?payload\s*,\s*'\$\.(?:full)?[dD]escription'/),
    ).toEqual([]);
  });

  it('SELECT payload из vacancy_pool идёт вместе с пакетом', () => {
    const bare =
      /SELECT(?:(?!SELECT|FROM|poolTextPack)[^`'"])*?\b(?:p\.)?payload\b(?![^`'"]*poolTextPack)(?:(?!SELECT)[^`'"])*?(?:FROM|JOIN)\s+vacancy_pool\b(?!_)/;
    // Пережатие берёт только записи без пакета: их payload полный. Чистка снятых пишет карточку
    // без описания (`cardRecord`), распаковывать его незачем.
    expect(offenders(bare)).toEqual(['vacancies/expiredPurge.ts', 'vacancies/poolRepack.ts']);
  });

  it('кто пишет payload пула, ведёт и пакет', () => {
    // Смена названия компании не трогает описания: пакет остаётся верным.
    const keepsTexts = ['companyDirectory/curation/renameApply.ts'];
    const writers = sources.filter(({ code }) =>
      /(?:UPDATE|INSERT INTO) vacancy_pool\b(?!_)[^`'"]*\bpayload\b/.test(code),
    );
    const forgetful = writers.filter(({ code }) => !code.includes('poolTextWriter'));
    expect(forgetful.map(({ path }) => path).filter((path) => !keepsTexts.includes(path))).toEqual(
      [],
    );
    expect(writers.length).toBeGreaterThan(1);
  });
});
