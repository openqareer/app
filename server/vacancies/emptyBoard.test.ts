import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import type { LinkProbe } from './linkLivenessProbe';
import { noPageAlive } from './emptyBoard';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { sharedEmptyBoardStore } from './platforms/goneStore';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const HOUR = 60 * 60 * 1000;
const T0 = Date.UTC(2026, 11, 27);

const source = (id: string): VacancySourceConfig => ({
  id,
  name: 'Acme',
  type: 'json_api',
  enabled: true,
  targetUrl: 'https://boards.example/acme',
  refreshIntervalMinutes: 60,
  itemsFoundTotal: 0,
  itemsActiveTotal: 0,
});

const PAYLOCITY = 'https://recruiting.paylocity.com/Recruiting/Jobs/Details';

const vacancy = (sourceId: string, n: number, base: string): UnifiedVacancy => {
  const url = `${base}/${1_000_000 + n}`;
  return {
    id: `${sourceId}:${n}`,
    fingerprint: `${sourceId}:${n}`,
    title: `Engineer ${n}`,
    company: 'Acme',
    description: 'text',
    requiredSkills: [],
    url,
    provenance: {
      sourceType: 'json_api',
      sourceId,
      sourceUrl: url,
      observedAt: new Date().toISOString(),
    },
    publishedAt: new Date().toISOString(),
    status: 'active',
  };
};

const GONE: LinkProbe = async () => ({ status: 404 });
const ALIVE: LinkProbe = async () => ({ status: 200 });
const BARE: LinkProbe = async () => ({ status: 200, bare: true });

const engineOn = (
  pool: SqliteVacancyPoolStore,
  id: string,
  reading: () => UnifiedVacancy[],
  probe: LinkProbe | undefined,
) =>
  new MultiSourceVacancyEngine({
    sources: [source(id)],
    pool,
    fetcher: async () => reading(),
    ...(probe ? { linkProbe: probe } : {}),
  });

/** Доска показала `count` вакансий, потом пустой список по указанным часам. */
async function readEmptyAt(
  hours: readonly number[],
  probe: LinkProbe | undefined,
  options: {
    id?: string;
    count?: number;
    base?: string;
    beforeRead?: (hour: number) => void;
  } = {},
) {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const { id = 'ats-lever-acme', count = 5, base = 'https://boards.example/acme' } = options;
  const asked: string[] = [];
  let reading = Array.from({ length: count }, (_, n) => vacancy(id, n, base));
  const pool = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
  const counted: LinkProbe | undefined =
    probe &&
    ((url) => {
      asked.push(url);
      return probe(url);
    });
  const engine = engineOn(pool, id, () => reading, counted);
  await engine.syncSource(id, undefined, T0 - HOUR);
  reading = [];
  for (const hour of hours) {
    options.beforeRead?.(hour);
    await engine.syncSource(id, undefined, T0 + hour * HOUR);
    await engine.emptyBoardChecksIdle();
  }
  const left = pool.countSourceSlice(id).total;
  const state = engine.getSources().find((s) => s.id === id)!;
  pool.close();
  return { left, asked, state };
}

