import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { lookupCity } from './cityLookup';
import { updateGeoipDatabase } from './geoipUpdate';
import { buildMmdb, cityRecord } from './mmdbTestBuilder';

const NOW = new Date('2026-12-08T10:00:00.000Z');
const log = { info: vi.fn(), error: vi.fn() };
let directory = '';
let path = '';

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'openqareer-geoip-update-'));
  path = join(directory, 'geoip', 'dbip-city-lite.mmdb');
});
afterEach(() => rmSync(directory, { recursive: true, force: true }));

const database = (city: string) =>
  gzipSync(buildMmdb([{ network: '8.8.8.0', prefix: 24, data: cityRecord({ en: city }) }]));

function server(editions: Record<string, Buffer>) {
  return vi.fn(async (url: string | URL | Request) => {
    const month = /(\d{4}-\d{2})\.mmdb\.gz$/u.exec(String(url))?.[1] ?? '';
    const body = editions[month];
    return body ? new Response(new Uint8Array(body)) : new Response('', { status: 404 });
  });
}

const run = (fetch: typeof globalThis.fetch, now = NOW) =>
  updateGeoipDatabase({ path, fetch, now, log });

describe('B843: monthly DB-IP City Lite download', () => {
  it('downloads the current month and asks nothing more until the next one', async () => {
    const fetch = server({ '2026-12': database('December') });
    await expect(run(fetch)).resolves.toBe('updated');
    expect(String(fetch.mock.calls[0]![0])).toBe(
      'https://download.db-ip.com/free/dbip-city-lite-2026-12.mmdb.gz',
    );
    expect(lookupCity(path, '8.8.8.8')).toBe('December');
    await expect(run(fetch)).resolves.toBe('current');
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('takes the previous month on 404 and does not download it twice', async () => {
    const fetch = server({ '2025-12': database('Old') });
    const january = new Date('2026-01-01T00:00:00.000Z');
    await expect(run(fetch, january)).resolves.toBe('updated');
    expect(lookupCity(path, '8.8.8.8')).toBe('Old');
    await expect(run(fetch, january)).resolves.toBe('current');
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it.each([
    ['network failure', async () => Promise.reject(new Error('offline'))],
    ['server error', async () => new Response('', { status: 500 })],
    ['not gzip', async () => new Response('plain')],
    ['not a database', async () => new Response(new Uint8Array(gzipSync('junk')))],
  ])('keeps the old database on %s', async (_name, broken) => {
    await run(server({ '2026-11': database('Kept') }), new Date('2026-11-05T00:00:00.000Z'));
    const before = readFileSync(path);
    await expect(run(broken as typeof globalThis.fetch)).resolves.toBe('failed');
    expect(readFileSync(path).equals(before)).toBe(true);
    expect(readdirSync(dirname(path)).filter((name) => name.endsWith('.part'))).toEqual([]);
  });

  it('does not throw when there is nothing to download at all', async () => {
    await expect(run(server({}))).resolves.toBe('failed');
    expect(existsSync(path)).toBe(false);
  });
});
