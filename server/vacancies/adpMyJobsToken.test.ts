import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import { UNKNOWN_PUBLISHED_AT } from './jsonVacancyRecord';
import { removalGroup } from './listRemovalLimit';
import { MemoryVacancyPoolStore } from './memoryVacancyPoolStore';
import { buildMultiSourceFetcher } from './multiSourceFetcher';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

vi.mock('../connectors/publicHost', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../connectors/publicHost')>()),
  resolvesPublic: async () => true,
}));

const source = (board: string): VacancySourceConfig => ({
  id: `ats-adpmyjobs-${board}`,
  name: board,
  type: 'json_api',
  enabled: true,
  targetUrl: `https://myjobs.adp.com/${board}`,
  refreshIntervalMinutes: 60,
  itemsFoundTotal: 0,
  itemsActiveTotal: 0,
});

const ids = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => String(from + i));

interface Site {
  /** Всё по организации — отдаётся без ключа. */
  org: string[];
  /** Опубликованное на этом сайте — отдаётся с ключом. */
  boards: Record<string, string[]>;
  token?: boolean;
  /** Номер страницы списка, на которой площадка обрывается пустым ответом. */
  cutAt?: number;
  /** Подменяет ответ списка: что площадка прислала вместо обычной страницы. */
  list?: (skip: number) => unknown;
  /** Дата в ответе по вакансии: с ключом доски и без него. */
  dated?: { withKey?: string; withoutKey?: string | 'fails' };
}

function serve(site: Site): string[] {
  const seen: string[] = [];
  vi.stubGlobal('fetch', async (input: string, init?: RequestInit) => {
    const url = new URL(String(input));
    const headers = new Headers(init?.headers);
    const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });
    const board = /career-site\/(.+)$/.exec(url.pathname)?.[1];
    if (board) {
      return json({
        orgoid: 'ORG',
        ...(site.token === false ? {} : { myJobsToken: `key-${board}` }),
      });
    }
    const key = headers.get('myjobstoken')?.replace('key-', '');
    const listed = key ? (site.boards[key] ?? []) : site.org;
    const id = /job-requisitions\/(.+)$/.exec(url.pathname)?.[1];
    seen.push(`${id ? 'detail' : 'list'}:${key ?? 'no-key'}`);
    if (id) {
      const postingDate = key ? site.dated?.withKey : site.dated?.withoutKey;
      if (postingDate === 'fails') return new Response('', { status: 500 });
      return json({
        jobRequisitions: [{ reqId: id, jobDescription: `Text of ${id}`, postingDate }],
      });
    }
    const skip = Number(url.searchParams.get('$skip'));
    if (site.list) return json(site.list(skip));
    const rows = skip / 50 === site.cutAt ? [] : listed.slice(skip, skip + 50);
    return json({
      count: listed.length,
      jobRequisitions: rows.map((reqId) => ({ reqId, jobTitle: `Job ${reqId}` })),
    });
  });
  return seen;
}

function engineFor(...boards: string[]) {
  const pool = new MemoryVacancyPoolStore();
  return new MultiSourceVacancyEngine({
    sources: boards.map(source),
    pool,
    fetcher: buildMultiSourceFetcher(vi.fn(), vi.fn(), undefined, {
      getKnownVacancy: (id) => pool.getVacancy(id),
    }),
  });
}

const open = (engine: MultiSourceVacancyEngine) =>
  engine
    .getVacancies({ limit: 1_000 })
    .items.map((item: UnifiedVacancy) => item.id.replace('ats-adpmyjobs-', ''))
    .sort();

const closers: Array<() => void> = [];

/** Настоящее хранилище: в нём пропавшие встают в очередь, а не удаляются. */
function storedPool() {
  const pool = new SqliteVacancyPoolStore({
    databasePath: join(mkdtempSync(join(tmpdir(), 'oq-adp-token-')), 'main.db'),
  });
  closers.push(() => pool.close());
  const openIds = () => pool.loadSourceLinks('ats-adpmyjobs-acme').map((link) => link.id);
  return { pool, openIds };
}

beforeEach(() => {
  vi.stubEnv('OPENQAREER_ADP_LIST_REMOVAL', 'on');
});