describe('B985: доска пуста только со второго раза и без живых страниц', () => {
  it('одно пустое чтение не снимает и страниц не спрашивает', async () => {
    const { left, asked } = await readEmptyAt([0], GONE);
    expect(left).toBe(5);
    expect(asked).toEqual([]);
  });

  it('второе раньше суток не снимает', async () => {
    const { left } = await readEmptyAt([0, 23], GONE);
    expect(left).toBe(5);
  });

  it('через сутки спрашивает все страницы, а снимает следующее пустое чтение', async () => {
    const asked24 = await readEmptyAt([0, 12, 24], GONE);
    expect(asked24.left).toBe(5);
    expect(asked24.asked).toHaveLength(5);
    const { left, asked, state } = await readEmptyAt([0, 24, 25], GONE);
    expect(left).toBe(0);
    expect(asked).toHaveLength(5);
    expect(state.lastStatus).toBe('healthy');
  });

  it('ответ проверки действует семь суток', async () => {
    const { left } = await readEmptyAt([0, 25, 25 + 7 * 24], GONE);
    expect(left).toBe(0);
  });

  it('просроченный ответ не снимает: проверка заказывается заново', async () => {
    const stale = await readEmptyAt([0, 25, 26 + 7 * 24], GONE);
    expect(stale.left).toBe(5);
    expect(stale.asked).toHaveLength(10);
    const { left } = await readEmptyAt([0, 25, 26 + 7 * 24, 27 + 7 * 24], GONE);
    expect(left).toBe(0);
  });

  it('пустая страница на скриптах ничего не подтверждает: доска остаётся', async () => {
    const { left } = await readEmptyAt([0, 25, 26], BARE);
    expect(left).toBe(5);
  });

  it('переход на «не найдено» своей площадки — вакансии нет', async () => {
    const lost: LinkProbe = async () => ({ status: 302, location: '/Recruiting/Jobs/JobNotFound' });
    const { left } = await readEmptyAt([0, 25, 26], lost, { base: PAYLOCITY });
    expect(left).toBe(0);
  });

  it('переход CareerPlug на главную доску не опустошает, адрес — в журнале', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    const home: LinkProbe = async () => ({ status: 302, location: '/?from=job' });
    const options = { id: 'ats-careerplug-acme', base: 'https://acme.careerplug.com/jobs' };

    const { left } = await readEmptyAt([0, 25, 26], home, options);

    expect(left).toBe(5);
    expect(info.mock.calls.map(([line]) => String(line))).toContainEqual(
      JSON.stringify({
        event: 'careerplug_redirect_held',
        url: 'https://acme.careerplug.com/jobs/1000000',
        redirect: 'acme.careerplug.com/',
      }),
    );
    info.mockRestore();
  });

  it('CareerPlug, отвечающий 404 на все страницы, опустошается как прежде', async () => {
    const options = { id: 'ats-careerplug-acme', base: 'https://acme.careerplug.com/jobs' };
    const { left } = await readEmptyAt([0, 25, 26], GONE, options);
    expect(left).toBe(0);
  });

  it('снятие доски по переходу называет адрес в журнале', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    const list: LinkProbe = async () => ({ status: 302, location: '/careers?gone=1' });
    const base = 'https://acme.bamboohr.com/careers';

    const { left } = await readEmptyAt([0, 25, 26], list, { base });

    expect(left).toBe(0);
    expect(info.mock.calls.map(([line]) => String(line))).toContainEqual(
      JSON.stringify({
        event: 'empty_board_redirect',
        url: 'https://acme.bamboohr.com/careers/1000000',
        redirect: 'acme.bamboohr.com/careers',
      }),
    );
    info.mockRestore();
  });

  it('переход на вход ничего не подтверждает: доска остаётся', async () => {
    const login: LinkProbe = async () => ({ status: 302, location: '/login' });
    const { left } = await readEmptyAt([0, 25, 26], login, { base: PAYLOCITY });
    expect(left).toBe(5);
  });

  it('хоть одна живая страница оставляет всё и доску неисправной', async () => {
    const { left, state } = await readEmptyAt([0, 25, 50], ALIVE);
    expect(left).toBe(5);
    expect(state.lastStatus).toBe('degraded');
    expect(state.lastErrorMessage).toContain('empty_reading n=3');
  });

  it('переезд с тем же номером на живую страницу оставляет доску', async () => {
    const moved: LinkProbe = async (url) =>
      url.includes('/moved/')
        ? { status: 200 }
        : { status: 301, location: `/moved/${url.split('/').at(-1)}` };
    const { left } = await readEmptyAt([0, 25, 26], moved);
    expect(left).toBe(5);
  });

  it('404 страницы при вакансии в официальной ленте площадки доску не опустошает', async () => {
    const listed: LinkProbe = async () => ({ status: 404, pageSignal: 'feed_keeps' });
    const { left } = await readEmptyAt([0, 25, 26], listed);
    expect(left).toBe(5);
  });

  it.each([
    ['обрыв связи', { error: 'host_paused' }],
    ['отказ 403', { status: 403 }],
    ['429', { status: 429 }],
    ['503', { status: 503 }],
    ['проверка браузера', { status: 200, pageSignal: 'challenge' as const }],
  ])('страница не ответила (%s): доска не опустошается', async (_name, outcome) => {
    const { left } = await readEmptyAt([0, 25, 26], async () => outcome);
    expect(left).toBe(5);
  });

  it('без пробы страниц никто не снимается', async () => {
    const { left } = await readEmptyAt([0, 48], undefined);
    expect(left).toBe(5);
  });

  it('карьерный сайт по пустому списку не опустошается', async () => {
    const { left } = await readEmptyAt([0, 48], GONE, { id: 'src-company-site-acme' });
    expect(left).toBe(5);
  });

  it('большой срез держит прежний предохранитель', async () => {
    const { left, asked } = await readEmptyAt([0, 48], GONE, { count: 210 });
    expect(left).toBe(210);
    expect(asked).toEqual([]);
  });
});

