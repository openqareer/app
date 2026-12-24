import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { FeedClient } from '../freehire/feedClient';
import { buildJsonVacancy } from '../jsonVacancyRecord';
import { MemoryVacancyPoolStore } from '../memoryVacancyPoolStore';
import { SqliteVacancyPoolStore } from '../sqliteVacancyPoolStore';
import { memoryCursorStore } from './cursorStore';
import { DEFAULT_LIMITS, readPortion, type PlatformPlan } from './partitionReader';

const HOUR = 60 * 60_000;
const DAY = 24 * HOUR;
const SOURCE = 'src-fh-jobtech';
let directory: string;

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'platform-removal-'));
});
afterEach(() => rmSync(directory, { recursive: true, force: true }));

const card = (sourceId: string, id: string, observedAt: string, publishedAt = observedAt) =>
  buildJsonVacancy({
    sourceId,
    context: { observedAt, sourceName: 'Test' },
    externalId: id,
    title: `Engineer ${id}`,
    company: 'Acme',
    isRemote: false,
    description: 'Text',
    skills: [],
    url: `https://example.com/${sourceId}/${id}`,
    publishedAt,
  });

describe('снятие по двум обходам', () => {
  /** Обход площадки из десяти записей за два опроса; время карточек раньше часов читателя. */
  function walker(pool: SqliteVacancyPoolStore) {
    const present = new Set(Array.from({ length: 10 }, (_, i) => `v${i}`));
    const plan: PlatformPlan<'all', string> = {
      roots: () => ['all'],
      maxPages: 10,
      pageDelayMs: 0,
      idOf: (item) => item,
      async readPage(_client, _part, page) {
        const all = [...present];
        const items = all.slice(page * 5, page * 5 + 5);
        return { items, total: all.length, more: page * 5 + 5 < all.length };
      },
      build: async (item, env) => card(SOURCE, item, env.context.observedAt),
    };
    const store = memoryCursorStore();
    let clock = Date.parse('2026-12-24T00:00:00.000Z');
    const poll = async () => {
      clock += HOUR;
      const observedAt = new Date(clock).toISOString();
      clock += 3_000;
      const portion = await readPortion({
        plan,
        store,
        client: { pause: async () => {} } as unknown as FeedClient,
        context: { observedAt, sourceName: 'Test' },
        sourceId: SOURCE,
        limits: { ...DEFAULT_LIMITS, maxItems: 5 },
        now: () => clock,
      });
      pool.mergeSourceSlice(SOURCE, [...portion.vacancies], portion.dropObservedBefore);
    };
    const walk = async () => {
      await poll();
      await poll();
    };
    return { present, walk };
  }

  it('запись первой порции: пропущена в одном обходе — остаётся, в двух — снимается', async () => {
    const pool = new SqliteVacancyPoolStore({ databasePath: join(directory, 'pool.sqlite') });
    const { present, walk } = walker(pool);
    await walk();
    expect(pool.countSourceSlice(SOURCE).total).toBe(10);
    present.delete('v0');
    await walk();
    expect(pool.countSourceSlice(SOURCE).total).toBe(10);
    await walk();
    expect(pool.countSourceSlice(SOURCE).total).toBe(9);
    pool.close();
  });
});

describe('уборка по возрасту не трогает площадку с обходом (флаг выключен)', () => {
  const seen = new Date(Date.now() - 45 * DAY).toISOString();
  const published = new Date(Date.now() - 200 * DAY).toISOString();
  const oldest = new Date(Date.now() - 30 * DAY).toISOString();
  const sources = [SOURCE, 'src-fh-jobbankca', 'src-fh-greenhouse-acme'];

  it.each([
    ['sqlite', () => new SqliteVacancyPoolStore({ databasePath: join(directory, 'aged.sqlite') })],
    ['memory', () => new MemoryVacancyPoolStore()],
  ])('%s: JobTech остаётся, прочие снимаются как прежде', (_name, open) => {
    const pool = open();
    for (const sourceId of sources) {
      pool.mergeSourceSlice(sourceId, [card(sourceId, '1', seen, published)]);
    }
    pool.prune(sources, oldest);
    expect(sources.map((sourceId) => pool.countSourceSlice(sourceId).total)).toEqual([1, 0, 0]);
  });
});
