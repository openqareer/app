import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { UNKNOWN_PUBLISHED_AT } from './jsonVacancyRecord';
import { createReadingDayCursor, ReadingDayLog, type ReadingDayLine } from './readingDay';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

/** B886: общая очередь опроса по давности, включается флагом. */
const NOW = Date.parse('2026-12-22T14:00:00Z');
const DAY_MS = 24 * 60 * 60_000;
const TICK_MS = 5 * 60_000;

type Reading = UnifiedVacancy[] | { vacancies: UnifiedVacancy[]; partial: boolean };

function source(id: string, over: Partial<VacancySourceConfig> = {}): VacancySourceConfig {
  return {
    id,
    name: id,
    type: 'json_api',
    enabled: true,
    targetUrl: `https://${encodeURIComponent(id)}.example/jobs`,
    refreshIntervalMinutes: 180,
    itemsFoundTotal: 0,
    itemsActiveTotal: 0,
    channelTier: 1,
    ...over,
  };
}

const readAt = (daysAgo: number): Partial<VacancySourceConfig> => ({
  lastSyncAt: new Date(NOW - daysAgo * DAY_MS).toISOString(),
  itemsActiveTotal: 1,
});

function vacancy(sourceId: string, externalId: string, publishedAt?: string): UnifiedVacancy {
  const url = `https://jobs.example/${sourceId}/${externalId}`;
  const now = new Date().toISOString();
  return {
    id: `${sourceId}-${externalId}`,
    fingerprint: `${sourceId}-${externalId}`,
    title: `Инженер ${externalId}`,
    company: 'Acme',
    description: 'Описание',
    requiredSkills: [],
    url,
    provenance: { sourceType: 'json_api', sourceId, sourceUrl: url, externalId, observedAt: now },
    publishedAt: publishedAt ?? now,
    status: 'active',
  };
}

const vacancies = (sourceId: string, from: number, to: number): UnifiedVacancy[] =>
  Array.from({ length: to - from }, (_, i) => vacancy(sourceId, String(from + i)));

const pools: SqliteVacancyPoolStore[] = [];
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
});
afterEach(() => {
  vi.useRealTimers();
  for (const pool of pools.splice(0)) pool.close();
});

function setUp(
  sources: VacancySourceConfig[],
  read: (source: VacancySourceConfig) => Reading,
  sourceQueue = true,
) {
  const pool = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
  pools.push(pool);
  const polled: string[] = [];
  const lines: ReadingDayLine[] = [];
  const engine = new MultiSourceVacancyEngine({
    sources,
    pool,
    sourceQueue,
    recluster: { mode: 'keyed', batchSize: 50 },
    readingDay: new ReadingDayLog(createReadingDayCursor(new DatabaseSync(':memory:')), (line) =>
      lines.push(line),
    ),
    fetcher: async (polledSource) => {
      polled.push(polledSource.id);
      return read(polledSource);
    },
  });
  /** `meanwhile` — что случилось с площадками, пока такт ещё выбирает. */
  const tick = async (nowMs = NOW, meanwhile?: () => void): Promise<string[]> => {
    vi.setSystemTime(nowMs);
    polled.length = 0;
    const wave = engine.syncDue(nowMs);
    meanwhile?.();
    await wave;
    return [...polled];
  };
  const openIds = (id: string) =>
    pool.loadSourceLinks(id).map((link) => link.id.slice(id.length + 1));
  return { engine, pool, tick, lines, openIds };
}

describe('B886 · второй канал компании в общей очереди', () => {
  const first = Array.from({ length: 300 }, (_, i) => source(`first-${i}`, readAt(2)));
  const second = Array.from({ length: 40 }, (_, i) =>
    source(`second-${i}`, { ...readAt(9), channelTier: 2 }),
  );

  it('давно не читанные доски второго канала идут раньше свежих первых', async () => {
    const polled = await setUp([...first, ...second], () => []).tick();
    expect(polled.filter((id) => id.startsWith('second-'))).toHaveLength(40);
    expect(polled).toHaveLength(288);
  });

  it('без флага второму каналу достаются только места волны', async () => {
    const polled = await setUp([...first, ...second], () => [], false).tick();
    expect(polled.filter((id) => id.startsWith('second-'))).toHaveLength(12);
  });

  it('агрегаторы остаются в своей волне', async () => {
    const third = Array.from({ length: 20 }, (_, i) => source(`third-${i}`, { channelTier: 3 }));
    const polled = await setUp([...first, ...third], () => []).tick();
    expect(polled.filter((id) => id.startsWith('third-'))).toHaveLength(12);
  });
});

