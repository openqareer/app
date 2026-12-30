import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { isAgedBoard, type AgedBoardOptions } from './agedBoards';
import {
  emptySourceObservations,
  type ReadingCensus,
  type SourceHealth,
} from './sourceHealthVerdict';
import { MemoryVacancyPoolStore } from './memoryVacancyPoolStore';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';

const DAY = 86_400_000;
const OLD = '2025-01-10T00:00:00.000Z';
const START = Date.parse('2026-12-01T00:00:00.000Z');

function board(id: string, host = `${id}.example.org`) {
  return {
    id: `ats-greenhouse-${id}`,
    name: id,
    type: 'json_api' as const,
    enabled: true,
    targetUrl: `https://${host}/jobs`,
    refreshIntervalMinutes: 60,
    itemsFoundTotal: 0,
    itemsActiveTotal: 0,
  };
}

function job(sourceId: string, key: string): UnifiedVacancy {
  return {
    id: `${sourceId}:${key}`,
    fingerprint: `fp-${sourceId}-${key}`,
    title: `Engineer ${key}`,
    company: `Example ${sourceId}`,
    isRemote: false,
    description: 'Plan and run maintenance work on the site.',
    requiredSkills: [],
    url: `https://example.org/${sourceId}/${key}`,
    provenance: {
      sourceType: 'json_api',
      sourceId,
      sourceUrl: `https://example.org/${sourceId}/${key}`,
      observedAt: new Date().toISOString(),
    },
    publishedAt: OLD,
    status: 'active',
  };
}

/** Доски прочитаны один раз (все вакансии старые) и стоят на паузе по возрасту. */
async function stopped(ids: string[], options: AgedBoardOptions, host?: string) {
  const sources = ids.map((id) => board(id, host));
  const lists = new Map(sources.map(({ id }) => [id, ['a', 'b']]));
  const reads: string[] = [];
  const engine = new MultiSourceVacancyEngine({
    sources,
    pool: new MemoryVacancyPoolStore(),
    agedBoards: options,
    fetcher: async (source) => {
      reads.push(source.id);
      return lists.get(source.id)!.map((key) => job(source.id, key));
    },
  });
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(START);
  for (const { id } of sources) await engine.syncSource(id);
  reads.length = 0;
  const tick = async (day: number) => {
    reads.length = 0;
    vi.setSystemTime(START + day * DAY);
    await engine.syncDue(Date.now());
    return { reads: [...reads], aged: engine.getLastTickStats().aged };
  };
  const held = () =>
    engine
      .getVacancies()
      .items.map(({ id }) => id.split(':')[1])
      .sort();
  return { tick, held, lists, ids: sources.map(({ id }) => id) };
}

describe('B911: порция досок, остановленных по возрасту', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('читает порцию, снимает закрытое, берёт новое и дальше ведёт доску как обычную', async () => {
    const { tick, held, lists, ids } = await stopped(['one'], { perTick: 10 });
    lists.set(ids[0]!, ['a', 'c']);

    const first = await tick(8);
    expect(first.reads).toEqual(ids);
    expect(first.aged).toEqual({ left: 1, read: 1, removed: 1, added: 1, noRoom: 0 });
    expect(held()).toEqual(['a', 'c']);

    expect((await tick(9)).reads).toEqual([]);
    const weekLater = await tick(16);
    expect(weekLater.reads).toEqual(ids);
    expect(weekLater.aged).toMatchObject({ left: 0, read: 0 });
  });

  it('без места снимает закрытое, новое не берёт и оставляет доску в очереди', async () => {
    let room = false;
    const { tick, held, lists, ids } = await stopped(['one'], {
      perTick: 10,
      roomForNew: () => room,
    });
    lists.set(ids[0]!, ['a', 'c']);

    const first = await tick(8);
    expect(first.aged).toMatchObject({ read: 1, removed: 1, added: 0, noRoom: 1 });
    expect(held()).toEqual(['a']);
    expect((await tick(9)).reads).toEqual([]);

    room = true;
    const later = await tick(16);
    expect(later.aged).toMatchObject({ read: 1, added: 1, noRoom: 0 });
    expect(held()).toEqual(['a', 'c']);
  });

  it('доску, где новых больше 50, читает, но берёт с неё только снятие', async () => {
    let room = false;
    const { tick, held, lists, ids } = await stopped(['big'], {
      perTick: 10,
      roomForNew: () => room,
    });
    const many = Array.from({ length: 53 }, (_, n) => `new-${n}`);
    lists.set(ids[0]!, ['a', 'b', ...many]);
    await tick(8);
    expect(held()).toEqual(['a', 'b']);

    // Место есть, но список больше нашего на 53: доска читается, новые ждут.
    room = true;
    lists.set(ids[0]!, ['a', ...many]);
    const read = await tick(16);
    expect(read.reads).toEqual(ids);
    expect(read.aged).toMatchObject({ read: 1, removed: 1, added: 0, noRoom: 53 });
    expect(held()).toEqual(['a']);
  });

  it('берёт не больше предела, а на один узел — не больше обычного', async () => {
    const many = Array.from({ length: 30 }, (_, i) => `b${i}`);
    const spread = await stopped(many, { perTick: 10 });
    expect((await spread.tick(8)).reads).toHaveLength(10);

    vi.useRealTimers();
    const single = await stopped(many, { perTick: 10 }, 'one-host.example.org');
    expect((await single.tick(8)).reads.length).toBeLessThan(10);
  });

  it('не возвращает доски, где открытые вакансии прячут из списка', () => {
    const paused = { liveness: { pausedBecause: 'no_fresh_vacancies' } } as SourceHealth;
    const seen = {
      ...emptySourceObservations(),
      census: { total: 2, fresherThan180Days: 0 } as ReadingCensus,
    };

    expect(isAgedBoard('ats-greenhouse-one', paused, seen)).toBe(true);
    for (const id of ['ats-teamtailor-one', 'src-fh-teamtailor-one', 'ats-factorial-one']) {
      expect(isAgedBoard(id, paused, seen)).toBe(false);
    }
  });

  it('выключенная порция оставляет прежнюю перепроверку по одной', async () => {
    const { tick } = await stopped(['one', 'two', 'three'], { perTick: 0 });

    const result = await tick(8);

    expect(result.reads).toHaveLength(1);
    expect(result.aged).toBeUndefined();
  });
});