describe('B985: пределы пути пустых досок', () => {
  const DAY = 24 * HOUR;
  const spend = (name: 'removed' | 'pages', period: number, used: number) => {
    sharedEmptyBoardStore.set(`${name}_period`, period);
    sharedEmptyBoardStore.set(name, used);
  };
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    for (const key of ['removed', 'removed_period', 'pages', 'pages_period']) {
      sharedEmptyBoardStore.delete(key);
    }
  });

  it('суточный предел исчерпан: доска цела, назавтра снята без повторных вопросов', async () => {
    spend('removed', Math.floor((T0 + 26 * HOUR) / DAY), 1_498);
    const today = await readEmptyAt([0, 25, 26], GONE);
    expect(today.left).toBe(5);
    spend('removed', Math.floor((T0 + 26 * HOUR) / DAY), 1_498);
    const tomorrow = await readEmptyAt([0, 25, 26, 50], GONE);
    expect(tomorrow.left).toBe(0);
    expect(tomorrow.asked).toHaveLength(5);
  });

  it('предел страниц: доска не помещается — ни одного запроса, она цела', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    spend('pages', Math.floor(Date.now() / (15 * 60_000)), 296);
    const { left, asked } = await readEmptyAt([0, 25, 26], GONE);
    expect(asked).toEqual([]);
    expect(left).toBe(5);
  });

  const KEY = 'OPENQAREER_EMPTY_BOARD_PAGES';
  const OFF = JSON.stringify({
    event: 'empty_board_limit',
    limit: 'off',
    sourceId: 'ats-lever-acme',
    cards: 5,
  });
  const journal = () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    return () => info.mock.calls.map(([line]) => String(line));
  };

  it.each(['0', 'много'])('ключ %s: новых проверок нет, доска цела', async (value) => {
    const lines = journal();
    vi.stubEnv(KEY, value);
    const { left, asked, state } = await readEmptyAt([0, 25, 26], GONE);
    expect(asked).toEqual([]);
    expect(left).toBe(5);
    expect(state.lastErrorMessage).toMatch(/^empty_reading n=3 open=5 /);
    expect(lines()).toContain(OFF);
  });

  it.each(['0', 'много'])('ключ %s: подтверждения есть, а снятий ноль', async (value) => {
    const lines = journal();
    const beforeRead = (hour: number) => {
      if (hour === 26) vi.stubEnv(KEY, value);
    };
    const { left, asked, state } = await readEmptyAt([0, 25, 26], GONE, { beforeRead });
    expect(asked).toHaveLength(5);
    expect(left).toBe(5);
    expect(state.lastErrorMessage).toMatch(/^empty_reading .* pages_gone=/);
    expect(lines()).toContain(OFF);
  });

  it('ключ убрали, подтверждения ещё годны — доска снимается без новых вопросов', async () => {
    journal();
    const beforeRead = (hour: number) => {
      if (hour === 26) vi.stubEnv(KEY, '0');
      if (hour === 27) vi.unstubAllEnvs();
    };
    const { left, asked } = await readEmptyAt([0, 25, 26, 27], GONE, { beforeRead });
    expect(left).toBe(0);
    expect(asked).toHaveLength(5);
  });

  it('проверенные страницы списываются из предела', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    await readEmptyAt([0, 25], GONE);
    expect(sharedEmptyBoardStore.get('pages')).toBe(5);
  });
});

