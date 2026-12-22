import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import type { WorkdayDetailResponse } from './detailFetch';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { emptySourceObservations } from './sourceHealthVerdict';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

/**
 * B878: «снята» по странице принимается, только если источник недавно подтвердил, что жив.
 * Сбой площадки (iCIMS, декабрь 2026) отвечает 404 и про открытые вакансии.
 */

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const BASE = Date.now() - 20 * HOUR;

const cleanup: Array<() => void> = [];
afterEach(() => cleanup.splice(0).forEach((run) => run()));

function openStore(): SqliteVacancyPoolStore {
  const directory = mkdtempSync(join(tmpdir(), 'outage-'));
  // Свободное место на машине с тестом к правилу отношения не имеет.
  const pool = new SqliteVacancyPoolStore({
    databasePath: join(directory, 'pool.db'),
    diskCritical: () => false,
  });
  cleanup.push(() => {
    pool.close();
    rmSync(directory, { recursive: true, force: true });
  });
  return pool;
}

const icimsUrl = (n: number) => `https://careers-acme.icims.com/jobs/${n}/role/job`;
const workdayUrl = (n: number) =>
  `https://acme.wd1.myworkdayjobs.com/en-US/External/job/Remote/CFO_R${n}`;

function vacancy(sourceId: string, n: number, url: string): UnifiedVacancy {
  return {
    id: `v-${n}`,
    fingerprint: `fp-${n}`,
    title: `Chief Financial Officer ${n}`,
    company: 'Acme',
    isRemote: true,
    description: 'Executive search.',
    requiredSkills: [],
    url,
    provenance: {
      sourceId,
      sourceType: 'json_api',
      sourceUrl: url,
      observedAt: new Date().toISOString(),
    },
    publishedAt: new Date(Date.now() - 10 * DAY).toISOString(),
    status: 'active',
  };
}

function source(id: string): VacancySourceConfig {
  return {
    id,
    name: 'Acme',
    type: 'json_api',
    enabled: true,
    targetUrl: 'https://example.com/api',
    refreshIntervalMinutes: 180,
    itemsFoundTotal: 0,
    itemsActiveTotal: 0,
    addressStatus: 'live',
  } as VacancySourceConfig;
}

type Answer = 'ok' | 'network' | 'timeout' | 404 | 503;

interface Setup {
  readonly id?: string;
  readonly count?: number;
  readonly url?: (n: number) => string;
  readonly pool?: SqliteVacancyPoolStore;
  readonly detail?: (link: string) => WorkdayDetailResponse;
}

const FAILURES = {
  network: 'fetch failed (ENOTFOUND)',
  timeout: 'The operation was aborted due to timeout',
} as const;

function setup({ id = 'ats-icims-acme', count = 2, url = icimsUrl, ...rest }: Setup = {}) {
  const pool = rest.pool ?? openStore();
  const state = { answer: 'ok' as Answer, open: new Set<number>() };
  const listed = Array.from({ length: count }, (_, index) => index + 1);
  const isOpen = (link: string) => [...state.open].some((n) => link === url(n));
  const engine = new MultiSourceVacancyEngine({
    sources: [source(id)],
    pool,
    fetcher: async () => {
      if (state.answer === 'ok') return listed.map((n) => vacancy(id, n, url(n)));
      if (state.answer === 'network' || state.answer === 'timeout') {
        throw new Error(FAILURES[state.answer]);
      }
      throw new Error(`vacancy_source_unreachable: ${state.answer}`);
    },
    linkProbe: async (link) => ({ status: isOpen(link) ? 200 : 404 }),
    workdayDetailFetch: async (link) => rest.detail?.(link) ?? { status: 404 },
  });
  const read = async (answer: Answer, atMs: number) => {
    state.answer = answer;
    await engine.syncSource(id, undefined, atMs);
  };
  const check = async (n: number) => {
    engine.requestSelectionLiveness([`v-${n}`]);
    return engine.runSelectionLivenessStep(() => false);
  };
  const alive = (n: number) => pool.getVacancy(`v-${n}`) !== undefined;
  return { engine, pool, state, read, check, alive, id };
}

