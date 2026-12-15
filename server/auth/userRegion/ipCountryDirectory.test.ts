import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync, utimesSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { afterEach, describe, expect, it } from 'vitest';
import { IpCountryDirectory, ipCountryDownloadUrl } from './ipCountryDirectory';

const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});
const cacheDir = () => {
  const dir = mkdtempSync(join(tmpdir(), 'oq-ipcountry-'));
  dirs.push(dir);
  return dir;
};
const NOW = Date.parse('2026-12-15T12:00:00Z');
const OPTIONS = { minRecords: 1, minRuRanges: 1 };
const gz = (csv: string) => gzipSync(Buffer.from(csv));
const response = (body: Buffer | string, status = 200) => new Response(body as BodyInit, { status });
const RU_CSV = '5.255.255.0,5.255.255.255,RU\n81.2.69.0,81.2.69.255,GB\n';
const DE_CSV = '5.255.255.0,5.255.255.255,DE\n';

describe('адрес файла', () => {
  it('текущий месяц в формате гггг-мм', () => {
    expect(ipCountryDownloadUrl(new Date('2026-12-15T00:00:00Z'))).toBe('https://download.db-ip.com/free/dbip-country-lite-2026-12.csv.gz');
    expect(ipCountryDownloadUrl(new Date('2027-01-02T00:00:00Z'), -1)).toBe('https://download.db-ip.com/free/dbip-country-lite-2026-12.csv.gz');
  });
});

describe('IpCountryDirectory', () => {
  it('нет файла: признак отсутствует, без исключений', async () => {
    const directory = new IpCountryDirectory({ cacheDir: cacheDir(), ...OPTIONS });
    expect(await directory.loadFromDisk()).toBe(false);
    expect(directory.lookup('5.255.255.1')).toBeNull();
  });

  it('читает кэш с диска', async () => {
    const dir = cacheDir();
    writeFileSync(join(dir, 'dbip-country-lite.csv.gz'), gz(RU_CSV));
    const directory = new IpCountryDirectory({ cacheDir: dir, ...OPTIONS });
    expect(await directory.loadFromDisk()).toBe(true);
    expect(directory.lookup('5.255.255.1')).toBe('RU');
  });

  it('битый кэш не принимается и не ломает работу', async () => {
    const dir = cacheDir();
    writeFileSync(join(dir, 'dbip-country-lite.csv.gz'), 'not gzip at all');
    const directory = new IpCountryDirectory({ cacheDir: dir, ...OPTIONS });
    expect(await directory.loadFromDisk()).toBe(false);
    expect(directory.lookup('5.255.255.1')).toBeNull();
  });

  it('загрузка: скачивает, проверяет, пишет кэш и заменяет таблицу; запроса пользователя сеть не ждёт', async () => {
    const dir = cacheDir();
    const urls: string[] = [];
    const directory = new IpCountryDirectory({
      cacheDir: dir,
      ...OPTIONS,
      now: () => NOW,
      fetchImpl: async (url) => (urls.push(String(url)), response(gz(RU_CSV))),
    });
    expect(directory.lookup('5.255.255.1')).toBeNull();
    expect(await directory.refresh()).toBe('updated');
    expect(urls).toEqual(['https://download.db-ip.com/free/dbip-country-lite-2026-12.csv.gz']);
    expect(directory.lookup('5.255.255.1')).toBe('RU');
    expect(existsSync(join(dir, 'dbip-country-lite.csv.gz'))).toBe(true);
  });

  it('свежий кэш (моложе 25 дней) не скачивается заново', async () => {
    const dir = cacheDir();
    const file = join(dir, 'dbip-country-lite.csv.gz');
    writeFileSync(file, gz(RU_CSV));
    utimesSync(file, new Date(NOW - 3 * 86_400_000), new Date(NOW - 3 * 86_400_000));
    let calls = 0;
    const directory = new IpCountryDirectory({ cacheDir: dir, ...OPTIONS, now: () => NOW, fetchImpl: async () => (calls += 1, response(gz(DE_CSV))) });
    await directory.loadFromDisk();
    expect(await directory.refresh()).toBe('fresh');
    expect(calls).toBe(0);
  });

  it('сбой сети, 404 и битый файл оставляют прежнюю таблицу и прежний файл', async () => {
    const dir = cacheDir();
    const file = join(dir, 'dbip-country-lite.csv.gz');
    writeFileSync(file, gz(RU_CSV));
    utimesSync(file, new Date(NOW - 40 * 86_400_000), new Date(NOW - 40 * 86_400_000));
    const before = readFileSync(file);
    for (const fetchImpl of [
      async () => { throw new Error('network down'); },
      async () => response('nope', 404),
      async () => response(gz('<html>error</html>')),
      async () => response(Buffer.from('not gzip')),
    ]) {
      const directory = new IpCountryDirectory({ cacheDir: dir, ...OPTIONS, now: () => NOW, fetchImpl });
      await directory.loadFromDisk();
      expect(await directory.refresh()).toBe('failed');
      expect(directory.lookup('5.255.255.1')).toBe('RU');
      expect(readFileSync(file).equals(before)).toBe(true);
    }
  });

  it('если файла текущего месяца ещё нет (404), берёт прошлый', async () => {
    const urls: string[] = [];
    const directory = new IpCountryDirectory({
      cacheDir: cacheDir(),
      ...OPTIONS,
      now: () => Date.parse('2027-01-01T03:00:00Z'),
      fetchImpl: async (url) => {
        urls.push(String(url));
        return urls.length === 1 ? response('missing', 404) : response(gz(RU_CSV));
      },
    });
    expect(await directory.refresh()).toBe('updated');
    expect(urls.map((url) => url.slice(-14))).toEqual(['2027-01.csv.gz', '2026-12.csv.gz']);
  });

  it('отказ пишет причину и число строк, без содержимого файла', async () => {
    const entries: Array<Record<string, unknown>> = [];
    const log = { info: () => undefined, warn: (d: Record<string, unknown>) => void entries.push(d) };
    const directory = new IpCountryDirectory({
      cacheDir: cacheDir(), minRecords: 100, minRuRanges: 1, now: () => NOW, log,
      fetchImpl: async () => response(gz(RU_CSV)),
    });
    expect(await directory.refresh()).toBe('failed');
    expect(entries).toEqual([{ reason: 'too-few-records', rows: 2, records: 2, ruRanges: 1, badLines: 0 }]);
    const notGzip = new IpCountryDirectory({ cacheDir: cacheDir(), ...OPTIONS, now: () => NOW, log, fetchImpl: async () => response('x') });
    await notGzip.refresh();
    expect(entries[1]).toMatchObject({ reason: 'not-gzip' });
    const missing = new IpCountryDirectory({ cacheDir: cacheDir(), ...OPTIONS, now: () => NOW, log, fetchImpl: async () => response('', 503) });
    await missing.refresh();
    expect(entries.some((e) => e.reason === 'http-status' && e.status === 503)).toBe(true);
  });

  it('в журнал попадают только названия событий, адресов нет', async () => {
    const lines: string[] = [];
    const log = { info: (d: object, m: string) => lines.push(JSON.stringify(d) + m), warn: (d: object, m: string) => lines.push(JSON.stringify(d) + m) };
    const directory = new IpCountryDirectory({
      cacheDir: cacheDir(), ...OPTIONS, now: () => NOW, log,
      fetchImpl: async () => response(gz(RU_CSV)),
    });
    await directory.refresh();
    directory.lookup('5.255.255.1');
    expect(lines.join('\n')).not.toMatch(/5\.255|81\.2/u);
  });
});