describe('B985: проверка пустой доски', () => {
  const links = (count: number) =>
    Array.from({ length: count }, (_, n) => ({ id: `${n}`, url: `https://boards.example/a/${n}` }));

  it.each([0, 1, 2, 3, 4, 5])(
    'из шести одна открыта: доска остаётся, где бы она ни стояла (%s)',
    async (open) => {
      const oneOpen: LinkProbe = async (url) => ({
        status: url.endsWith(`/${open}`) ? 200 : 404,
      });
      await expect(noPageAlive(links(6), oneOpen)).resolves.toBe(false);
    },
  );

  it('на большой доске спрашивает все страницы', async () => {
    const asked: string[] = [];
    const gone: LinkProbe = async (url) => {
      asked.push(url);
      return { status: 404 };
    };
    await expect(noPageAlive(links(30), gone)).resolves.toBe(true);
    expect(new Set(asked).size).toBe(30);
  });

  it('чтение не ждёт ответа страниц, спрашивается по одной', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const pool = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
    const id = 'ats-lever-acme';
    let reading = [1, 2].map((n) => vacancy(id, n, 'https://boards.example/acme'));
    const asked: string[] = [];
    const silent: LinkProbe = (url) => {
      asked.push(url);
      return new Promise(() => {});
    };
    const engine = engineOn(pool, id, () => reading, silent);
    await engine.syncSource(id, undefined, T0 - HOUR);
    reading = [];
    for (const hour of [0, 25, 50]) await engine.syncSource(id, undefined, T0 + hour * HOUR);
    expect(asked).toHaveLength(1);
    expect(pool.countSourceSlice(id).total).toBe(2);
    pool.close();
  });

  it('ответ проверки переживает перезапуск, а вернувшаяся доска его отменяет', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const pool = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
    const id = 'ats-lever-acme';
    const jobs = [1, 2].map((n) => vacancy(id, n, 'https://boards.example/acme'));
    let reading = jobs;
    const first = engineOn(pool, id, () => reading, GONE);
    const read = async (engine: MultiSourceVacancyEngine, hour: number) => {
      await engine.syncSource(id, undefined, T0 + hour * HOUR);
      await engine.emptyBoardChecksIdle();
    };
    await read(first, -1);
    reading = [];
    await read(first, 0);
    await read(first, 25);
    reading = jobs;
    await read(first, 26);
    reading = [];
    await read(first, 27);
    expect(pool.countSourceSlice(id).total).toBe(2);
    await read(first, 52);
    const restarted = engineOn(pool, id, () => reading, ALIVE);
    await read(restarted, 53);
    expect(pool.countSourceSlice(id).total).toBe(0);
    pool.close();
  });
});

describe('B985: журнал называет, сколько путь пустых досок снял и оставил', () => {
  const tallies = async (hours: readonly number[], probe: LinkProbe) => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    await readEmptyAt(hours, probe);
    const lines = info.mock.calls
      .map(([line]) => JSON.parse(String(line)) as { event?: string; path?: string })
      .filter((line) => line.event === 'page_removal_tally' && line.path === 'empty_board');
    info.mockRestore();
    return lines;
  };
  const line = { event: 'page_removal_tally', path: 'empty_board', sourceId: 'ats-lever-acme' };

  it('снятую доску — строкой в момент снятия', async () => {
    expect(await tallies([0, 24, 25], GONE)).toEqual([{ ...line, removed: 5, kept: 0 }]);
  });

  it('оставленную — строкой на каждую проверку', async () => {
    expect(await tallies([0, 24], ALIVE)).toEqual([{ ...line, removed: 0, kept: 5 }]);
  });
});