/** Удачное чтение, после него неудачное. */
async function readThenFail(world: ReturnType<typeof setup>, failure: Answer = 'network') {
  await world.read('ok', BASE);
  await world.read(failure, BASE + HOUR);
}

describe('B878 · «снята» по странице: нужно свежее подтверждение, что источник жив', () => {
  it('сбой всей площадки: не открывается ни одна страница — не снимается ничего', async () => {
    const world = setup();
    await readThenFail(world);

    expect(await world.engine.probeSourceLinks(world.id)).toMatchObject({ gone: 0, unknown: 2 });
    expect(await world.check(1)).toMatchObject({ gone: 0, unknown: 1 });
    expect([world.alive(1), world.alive(2)]).toEqual([true, true]);
  });

  it('таймаут чтения при живых страницах: открытая из той же пачки подтверждает', async () => {
    const world = setup();
    await readThenFail(world, 'timeout');
    world.state.open.add(1);

    expect(await world.engine.probeSourceLinks(world.id)).toMatchObject({ gone: 1, open: 1 });
    expect([world.alive(1), world.alive(2)]).toEqual([true, false]);
  });

  it('проверка невиденных: то же правило для ссылок одной пачки', async () => {
    const world = setup();
    const old = new Date(Date.now() - 2 * DAY).toISOString();
    world.pool.mergeSourceSlice(
      world.id,
      [1, 2].map((n) => {
        const row = vacancy(world.id, n, icimsUrl(n));
        return { ...row, provenance: { ...row.provenance, observedAt: old } };
      }),
    );
    await world.read('network', BASE);
    expect(await world.engine.probeUnseenEmployerLinks()).toMatchObject({ gone: 0, unknown: 2 });

    world.state.open.add(1);
    const later = Date.now() + 7 * HOUR;
    expect(await world.engine.probeUnseenEmployerLinks(later)).toMatchObject({ gone: 1 });
    expect(world.alive(2)).toBe(false);
  });

  it('давно не читанный «здоровый» источник без открытых страниц — «неизвестно»', async () => {
    const world = setup();
    await world.read('ok', Date.now() - 5 * DAY);

    expect(await world.engine.probeSourceLinks(world.id)).toMatchObject({ gone: 0, unknown: 2 });

    world.state.open.add(1);
    expect(await world.engine.probeSourceLinks(world.id)).toMatchObject({ gone: 1 });
    expect(world.alive(2)).toBe(false);
  });

  it('источник с одной мёртвой вакансией после неудачного чтения — «неизвестно»', async () => {
    const world = setup({ count: 1 });
    await readThenFail(world);
    world.state.open.add(1);
    await world.engine.probeSourceLinks(world.id);
    world.state.open.clear();

    // Прежде открытая страница той же вакансии её снятие не подтверждает.
    expect(await world.engine.probeSourceLinks(world.id)).toMatchObject({ gone: 0, unknown: 1 });
    expect(world.alive(1)).toBe(true);
  });

  it('открытая страница, увиденная до неудачного чтения, не в счёт', async () => {
    const world = setup();
    await world.read('ok', Date.now() - 5 * DAY);
    world.state.open.add(2);
    await world.check(2);
    await world.read('network', Date.now() + HOUR);

    expect(await world.check(1)).toMatchObject({ gone: 0, unknown: 1 });
    expect(world.alive(1)).toBe(true);
  });

  it('перезапуск: открытая страница читается из базы; пишется не чаще раза в час', async () => {
    const pool = openStore();
    const before = setup({ pool, count: 3 });
    await readThenFail(before);
    before.state.open.add(2).add(3);
    const saved = vi.spyOn(pool, 'saveSourceState');
    await before.check(2);
    await before.check(3);
    expect(saved).toHaveBeenCalledTimes(1);

    const after = setup({ pool, count: 3 });
    expect(await after.check(1)).toMatchObject({ gone: 1 });
    expect(after.alive(1)).toBe(false);
  });

  it('дозагрузка текста: 404 без подтверждения не снимает, с ним — снимает', async () => {
    const world = setup({ id: 'ats-workday-acme', url: workdayUrl });
    await readThenFail(world);
    const report = await world.engine.runWorkdayDescriptionStep();
    expect(report).toMatchObject({ gone: 0 });
    expect(world.alive(1)).toBe(true);

    const fresh = setup({ id: 'ats-workday-acme', url: workdayUrl });
    await readThenFail(fresh);
    fresh.state.open.add(2);
    await fresh.check(2);
    expect(await fresh.engine.runWorkdayDescriptionStep()).toMatchObject({ gone: 1 });
    expect([fresh.alive(1), fresh.alive(2)]).toEqual([false, true]);
  });

  it('пустой ответ страницы открытой не считается: соседняя остаётся «неизвестно»', async () => {
    const world = setup({
      id: 'ats-workday-acme',
      url: workdayUrl,
      detail: (link) => (link.includes('CFO_R2') ? { status: 200, payload: {} } : { status: 503 }),
    });
    await readThenFail(world);
    await world.engine.runWorkdayDescriptionStep();

    expect(await world.check(1)).toMatchObject({ gone: 0, unknown: 1 });
    expect(world.alive(1)).toBe(true);
  });

  it('проверка Cloudflare вместо страницы не снимает и при подтверждённой площадке', async () => {
    const world = setup({
      id: 'ats-workday-acme',
      url: workdayUrl,
      detail: () => ({ status: 404, challenged: true }),
    });
    await readThenFail(world);
    world.state.open.add(2);
    await world.check(2);

    const report = await world.engine.runWorkdayDescriptionStep();

    expect(report.requested).toBeGreaterThan(0);
    expect(report.throttled).toBeGreaterThan(0);
    expect(report.gone).toBe(0);
    expect([world.alive(1), world.alive(2)]).toEqual([true, true]);
  });
});

