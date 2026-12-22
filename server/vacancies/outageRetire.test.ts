import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { emptySourceObservations } from './sourceHealthVerdict';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

/**
 * B878: после сбоя площадки (iCIMS, декабрь 2026) её «снята» не доказательство: страницы
 * отвечают 404 и уводят на общий адрес, пока источник не прочитан удачно.
 */

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const BASE = Date.now() - 3 * DAY;

const cleanup: Array<() => void> = [];
afterEach(() => cleanup.splice(0).forEach((run) => run()));

function openStore(): SqliteVacancyPoolStore {
  const directory = mkdtempSync(join(tmpdir(), 'outage-'));
  const pool = new SqliteVacancyPoolStore({ databasePath: join(directory, 'pool.db') });
  cleanup.push(() => {
    pool.close();
    rmSync(directory, { recursive: true, force: true });
  });
  return pool;
}

const jobUrl = 'https://careers-acme.icims.com/jobs/101/cfo/job';

function vacancy(sourceId: string, url = jobUrl, seenAt = new Date()): UnifiedVacancy {
  return {
    id: 'v-1',
    fingerprint: 'fp-1',
    title: 'Chief Financial Officer',
    company: 'Acme',
    isRemote: true,
    description: 'Executive search.',
    requiredSkills: [],
    url,
    provenance: {
      sourceId,
      sourceType: 'json_api',
      sourceUrl: url,
      observedAt: seenAt.toISOString(),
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

type Answer = 'ok' | 'network' | 404 | 503;

interface Setup {
  readonly id?: string;
  readonly url?: string;
  readonly pool?: SqliteVacancyPoolStore;
}

function setup({ id = 'ats-icims-acme', url = jobUrl, pool = openStore() }: Setup = {}) {
  const state: { answer: Answer; page: number; reads: number } = {
    answer: 'ok',
    page: 404,
    reads: 0,
  };
  const engine = new MultiSourceVacancyEngine({
    sources: [source(id)],
    pool,
    fetcher: async () => {
      if (state.answer === 'network') throw new Error('fetch failed (ENOTFOUND)');
      if (state.answer !== 'ok') throw new Error(`vacancy_source_unreachable: ${state.answer}`);
      return [vacancy(id, url)];
    },
    linkProbe: async () => ({ status: state.page }),
    workdayDetailFetch: async () => ({ status: state.page }),
  });
  const read = async (answer: Answer) => {
    state.answer = answer;
    state.reads += 1;
    await engine.syncSource(id, undefined, BASE + state.reads * HOUR);
  };
  const alive = () => pool.getVacancy('v-1') !== undefined;
  return { engine, pool, state, read, alive, id };
}

describe('B878 · «снята» по странице после сбоя источника', () => {
  it('обход ссылок: не снимает, пока источник не прочитан удачно', async () => {
    const { engine, read, alive, id } = setup();
    await read('ok');
    await read('network');

    const during = await engine.probeSourceLinks(id);
    expect(during).toMatchObject({ gone: 0, unknown: 1 });
    expect(alive()).toBe(true);

    await read('ok');
    expect(await engine.probeSourceLinks(id)).toMatchObject({ gone: 1 });
    expect(alive()).toBe(false);
  });

  it('проверка невиденных ссылок отвечает «неизвестно»', async () => {
    const { engine, pool, read, alive, id } = setup();
    pool.mergeSourceSlice(id, [vacancy(id, jobUrl, new Date(Date.now() - 2 * DAY))]);
    await read('network');

    expect(await engine.probeUnseenEmployerLinks()).toEqual({
      checked: 1,
      gone: 0,
      open: 0,
      unknown: 1,
    });
    expect(alive()).toBe(true);
  });

  it('сверка открытой карточки отвечает «неизвестно»', async () => {
    const { engine, read, alive } = setup();
    await read('ok');
    await read(503);

    engine.requestSelectionLiveness(['v-1']);
    expect(await engine.runSelectionLivenessStep(() => false)).toMatchObject({
      gone: 0,
      unknown: 1,
    });
    expect(alive()).toBe(true);
  });

  it('дозагрузка текста не снимает карточку по 404', async () => {
    const url = 'https://acme.wd1.myworkdayjobs.com/en-US/External/job/Remote/CFO_R1';
    const { engine, read, alive } = setup({ id: 'ats-workday-acme', url });
    await read('ok');
    await read('network');

    const report = await engine.runWorkdayDescriptionStep();

    expect(report).toMatchObject({ requested: 1, gone: 0, failed: 1 });
    expect(alive()).toBe(true);
  });
});

describe('B878 · закрытие доски по 404 после сбоя площадки', () => {
  it.each(['network', 503] as const)(
    'сбой (%s) перед 404: счёт начинается заново после первого удачного чтения',
    async (outage) => {
      const { read, alive } = setup();
      await read('ok');
      await read(outage);
      for (let i = 0; i < 4; i += 1) await read(404);
      expect(alive()).toBe(true);

      await read('ok');
      for (let i = 0; i < 2; i += 1) await read(404);
      expect(alive()).toBe(true);
      await read(404);
      expect(alive()).toBe(false);
    },
  );

  it('доска, уже падавшая до правки (без пометки в базе), тоже ждёт удачного чтения', async () => {
    const pool = openStore();
    const id = 'ats-icims-acme';
    pool.mergeSourceSlice(id, [vacancy(id)]);
    pool.saveSourceState({
      sourceId: id,
      lastStatus: 'error',
      itemsFoundTotal: 1,
      itemsActiveTotal: 1,
      observations: {
        ...emptySourceObservations(),
        lastReadingSucceeded: false,
        consecutiveNotFound: 0,
      },
    });
    const { read, alive } = setup({ pool });

    for (let i = 0; i < 4; i += 1) await read(404);

    expect(alive()).toBe(true);
  });
});