describe('B761 · список площадок поменялся посреди выбора', () => {
  it('удалённая и выключенная не спрашиваются, добавленная ждёт следующего такта', async () => {
    const boards = ['gone', 'off', 'stays'].map((id) => source(id, readAt(2)));
    const { engine, tick } = setUp(boards, () => []);
    const polled = await tick(NOW, () => {
      engine.removeSource('gone');
      engine.toggleSource('off', false);
      engine.addOrUpdateSource(source('new', readAt(9)));
    });
    expect(polled).toEqual(['stays']);
    expect(await tick(NOW + TICK_MS)).toEqual(['new']);
  });
});

describe('B886 · доска без дат и доска со старыми датами читаются по сроку', () => {
  it.each([UNKNOWN_PUBLISHED_AT, new Date(NOW - 400 * DAY_MS).toISOString()])(
    'публикация %s',
    async (publishedAt) => {
      const boards = Array.from({ length: 20 }, (_, i) => source(`board-${i}`));
      const read = (board: VacancySourceConfig) => [vacancy(board.id, '1', publishedAt)];
      const queue = setUp(boards, read);
      await queue.tick();
      expect(await queue.tick(NOW + DAY_MS)).toHaveLength(20);

      const before = setUp(boards, read, false);
      await before.tick();
      expect(await before.tick(NOW + DAY_MS)).toHaveLength(0);
      expect(await before.tick(NOW + 8 * DAY_MS)).toHaveLength(1);
    },
  );
});

describe('B886 · отказ площадки', () => {
  // Доску с 403 планировщик повторяет позже, чем с 429, поэтому сразу после паузы повторов нет.
  it.each([
    ['429', 2],
    ['403', 0],
  ])('%s: пауза 15 минут, потом прежние места', async (status, retries) => {
    const boards = Array.from({ length: 60 }, (_, i) =>
      source(`join-${i}`, { ...readAt(9), targetUrl: `https://join.com/companies/${i}` }),
    );
    let refuses = false;
    const { tick } = setUp(boards, () => {
      if (refuses) throw new Error(`vacancy_source_unreachable: ${status}`);
      return [];
    });
    expect(await tick()).toHaveLength(10);
    refuses = true;
    expect(await tick(NOW + TICK_MS)).toHaveLength(10);
    refuses = false;
    expect(await tick(NOW + 2 * TICK_MS)).toHaveLength(0);
    // Восемь по очереди и повторы упавших; через сутки снова десять и три.
    expect(await tick(NOW + 5 * TICK_MS)).toHaveLength(8 + retries);
    expect(await tick(NOW + DAY_MS + 2 * TICK_MS)).toHaveLength(10 + 3);
  });
});

