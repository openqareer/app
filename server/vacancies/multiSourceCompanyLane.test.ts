import { describe, expect, it } from 'vitest';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';

/**
 * B628: каналы компаний (ярус 1) не делят шесть мест волны — у них своя
 * полоса до 288 каналов (B903, было 96): три на хост сайта, 16 на API сервиса ATS; агрегаторы своё место сохраняют.
 */
function source(id: string, host: string, tier: 1 | 3): VacancySourceConfig {
  return {
    id,
    name: id,
    type: 'career_site',
    enabled: true,
    targetUrl: `https://${host}/jobs`,
    refreshIntervalMinutes: 720,
    itemsFoundTotal: 0,
    itemsActiveTotal: 0,
    channelTier: tier,
  };
}

describe('B628 — полоса каналов компаний', () => {
  it('одна волна опрашивает больше шести сайтов компаний и не забывает агрегаторы', async () => {
    const sites = Array.from({ length: 300 }, (_, i) => source(`site-${i}`, `c${i}.example`, 1));
    const shared = Array.from({ length: 20 }, (_, i) =>
      source(`gh-${i}`, 'boards-api.greenhouse.io', 1),
    );
    const aggregators = Array.from({ length: 4 }, (_, i) =>
      source(`agg-${i}`, `agg${i}.example`, 3),
    );
    const synced: string[] = [];
    const engine = new MultiSourceVacancyEngine({
      sources: [...shared, ...sites, ...aggregators],
      fetcher: async (s) => {
        synced.push(s.id);
        return [];
      },
    });

    await engine.syncDue();

    const companies = synced.filter((id) => !id.startsWith('agg-'));
    expect(companies).toHaveLength(288);
    expect(companies.filter((id) => id.startsWith('gh-'))).toHaveLength(16);
    expect(synced.filter((id) => id.startsWith('agg-'))).toHaveLength(4);
  });
});

describe('B628 — зависший канал не занимает полосу', () => {
  it('следующая волна не выбирает канал, который ещё опрашивается, и не ждёт его', async () => {
    const hung = source('hung', 'hung.example', 1);
    const others = Array.from({ length: 30 }, (_, i) => source(`s-${i}`, `s${i}.example`, 1));
    const synced: string[] = [];
    const engine = new MultiSourceVacancyEngine({
      sources: [hung, ...others],
      fetcher: (s) => {
        if (s.id === 'hung') return new Promise(() => undefined);
        synced.push(s.id);
        return Promise.resolve([]);
      },
      companyLaneSourceTimeoutMs: 20,
    } as ConstructorParameters<typeof MultiSourceVacancyEngine>[0]);

    const first = await engine.syncDue();
    const second = await engine.syncDue();

    expect(first.find((o) => o.sourceId === 'hung')?.status).toBe('lane_timeout');
    expect(second.some((o) => o.sourceId === 'hung')).toBe(false);
    expect(new Set(synced).size).toBe(30);
  });
});

describe('B761 — площадка с темпом один запрос в секунду', () => {
  it('в работе не больше, чем успевает очередь, хотя волны идут дальше', async () => {
    const boards = Array.from({ length: 40 }, (_, i) =>
      source(`pd-${i}`, `t${i}.pandape.infojobs.com.br`, 1),
    );
    const started: string[] = [];
    const engine = new MultiSourceVacancyEngine({
      sources: boards,
      fetcher: (s) => {
        started.push(s.id);
        return new Promise(() => undefined);
      },
      companyLaneSourceTimeoutMs: 20,
    } as ConstructorParameters<typeof MultiSourceVacancyEngine>[0]);

    await engine.syncDue();
    await engine.syncDue();

    expect(started).toHaveLength(12);
  });
});

describe('B903 — упавшие каналы не вытесняют здоровые', () => {
  it('движок отдаёт полосе серию ошибок площадки', async () => {
    const engine = new MultiSourceVacancyEngine({
      sources: [source('x', 'x.example', 1)],
      fetcher: async () => {
        throw new Error('vacancy_source_unreachable: 500');
      },
    });
    expect(engine.getScheduler().failureStreak('x')).toBe(0);
    await engine.syncDue();
    expect(engine.getScheduler().failureStreak('x')).toBe(1);
  });
});

describe('B903 — предел времени такта', () => {
  it('после срока новые опросы полосы не начинаются, остаток ждёт следующего такта и считается', async () => {
    const boards = Array.from({ length: 120 }, (_, i) => source(`t-${i}`, `t${i}.example`, 1));
    const started: string[] = [];
    const engine = new MultiSourceVacancyEngine({
      sources: boards,
      laneStartBudgetMs: 30,
      fetcher: async (s) => {
        started.push(s.id);
        await new Promise((resolve) => setTimeout(resolve, 20));
        return [];
      },
    } as ConstructorParameters<typeof MultiSourceVacancyEngine>[0]);

    await engine.syncDue();
    const stats = engine.getLastTickStats();

    expect(stats.selected).toBe(120);
    expect(stats.deferred).toBeGreaterThan(0);
    expect(started.length).toBe(120 - stats.deferred);
    expect(stats.synced + stats.errors).toBe(started.length);

    const before = started.length;
    await engine.syncDue();
    expect(started.length).toBeGreaterThan(before);
  });
});