afterEach(() => {
  for (const close of closers.splice(0)) close();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('B911: ADP MyJobs читает только опубликованное на сайте (myjobstoken)', () => {
  it('ключ уходит в список и в подробности; берётся только опубликованное', async () => {
    const seen = serve({
      org: ids(1, 5),
      boards: { acme: ids(1, 2) },
      dated: { withKey: '2026-12-01T00:00:00Z' },
    });
    const engine = engineFor('acme');
    await engine.syncSource('ats-adpmyjobs-acme');

    expect(open(engine)).toEqual(['acme:1', 'acme:2']);
    expect(seen.every((entry) => entry.endsWith(':acme'))).toBe(true);
    expect(seen).toContain('detail:acme');
  });

  it('нет ключа в ответе — чтение не удалось, ничего не снято', async () => {
    const site: Site = { org: ids(1, 3), boards: { acme: ids(1, 3) } };
    serve(site);
    const engine = engineFor('acme');
    await engine.syncSource('ats-adpmyjobs-acme');
    site.token = false;
    const outcome = await engine.syncSource('ats-adpmyjobs-acme');

    expect(outcome.status).toBe('error');
    expect(open(engine)).toHaveLength(3);
  });

  it('пропала большая часть крупной доски: сам список никого не снимает', async () => {
    const site: Site = { org: ids(1, 260), boards: { acme: ids(1, 260) } };
    serve(site);
    const { pool, openIds } = storedPool();
    const engine = new MultiSourceVacancyEngine({
      sources: [source('acme')],
      pool,
      fetcher: buildMultiSourceFetcher(vi.fn(), vi.fn()),
    });
    await engine.syncSource('ats-adpmyjobs-acme');
    site.boards = { acme: ids(1, 10) };
    await engine.syncSource('ats-adpmyjobs-acme');

    expect(openIds()).toHaveLength(260);
  });

  it('обрыв на второй странице ничего не снимает', async () => {
    const site: Site = { org: ids(1, 60), boards: { acme: ids(1, 60) } };
    serve(site);
    const engine = engineFor('acme');
    await engine.syncSource('ats-adpmyjobs-acme');
    site.cutAt = 1;
    await engine.syncSource('ats-adpmyjobs-acme');

    expect(open(engine)).toHaveLength(60);
  });

  it.each([
    ['count: null', { count: null, jobRequisitions: [] }],
    ['count строкой', { count: '0', jobRequisitions: [] }],
    ['без списка', { count: 0 }],
    ['пустой объект', {}],
  ])('непонятный ответ (%s) не считается пустой доской', async (_name, body) => {
    const site: Site = { org: ids(1, 3), boards: { acme: ids(1, 3) } };
    serve(site);
    const engine = engineFor('acme');
    await engine.syncSource('ats-adpmyjobs-acme');
    site.list = () => body;
    await engine.syncSource('ats-adpmyjobs-acme');

    expect(open(engine)).toHaveLength(3);
  });

  it('вторая страница с count 0 не уменьшает названное число', async () => {
    const site: Site = { org: ids(1, 60), boards: { acme: ids(1, 60) } };
    serve(site);
    const engine = engineFor('acme');
    await engine.syncSource('ats-adpmyjobs-acme');
    site.list = (skip) => ({
      count: skip === 0 ? 60 : 0,
      jobRequisitions:
        skip === 0 ? ids(1, 50).map((reqId) => ({ reqId, jobTitle: `Job ${reqId}` })) : [],
    });
    await engine.syncSource('ats-adpmyjobs-acme');

    expect(open(engine)).toHaveLength(60);
  });

  it('две доски одной организации получают каждая свой список', async () => {
    serve({ org: ids(1, 4), boards: { north: ['1'], south: ['2', '3'] } });
    const engine = engineFor('north', 'south');
    await engine.syncSource('ats-adpmyjobs-north');
    await engine.syncSource('ats-adpmyjobs-south');

    expect(open(engine)).toEqual(['north:1', 'south:2', 'south:3']);
  });

  it('снятия идут в суточном пределе своей группы', async () => {
    expect(removalGroup('ats-adpmyjobs-acme', false)).toBe('adpmyjobs');
    vi.stubEnv('OPENQAREER_LIST_REMOVALS_PER_DAY', '0');
    const site: Site = { org: ids(1, 3), boards: { acme: ids(1, 3) } };
    serve(site);
    const engine = engineFor('acme');
    await engine.syncSource('ats-adpmyjobs-acme');
    site.boards = { acme: ['1'] };
    await engine.syncSource('ats-adpmyjobs-acme');

    expect(open(engine)).toHaveLength(3);
  });
});

describe('B911: пустой список доски сам по себе не снимает ни одной вакансии', () => {
  const HOUR = 3_600_000;

  /** Доска показала три вакансии, потом трижды пустой список: сразу, через сутки и после того. */
  async function emptied() {
    vi.spyOn(console, 'info').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const site: Site = { org: ids(1, 3), boards: { acme: ids(1, 3) } };
    serve(site);
    const probe = vi.fn(async () => ({ status: 404 }));
    const { pool, openIds } = storedPool();
    const engine = new MultiSourceVacancyEngine({
      sources: [source('acme')],
      pool,
      fetcher: buildMultiSourceFetcher(vi.fn(), vi.fn()),
      linkProbe: probe,
    });
    const start = Date.now();
    await engine.syncSource('ats-adpmyjobs-acme', undefined, start);
    site.boards = { acme: [] };
    for (const hour of [1, 26, 27]) {
      await engine.syncSource('ats-adpmyjobs-acme', undefined, start + hour * HOUR);
      await engine.emptyBoardChecksIdle();
    }
    return { openIds, probe };
  }

  it('count=0 и повторно: ничего не снято, страницы доски не решают', async () => {
    const { openIds, probe } = await emptied();

    expect(openIds()).toHaveLength(3);
    expect(probe).not.toHaveBeenCalled();
  });
});

describe('B911: пока владелец не включил снятие, список ADP только считает', () => {
  async function shrunk(left: string[]) {
    vi.stubEnv('OPENQAREER_ADP_LIST_REMOVAL', '');
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    const site: Site = { org: ids(1, 260), boards: { acme: ids(1, 260) } };
    serve(site);
    const markSeen = vi.fn(() => 0);
    const probe = vi.fn(async () => ({ status: 404 }));
    const engine = new MultiSourceVacancyEngine({
      sources: [source('acme')],
      pool: Object.assign(new MemoryVacancyPoolStore(), { markSeen }),
      fetcher: buildMultiSourceFetcher(vi.fn(), vi.fn()),
      linkProbe: probe as never,
    });
    await engine.syncSource('ats-adpmyjobs-acme');
    site.boards = { acme: left };
    await engine.syncSource('ats-adpmyjobs-acme');
    return { engine, info, markSeen, probe };
  }

  it.each([
    ['ноль на доске', [] as string[], 260],
    ['осталась малая часть', ids(1, 10), 250],
    ['обычное чтение с парой пропаж', ids(1, 258), 2],
  ])('%s: ничего не закрыто, счёт записан, пропавшие виденные', async (_name, left, absent) => {
    const { engine, info, markSeen } = await shrunk(left);

    expect(open(engine)).toHaveLength(260);
    expect(info).toHaveBeenCalledWith(
      expect.stringContaining(`"board":"ats-adpmyjobs-acme","absent":${absent},"removed":0`),
    );
    expect(markSeen).toHaveBeenLastCalledWith(
      expect.arrayContaining(['ats-adpmyjobs-acme:260']),
      expect.any(Number),
    );
  });

  it('повторная проверка страницы и пустая доска через сутки никого не спрашивают', async () => {
    const { engine, probe } = await shrunk([]);
    const later = Date.now() + 40 * 86_400_000;
    await engine.syncSource('ats-adpmyjobs-acme');
    await engine.probeSourceLinks('ats-adpmyjobs-acme', later);
    await engine.probeUnseenEmployerLinks(later);

    expect(probe).not.toHaveBeenCalled();
    expect(open(engine)).toHaveLength(260);
  });
});

describe('B911: дата вакансии ADP, когда ответ с ключом доски её не называет', () => {
  const read = async (dated: Site['dated']) => {
    const seen = serve({ org: ids(1, 1), boards: { rkk: ids(1, 1) }, dated });
    const engine = engineFor('rkk');
    await engine.syncSource('ats-adpmyjobs-rkk');
    return { seen, engine, item: engine.getVacancies({ limit: 10 }).items[0]! };
  };

  it('берётся вторым запросом без ключа, только для новой вакансии', async () => {
    const { seen, engine, item } = await read({ withoutKey: '2026-12-30T17:30:41Z' });
    expect(item.publishedAt).toBe('2026-12-30T17:30:41.000Z');
    expect(seen).toContain('detail:no-key');
    seen.length = 0;
    await engine.syncSource('ats-adpmyjobs-rkk');
    expect(seen.filter((entry) => entry.startsWith('detail'))).toEqual([]);
  });

  it('дата в ответе с ключом: второго запроса нет', async () => {
    const { seen } = await read({ withKey: '2026-12-01T00:00:00Z' });
    expect(seen).not.toContain('detail:no-key');
  });

  it.each([{}, { withoutKey: 'fails' as const }])(
    'даты нет и там: «неизвестна», вакансия с текстом остаётся (%j)',
    async (dated) => {
      const { item } = await read(dated);
      expect(item.publishedAt).toBe(UNKNOWN_PUBLISHED_AT);
      expect(item.description).toContain('Text of 1');
    },
  );
});