describe('B878 · закрытие доски по 404 после сбоя площадки', () => {
  it.each(['network', 503] as const)(
    'после сбоя (%s) 404 считаются снова, когда семь суток были только они',
    async (outage) => {
      const world = setup({ count: 1 });
      await world.read('ok', BASE);
      await world.read(outage, BASE + HOUR);
      for (let day = 1; day <= 6; day += 1) await world.read(404, BASE + day * DAY);
      expect(world.alive(1)).toBe(true);

      await world.read(404, BASE + 8 * DAY);
      await world.read(404, BASE + 9 * DAY);
      expect(world.alive(1)).toBe(true);
      await world.read(404, BASE + 10 * DAY);
      expect(world.alive(1)).toBe(false);
    },
  );

  it('новый сбой начинает семь суток заново, удачное чтение возвращает обычный счёт', async () => {
    const world = setup({ count: 1 });
    await world.read('ok', BASE);
    await world.read('network', BASE + HOUR);
    await world.read(404, BASE + 6 * DAY);
    await world.read('timeout', BASE + 7 * DAY);
    for (let day = 8; day <= 12; day += 1) await world.read(404, BASE + day * DAY);
    expect(world.alive(1)).toBe(true);

    await world.read('ok', BASE + 13 * DAY);
    for (let day = 14; day <= 15; day += 1) await world.read(404, BASE + day * DAY);
    expect(world.alive(1)).toBe(true);
    await world.read(404, BASE + 16 * DAY);
    expect(world.alive(1)).toBe(false);
  });

  it('доска, падавшая до правки (без пометки в базе), ждёт семь суток от последнего провала', async () => {
    const pool = openStore();
    const id = 'ats-icims-acme';
    pool.mergeSourceSlice(id, [vacancy(id, 1, icimsUrl(1))]);
    pool.saveSourceState({
      sourceId: id,
      lastStatus: 'error',
      itemsFoundTotal: 1,
      itemsActiveTotal: 1,
      observations: {
        ...emptySourceObservations(),
        lastReadingAt: new Date(BASE).toISOString(),
        lastReadingSucceeded: false,
        consecutiveNotFound: 0,
      },
    });
    const world = setup({ pool, count: 1 });

    for (let day = 1; day <= 6; day += 1) await world.read(404, BASE + day * DAY);
    expect(world.alive(1)).toBe(true);
    for (let day = 8; day <= 10; day += 1) await world.read(404, BASE + day * DAY);
    expect(world.alive(1)).toBe(false);
  });
});