describe('B886 · старый список подтверждает новая доска', () => {
  const OLD = 'src-fh-oracle-acme-fa-ocs-oraclecloud-com-cx-1';
  const BOARD = 'ats-oracle-acme.fa.ocs.oraclecloud.com/CX_1';
  const old = source(OLD, { ...readAt(14), channelTier: 2 });
  const board = source(BOARD, { ...readAt(9), channelTier: 1 });

  function withOldRows(count: number, read: () => Reading, sourceQueue = true) {
    const queue = setUp([old, board], read, sourceQueue);
    vi.setSystemTime(NOW - 14 * DAY_MS);
    queue.pool.replaceSourceSlice(OLD, vacancies(OLD, 0, count).map(onSite));
    return queue;
  }

  /** Настоящий адрес Oracle: по выдуманному спросить нечем, и «никого не снимает» было бы пустым. */
  function onSite(row: UnifiedVacancy): UnifiedVacancy {
    const number = row.id.slice(row.provenance.sourceId.length + 1);
    const url = `https://acme.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1/job/${number}`;
    return { ...row, url, provenance: { ...row.provenance, sourceUrl: url } };
  }

  const queued = (pool: SqliteVacancyPoolStore) =>
    (
      pool
        .transactionDatabase()
        .prepare('SELECT count(*) AS n FROM vacancy_absent_queue')
        .get() as {
        n: number;
      }
    ).n;

  it('сам не читается: показанные подтверждены, остальные сняты', async () => {
    const queue = withOldRows(4, () => vacancies(BOARD, 1, 9).map(onSite));
    expect(await queue.tick()).toEqual([BOARD]);
    // Пропавшая ждёт ответа площадки: по одному списку доски она не снимается.
    expect(queue.openIds(OLD)).toEqual(['0', '1', '2', '3']);
    const engine = queue.engine as unknown as {
      workdayDetailFetch: unknown;
      confirmAbsentCards(pool: unknown): void;
    };
    engine.workdayDetailFetch = async (address: string) => {
      const ids = /Id=%22([^"]+?)%22/.exec(address)![1]!.split('%2C');
      const items = ids.filter((id) => id !== '0').map((Id) => ({ Id }));
      return { status: 200, payload: { items, hasMore: false } };
    };
    engine.confirmAbsentCards(queue.pool);
    await vi.waitFor(() => expect(queue.openIds(OLD)).toEqual(['1', '2', '3']));
    expect(queue.pool.loadUnseenLinks([OLD], NOW, 10)).toEqual([]);
    expect(queue.engine.getSource(OLD)?.lastSyncAt).toBe(new Date(NOW).toISOString());
    expect(queue.lines[0]!.platforms).toMatchObject({
      fh_oracle: { confirmed: 3, closed: 0 },
      ats_oracle: { added: 8, confirmed: 0, closed: 0 },
    });
  });

  it('старая дата публикации подтверждению не мешает', async () => {
    const aged = new Date(NOW - 90 * DAY_MS).toISOString();
    const queue = withOldRows(2, () => ({ vacancies: [vacancy(BOARD, '1', aged)], partial: true }));
    await queue.tick();
    expect(queue.pool.loadUnseenLinks([OLD], NOW, 10).map(({ id }) => id)).toEqual([`${OLD}-0`]);
  });

  it.each([
    ['частичное', 4, () => ({ vacancies: vacancies(BOARD, 1, 3), partial: true })],
    ['пустое', 4, () => []],
    ['похудевшее вдвое', 5, () => vacancies(BOARD, 0, 2)],
  ] as [string, number, () => Reading][])('%s чтение никого не снимает', async (_, count, read) => {
    const queue = withOldRows(count, () => {
      const reading = read();
      return Array.isArray(reading)
        ? reading.map(onSite)
        : { ...reading, vacancies: reading.vacancies.map(onSite) };
    });
    await queue.tick();
    expect(queue.openIds(OLD)).toHaveLength(count);
    expect(queued(queue.pool)).toBe(0);
  });

  it('доска не читается — старый список идёт в очередь сам', async () => {
    const queue = withOldRows(4, () => {
      throw new Error('vacancy_source_unreachable: 500');
    });
    expect(await queue.tick()).toEqual([BOARD]);
    expect(await queue.tick(NOW + TICK_MS)).toContain(OLD);
  });

  it('без флага оба источника читаются как раньше', async () => {
    const queue = withOldRows(4, () => vacancies(BOARD, 1, 3), false);
    expect((await queue.tick()).sort()).toEqual([BOARD, OLD]);
    expect(queue.lines[0]!.platforms.fh_oracle).toMatchObject({ confirmed: 0 });
  });
});

describe('B886 · журнал чтения', () => {
  it('различает подтверждённые, новые, снятые и показанные при закрытых у нас', async () => {
    let shown = ['1', '2', '3'];
    const queue = setUp([source('board')], () => shown.map((id) => vacancy('board', id)));
    await queue.tick();
    queue.pool.markExpired(['board-2'], new Date(NOW).toISOString());
    shown = ['1', '2', '4', '5'];
    await queue.tick(NOW + DAY_MS / 4);

    expect(queue.lines.at(-1)!.total).toEqual({
      readings: 2,
      confirmed: 1,
      added: 5,
      returned: 0,
      closed: 1,
      shownClosed: 1,
    });
  });

  it('вычищенная вакансия, которую работодатель открыл заново, считается возвращённой', async () => {
    const reopened = vacancy('board', '1', new Date(NOW - DAY_MS).toISOString());
    const queue = setUp([source('board')], () => [reopened, vacancy('board', '2')]);
    (queue.pool as unknown as { database: DatabaseSync }).database
      .prepare(
        'INSERT INTO vacancy_pool_gone (id, expired_at, first_seen_ms, record) VALUES (?, ?, ?, ?)',
      )
      .run('board-1', new Date(NOW - 30 * DAY_MS).toISOString(), NOW - 60 * DAY_MS, '{}');
    await queue.tick();

    expect(queue.lines.at(-1)!.total).toMatchObject({ returned: 1, added: 1, confirmed: 0 });
  });
});
