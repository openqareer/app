import { describe, expect, it } from 'vitest';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { RobotsPolicyLoader } from './robotsPolicyLoader';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';

/**
 * B204 — площадка называет своё правило в `robots.txt`, и продукт обязан его
 * прочитать сам, а не полагаться на запись в реестре, сделанную когда-то руками.
 */
function source(id: string, targetUrl: string): VacancySourceConfig {
  return {
    id,
    name: id,
    type: 'json_api',
    enabled: true,
    targetUrl,
    refreshIntervalMinutes: 60,
    itemsFoundTotal: 0,
    itemsActiveTotal: 0,
  };
}

describe('robots.txt не останавливает сбор (директива владельца, B805)', () => {
  it('Disallow не блокирует опрос, а Crawl-delay по-прежнему соблюдается', async () => {
    let fetched = 0;
    const id = 'ats-smartrecruiters-x';
    const engine = new MultiSourceVacancyEngine({
      sources: [source(id, 'https://api.smartrecruiters.com/v1/companies/X/postings')],
      fetcher: async () => {
        fetched += 1;
        return [];
      },
      robots: new RobotsPolicyLoader({
        fetchRobots: async () => ({
          status: 200,
          body: 'User-agent: *\nDisallow: /\nCrawl-delay: 4\n',
        }),
      }),
    });

    const outcome = await engine.syncSource(id, undefined, 10_000);

    expect(fetched).toBe(1);
    expect(outcome.status).toBe('healthy');
    expect(engine.getSource(id)?.enabled).toBe(true);
    expect(engine.getScheduler().getScheduleInfo(id).crawlDelaySeconds).toBe(4);
    expect(engine.getScheduler().isSourceDue(id, 0, 11_000).reason).toContain('crawl_delay_active');
  });

  it('разрешение словами опрос не трогает', async () => {
    let fetched = 0;
    const engine = new MultiSourceVacancyEngine({
      sources: [source('ats-lever-ledger', 'https://api.lever.co/v0/postings/ledger?mode=json')],
      fetcher: async () => {
        fetched += 1;
        return [];
      },
      robots: new RobotsPolicyLoader({
        fetchRobots: async () => ({
          status: 200,
          body: 'User-agent: *\nAllow: /\nCrawl-delay: 1\n',
        }),
      }),
    });

    const outcome = await engine.syncSource('ats-lever-ledger');

    expect(fetched).toBe(1);
    expect(outcome.status).toBe('healthy');
  });

  it('без загрузчика движок работает как раньше', async () => {
    let fetched = 0;
    const engine = new MultiSourceVacancyEngine({
      sources: [source('src-test', 'https://example.com/api')],
      fetcher: async () => {
        fetched += 1;
        return [];
      },
    });

    expect((await engine.syncSource('src-test')).status).toBe('healthy');
    expect(fetched).toBe(1);
  });
});

describe('источники с robotsOverride и без него (B217, B805)', () => {
  it('опрашиваются оба', async () => {
    const calls: string[] = [];
    const robots = new RobotsPolicyLoader({
      fetchRobots: async () => ({ status: 200, body: 'User-agent: *\nDisallow: /api/\n' }),
    });
    const engine = new MultiSourceVacancyEngine({
      sources: [
        {
          ...source('remotive', 'https://remotive.com/api/remote-jobs'),
          robotsOverride: {
            grantedBy: 'owner',
            grantedOn: '2026-09-14',
            basis:
              'API задокументирован площадкой для распространения вакансий со ссылкой на источник',
          },
        },
        source('other', 'https://remotive.com/api/other'),
      ],
      fetcher: async (config) => {
        calls.push(config.id);
        return [];
      },
      robots,
    });

    await engine.syncSource('remotive');
    await engine.syncSource('other');

    expect(calls).toEqual(['remotive', 'other']);
  });
});