describe('B903 — хост, ответивший 429, отдыхает', () => {
  it('другие доски того же хоста не опрашиваются в следующем такте', async () => {
    const boards = Array.from({ length: 6 }, (_, i) =>
      source(`p-${i}`, 'recruiting.paylocity.com', 1),
    );
    const started: string[] = [];
    const engine = new MultiSourceVacancyEngine({
      sources: boards,
      fetcher: async (s) => {
        started.push(s.id);
        throw new Error('vacancy_source_unreachable: 429');
      },
    });
    await engine.syncDue();
    const first = started.length;
    expect(first).toBeGreaterThan(0);
    await engine.syncDue();
    expect(started.length).toBe(first);
  });
});

describe('B903 — переживший потолок опрос прерывается по-настоящему', () => {
  it('адаптер, проглотивший отмену и отдавший пустой список, даёт ошибку чтения, а не снятие', async () => {
    const posting = {
      id: 'cut:1',
      fingerprint: 'cut:1',
      title: 'Engineer',
      company: 'Firm',
      description: 'React, TypeScript '.repeat(20),
      requiredSkills: ['React'],
      url: 'https://cut.example/jobs/1',
      provenance: {
        sourceType: 'career_site' as const,
        sourceId: 'cut',
        sourceUrl: 'https://cut.example/jobs/1',
        observedAt: new Date().toISOString(),
      },
      publishedAt: new Date().toISOString(),
      status: 'active' as const,
    };
    let reads = 0;
    const engine = new MultiSourceVacancyEngine({
      sources: [source('cut', 'cut.example', 1)],
      companyLaneSourceTimeoutMs: 10,
      laneAbortMs: 30,
      fetcher: async () => {
        reads += 1;
        if (reads === 1) return [posting];
        await new Promise((resolve) => setTimeout(resolve, 60));
        return [];
      },
    } as ConstructorParameters<typeof MultiSourceVacancyEngine>[0]);
    const now = Date.now();

    await engine.syncDue(now);
    await engine.syncDue(now + 2 * 24 * 60 * 60 * 1_000);
    await new Promise((resolve) => setTimeout(resolve, 90));

    const [state] = engine.getSources();
    expect(state?.lastErrorMessage).toBe('vacancy_source_lane_aborted');
    expect(state?.itemsActiveTotal).toBe(1);
  });

  it('через laneAbortMs сигнал отменяет опрос, площадка помечена ошибкой и освобождена', async () => {
    const hung = source('hung', 'hung.example', 1);
    let late: (() => void) | undefined;
    const engine = new MultiSourceVacancyEngine({
      sources: [hung],
      companyLaneSourceTimeoutMs: 10,
      laneAbortMs: 40,
      fetcher: () =>
        new Promise((resolve) => {
          late = () => resolve([]);
        }),
    } as ConstructorParameters<typeof MultiSourceVacancyEngine>[0]);

    await engine.syncDue();
    expect(engine.getLastTickStats().timedOut).toBe(1);
    await new Promise((resolve) => setTimeout(resolve, 80));
    late?.();

    const [state] = engine.getSources();
    expect(state?.lastStatus).toBe('error');
    expect(state?.lastErrorMessage).toBe('vacancy_source_lane_aborted');

    await engine.syncDue();
    expect(engine.getLastTickStats().time.aborted).toBe(1);
  });
});

describe('B903 — площадка с неразрешимым адресом не занимает мест в такте', () => {
  it('после двух ENOTFOUND подряд доска проверяется не чаще раза в неделю', async () => {
    let calls = 0;
    const engine = new MultiSourceVacancyEngine({
      sources: [source('gone', 'gone.example', 1)],
      fetcher: async () => {
        calls += 1;
        throw new Error('fetch failed (ENOTFOUND)');
      },
    });
    const day = 24 * 60 * 60 * 1_000;
    let now = Date.now();
    for (let i = 0; i < 2; i += 1) {
      await engine.syncDue(now);
      now += 2 * day;
    }
    expect(calls).toBe(2);
    await engine.syncDue(now);
    expect(calls).toBe(2);
    await engine.syncDue(now + 6 * day);
    expect(calls).toBe(3);
  });
});

describe('B911 — Paycom: все доски на одном хосте', () => {
  const boards = () =>
    Array.from({ length: 30 }, (_, i) => source(`pc-${i}`, 'www.paycomonline.net', 1));

  it('берёт восемь досок за такт без ключа очереди', async () => {
    const synced: string[] = [];
    const engine = new MultiSourceVacancyEngine({
      sources: boards(),
      fetcher: async (s) => {
        synced.push(s.id);
        return [];
      },
    });

    await engine.syncDue();

    expect(synced).toHaveLength(8);
  });

  it('после 403 хост отдыхает', async () => {
    let calls = 0;
    const engine = new MultiSourceVacancyEngine({
      sources: boards(),
      fetcher: async () => {
        calls += 1;
        throw new Error('vacancy_source_unreachable: 403');
      },
    });

    await engine.syncDue();
    await engine.syncDue();

    expect(calls).toBe(8);
  });
});
