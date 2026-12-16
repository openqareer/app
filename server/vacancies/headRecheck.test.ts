import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { createHeadRecheck } from './headRecheck';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';

const SOURCE = 'ats-pinpoint-acme';
const OLD = '2026-12-01T00:00:00.000Z';
const NOW = Date.parse('2026-12-21T00:00:00Z');
const dirs: string[] = [];

afterEach(() => dirs.splice(0).forEach((dir) => rmSync(dir, { recursive: true, force: true })));

function setup() {
  const dir = mkdtempSync(join(tmpdir(), 'oq-head-'));
  dirs.push(dir);
  const databasePath = join(dir, 'pool.db');
  const store = new SqliteVacancyPoolStore({ databasePath });
  const ids = [1, 2, 3].map((n) => `${SOURCE}:${n}`);
  store.replaceSourceSlice(
    SOURCE,
    ids.map((id) => ({
      id,
      title: id,
      company: 'Acme',
      publishedAt: '2026-11-20T00:00:00.000Z',
      url: `https://example.com/${id.at(-1)}`,
      provenance: { sourceId: SOURCE, externalId: id, observedAt: '2026-11-20T00:00:00.000Z' },
    })) as unknown as UnifiedVacancy[],
  );
  store.markExpired(ids, OLD);
  const database = new DatabaseSync(databasePath);
  const reopened: string[] = [];
  const deps = {
    // третьей в ленте нет; вторая в ленте, но страница отвечает 404
    readBoard: async () => new Set(ids.slice(0, 2)),
    probe: async (url: string) => ({ status: url.endsWith('/1') ? 200 : 404 }),
    reopen: (open: readonly string[]) => void reopened.push(...open),
    now: () => NOW,
  };
  const dates = () =>
    database.prepare('SELECT expired_at AS at FROM vacancy_pool ORDER BY id').all() as {
      at: string;
    }[];
  return { database, deps, reopened, dates, ids };
}

describe('B878 recheck of vacancies buried by a lying HEAD', () => {
  it('counts without writing', async () => {
    const { database, deps, reopened, dates } = setup();
    const recheck = createHeadRecheck(database, 'count', deps);
    await recheck.step();
    expect(await recheck.step()).toMatchObject({
      passFinished: true,
      boards: 1,
      open: 1,
      closed: 2,
    });
    expect(reopened).toEqual([]);
    expect(dates().every((row) => row.at === OLD)).toBe(true);
  });

  it('reopens the open one and restamps the closed ones', async () => {
    const { database, deps, reopened, dates, ids } = setup();
    await createHeadRecheck(database, 'on', deps).step();
    expect(reopened).toEqual([ids[0]]);
    expect(dates().map((row) => row.at)).toEqual([
      OLD,
      new Date(NOW).toISOString(),
      new Date(NOW).toISOString(),
    ]);
  });

  it('leaves a board it could not read', async () => {
    const { database, deps, dates } = setup();
    const recheck = createHeadRecheck(database, 'on', {
      ...deps,
      readBoard: async () => undefined,
    });
    await recheck.step();
    expect(await recheck.step()).toMatchObject({ unreadBoards: 1, passFinished: true });
    expect(dates().every((row) => row.at === OLD)).toBe(true);
  });
});
