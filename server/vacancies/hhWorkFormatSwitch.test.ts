import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import { HH_SEARCH_SOURCE_ID, parseHhSearchState } from './hhSearchState';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore, type PoolWriteEvent } from './sqliteVacancyPoolStore';

/** B954: OPENQAREER_HH_WORK_FORMAT=off останавливает перезаписи и не вызывает обратных. */
const T0 = Date.parse('2026-12-20T10:00:00.000Z');
const HOUR = 3_600_000;
const closers: Array<() => void> = [];

afterEach(() => {
  for (const close of closers.splice(0).reverse()) close();
  vi.unstubAllEnvs();
});

interface Listing {
  readonly name?: string;
  readonly formats?: readonly string[];
}

function read(listing: Listing, at: number): UnifiedVacancy {
  const state = {
    vacancySearchResult: {
      totalResults: 1,
      vacancies: [
        {
          vacancyId: 1,
          name: listing.name ?? 'Бухгалтер',
          publicationTime: { $: '2026-12-19T10:00:00+03:00' },
          area: { name: 'Москва' },
          company: { id: 1, name: 'Ромашка' },
          links: { desktop: 'https://hh.ru/vacancy/1' },
          workFormats: [{ workFormatsElement: listing.formats ?? [] }],
        },
      ],
    },
  };
  const json = JSON.stringify(state).replaceAll('"', '&quot;');
  return parseHhSearchState(`<template id="HH-Lux-InitialState">${json}</template>`, {
    observedAt: new Date(at).toISOString(),
  }).vacancies[0]!;
}

async function world() {
  const directory = mkdtempSync(join(tmpdir(), 'oq-hh-format-'));
  closers.push(() => rmSync(directory, { recursive: true, force: true }));
  const databasePath = join(directory, 'main.db');
  const slices: Array<Extract<PoolWriteEvent, { kind: 'slice' }>> = [];
  const pool = new SqliteVacancyPoolStore({
    databasePath,
    onWrite: (event) => {
      if (event.kind === 'slice') slices.push(event);
    },
  });
  closers.push(() => pool.close());
  let listing: Listing = {};
  let at = T0;
  const engine = new MultiSourceVacancyEngine({
    sources: [
      {
        id: HH_SEARCH_SOURCE_ID,
        name: 'hh.ru',
        type: 'json_api',
        enabled: true,
        targetUrl: 'https://hh.ru/search/vacancy',
        refreshIntervalMinutes: 60,
        itemsFoundTotal: 0,
        itemsActiveTotal: 0,
      } as VacancySourceConfig,
    ],
    pool,
    fetcher: async () => [read(listing, at)],
    recluster: { mode: 'keyed', batchSize: 10 },
  });
  const database = new DatabaseSync(databasePath, { readOnly: true });
  closers.push(() => database.close());
  return {
    async sync(next: Listing) {
      listing = next;
      at += 3 * HOUR;
      slices.length = 0;
      await engine.syncDue(at);
      expect(slices).toHaveLength(1);
      return slices[0]!;
    },
    card: () =>
      (
        database.prepare('SELECT work_format AS format FROM catalog_entry_facets').get() as
          { format: string } | undefined
      )?.format,
    record: () => pool.loadVacancies()[0]!,
  };
}

const off = () => vi.stubEnv('OPENQAREER_HH_WORK_FORMAT', 'off');

describe('выключатель записи формата hh.ru', () => {
  it('по умолчанию формат записан и виден в журнале как перезапись только из-за него', async () => {
    const hh = await world();
    await hh.sync({});
    const slice = await hh.sync({ formats: ['ON_SITE'] });

    expect(hh.record().provenance.statedWorkFormat).toBe('office');
    expect(hh.card()).toBe('office');
    expect(slice).toMatchObject({ unchanged: 0, formatOnly: 1 });
  });

  it('перезапись не только из-за формата в счётчик не идёт', async () => {
    const hh = await world();
    await hh.sync({});
    const slice = await hh.sync({ formats: ['ON_SITE'], name: 'Главный бухгалтер' });

    expect(slice).toMatchObject({ unchanged: 0, formatOnly: 0 });
  });

  it('off: у записи без формата повторное чтение с форматом ничего не пишет', async () => {
    const hh = await world();
    await hh.sync({});
    off();
    const slice = await hh.sync({ formats: ['ON_SITE'] });

    expect(slice).toMatchObject({ unchanged: 1, formatOnly: 0 });
    expect(hh.record().provenance.statedWorkFormat).toBeUndefined();
    expect(hh.card()).toBe('unknown');
  });

  it.each([[undefined], [['HYBRID']]])(
    'off: записанный формат остаётся, чтение с %j ничего не пишет',
    async (formats) => {
      const hh = await world();
      await hh.sync({ formats: ['ON_SITE'] });
      off();
      const slice = await hh.sync({ formats });

      expect(slice).toMatchObject({ unchanged: 1, formatOnly: 0 });
      expect(hh.record().provenance.statedWorkFormat).toBe('office');
      expect(hh.card()).toBe('office');
    },
  );

  it('off: запись переписана по другой причине — формат на месте', async () => {
    const hh = await world();
    await hh.sync({ formats: ['ON_SITE'] });
    off();
    const slice = await hh.sync({ name: 'Главный бухгалтер' });

    expect(slice).toMatchObject({ unchanged: 0, formatOnly: 0 });
    expect(hh.record().title).toBe('Главный бухгалтер');
    expect(hh.record().provenance.statedWorkFormat).toBe('office');
    expect(hh.card()).toBe('office');
  });

  it('off: новая вакансия пишется без формата', async () => {
    off();
    const hh = await world();
    await hh.sync({ formats: ['ON_SITE'] });

    expect(hh.record().provenance.statedWorkFormat).toBeUndefined();
    expect(hh.card()).toBe('unknown');
  });
});
