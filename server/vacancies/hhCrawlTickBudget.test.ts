import { describe, expect, it } from 'vitest';
import { HhCrawlCoordinator } from './hhCrawlCoordinator';
import type { HhCrawlSettingsStore } from './hhCrawlSettings';

/**
 * B929: улов такта доходит до пула только в конце такта, а медиана жизни процесса между
 * выкатками 22.12 была 17 минут. Такт на 15 минут плюс запись терялся целиком.
 */
describe('B929 — такт обхода hh короче жизни процесса', () => {
  it('отдаёт улов не позже восьми минут, даже когда выдаче нет конца', async () => {
    let elapsedMs = 0;
    let nextId = 0;
    const settings = {
      read: () => ({
        roleIds: ['96', '124'],
        searchPeriodDays: 30,
        lastFullSweepAt: '2026-12-22T00:00:00.000Z',
      }),
      readProgress: () => undefined,
    } as unknown as HhCrawlSettingsStore;
    const coordinator = new HhCrawlCoordinator(settings, {
      clock: () => elapsedMs,
      now: () => new Date('2026-12-22T01:00:00.000Z'),
      sleep: () => Promise.resolve(),
      // Страница в минуту: бюджет виден по числу прочитанного.
      fetchPage: async () => {
        elapsedMs += 60_000;
        const id = ++nextId;
        const state = {
          vacancySearchResult: {
            totalResults: 2000,
            vacancies: [
              {
                vacancyId: id,
                name: `Вакансия ${id}`,
                area: { name: 'Москва' },
                company: { name: 'Компания' },
                compensation: { noCompensation: {} },
                publicationTime: { $: '2026-12-22T10:00:00.000+03:00' },
                links: { desktop: `https://hh.ru/vacancy/${id}` },
                workFormats: [{ workFormatsElement: ['ON_SITE'] }],
              },
            ],
          },
        };
        return {
          status: 200,
          body: `<template id="HH-Lux-InitialState">${JSON.stringify(state).replaceAll('"', '&#34;')}</template>`,
        };
      },
    });

    const result = await coordinator.collect();

    expect(elapsedMs).toBeLessThanOrEqual(8 * 60_000);
    expect(result.vacancies.length).toBeGreaterThan(0);
  });
});
