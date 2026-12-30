import { describe, expect, it } from 'vitest';
import {
  judgeLinkOutcome,
  probeVacancyLinks,
  createHttpLinkProbe,
  sampleForLinkCheck,
  type LinkProbeOutcome,
} from './linkLivenessProbe';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';

/**
 * B200 срез 2. Открывается ли ещё ссылка объявления — отдельный замер, и он
 * обязан быть осторожным: стена антибота и молчание сети смертью объявления не
 * являются. Проверки написаны по спецификациям тикета до кода.
 */

const NOW = Date.parse('2026-09-07T09:00:00.000Z');

function card(id: string, overrides: Partial<UnifiedVacancy> = {}): UnifiedVacancy {
  return {
    id,
    fingerprint: id,
    title: 'Инженер',
    company: 'Настоящий работодатель',
    description: 'Описание',
    requiredSkills: [],
    url: `https://example.test/${id}`,
    provenance: {
      sourceType: 'rss',
      sourceId: 'src-test',
      sourceUrl: `https://example.test/${id}`,
      observedAt: new Date(NOW).toISOString(),
    },
    publishedAt: new Date(NOW - 24 * 60 * 60 * 1000).toISOString(),
    status: 'active',
    ...overrides,
  };
}

function cards(count: number): UnifiedVacancy[] {
  return Array.from({ length: count }, (_, index) => card(`v${index + 1}`));
}

describe('B200 · приговор одной ссылке', () => {
  it('считает объявление снятым только на 404 и 410', () => {
    expect(judgeLinkOutcome({ status: 404 }).verdict).toBe('gone');
    expect(judgeLinkOutcome({ status: 410 }).verdict).toBe('gone');
  });

  it('называет ссылку открытой на любом успешном ответе', () => {
    expect(judgeLinkOutcome({ status: 200 }).verdict).toBe('open');
    expect(judgeLinkOutcome({ status: 301 }).verdict).toBe('open');
  });

  it('не хоронит объявление за стеной антибота и за отказом сервера', () => {
    for (const status of [401, 403, 405, 429, 500, 503]) {
      expect(judgeLinkOutcome({ status }).verdict, `status ${status}`).toBe('unknown');
    }
  });

  it('не хоронит объявление за молчанием сети', () => {
    const judged = judgeLinkOutcome({ error: 'ETIMEDOUT' });
    expect(judged.verdict).toBe('unknown');
    expect(judged.reason).toContain('ETIMEDOUT');
  });

  it('называет причину числом ответа, а не машинным кодом', () => {
    expect(judgeLinkOutcome({ status: 404 }).reason).toContain('404');
  });
});

describe('B200 · выборка для проверки ссылок', () => {
  it('берёт записи по всей ленте, а не только начало', () => {
    const sample = sampleForLinkCheck(cards(100), 5);
    expect(sample).toHaveLength(5);
    expect(sample.map((v) => v.id)).toEqual(['v1', 'v21', 'v41', 'v61', 'v81']);
  });

  it('не проверяет записи без ссылки — проверять там нечего', () => {
    const sample = sampleForLinkCheck([card('v1', { url: '' }), card('v2')], 10);
    expect(sample.map((v) => v.id)).toEqual(['v2']);
  });

  it('не ходит по внутренним адресам, пришедшим с чужой площадки', () => {
    const sample = sampleForLinkCheck(
      [
        card('v1', { url: 'http://127.0.0.1:8080/admin' }),
        card('v2', { url: 'http://169.254.169.254/latest/meta-data/' }),
        card('v3', { url: 'http://10.0.0.5/vacancy' }),
        card('v4', { url: 'http://localhost/vacancy' }),
        card('v5', { url: 'file:///etc/passwd' }),
        card('v6'),
      ],
      10,
    );
    expect(sample.map((v) => v.id)).toEqual(['v6']);
  });

  it('отдаёт всё, когда записей меньше выборки', () => {
    expect(sampleForLinkCheck(cards(3), 10)).toHaveLength(3);
  });
});

describe('B200 · обход ссылок площадки', () => {
  it('называет свой знаменатель и из скольких записей взята выборка', async () => {
    const answers: Record<string, LinkProbeOutcome> = {
      'https://example.test/v1': { status: 200 },
      'https://example.test/v21': { status: 404 },
      'https://example.test/v41': { status: 403 },
      'https://example.test/v61': { status: 200 },
      'https://example.test/v81': { status: 410 },
    };
    const { census, goneVacancyIds } = await probeVacancyLinks(
      cards(100),
      async (url) => answers[url] ?? { error: 'unexpected url' },
      { sample: 5, nowMs: NOW },
    );

    expect(census).toMatchObject({
      checkedAt: new Date(NOW).toISOString(),
      open: 2,
      gone: 2,
      unknown: 1,
      checked: 5,
      sampledFrom: 100,
    });
    expect(goneVacancyIds).toEqual(['v21', 'v81']);
  });

  it('не возвращает мёртвыми те записи, чей ответ ничего не доказал', async () => {
    const { census, goneVacancyIds } = await probeVacancyLinks(
      cards(4),
      async () => ({ status: 429 }),
      { sample: 4, nowMs: NOW },
    );
    expect(census.unknown).toBe(4);
    expect(census.gone).toBe(0);
    expect(goneVacancyIds).toEqual([]);
  });

  it('переживает исключение самой пробы, не роняя обход', async () => {
    const { census } = await probeVacancyLinks(
      cards(2),
      async (url) => {
        if (url.endsWith('v1')) throw new Error('socket hang up');
        return { status: 200 };
      },
      { sample: 2, nowMs: NOW },
    );
    expect(census).toMatchObject({ open: 1, unknown: 1, checked: 2 });
  });

  it('не ходит в сеть, когда проверять нечего', async () => {
    let calls = 0;
    const { census } = await probeVacancyLinks(
      [card('v1', { url: '' })],
      async () => {
        calls += 1;
        return { status: 200 };
      },
      { sample: 5, nowMs: NOW },
    );
    expect(calls).toBe(0);
    expect(census).toMatchObject({ checked: 0, sampledFrom: 1 });
  });
});

describe('B891 · переход, сохранивший id вакансии', () => {
  const url = 'https://teachstone.com/careers/5274830007?gh_jid=5274830007';
  const verdictOf = (location: string) => judgeLinkOutcome({ status: 301, location }, url).verdict;

  it('id остался в параметре — это не переход на список', () => {
    expect(verdictOf('https://teachstone.com/careers/?gh_jid=5274830007')).toBe('open');
  });

  it('id пропал — это список', () => {
    expect(verdictOf('https://teachstone.com/careers/')).toBe('gone');
  });
});

describe('B200 · проба по сети', () => {
  it('спрашивает только заголовки, а тело не тянет', async () => {
    const calls: Array<{ url: string; method?: string }> = [];
    const redirects: string[] = [];
    const probe = createHttpLinkProbe({
      fetchImpl: async (url, init) => {
        calls.push({ url: String(url), method: init?.method });
        redirects.push(String(init?.redirect));
        return new Response(null, { status: 200 });
      },
    });

    expect(await probe('https://example.test/v1')).toEqual({ status: 200 });
    expect(calls).toEqual([{ url: 'https://example.test/v1', method: 'HEAD' }]);
    expect(redirects).toEqual(['manual']);
  });

  it('перепроверяет запросом страницы, когда площадка не принимает HEAD', async () => {
    const methods: string[] = [];
    const probe = createHttpLinkProbe({
      fetchImpl: async (_url, init) => {
        methods.push(init?.method ?? 'GET');
        return new Response(null, { status: methods.length === 1 ? 405 : 200 });
      },
    });

    expect(await probe('https://example.test/v1')).toEqual({ status: 200 });
    expect(methods).toEqual(['HEAD', 'GET']);
  });

  it('спрашивает сразу страницу, когда нужен только GET', async () => {
    const methods: string[] = [];
    const probe = createHttpLinkProbe({
      getOnly: true,
      fetchImpl: async (_url, init) => {
        methods.push(init?.method ?? 'GET');
        return new Response(null, { status: 200 });
      },
    });

    expect(await probe('https://example.test/v1')).toEqual({ status: 200 });
    expect(methods).toEqual(['GET']);
  });

  // pinpoint и paylocity отвечают на HEAD 404, а на GET той же открытой вакансии — 200 (16.12).
  it.each([404, 410])('не верит %i на HEAD без запроса страницы', async (refusal) => {
    const probe = createHttpLinkProbe({
      fetchImpl: async (_url, init) =>
        new Response(null, { status: init?.method === 'HEAD' ? refusal : 200 }),
    });

    expect(await probe('https://example.test/v1')).toEqual({ status: 200 });
  });

  // paylocity: закрытая вакансия — 302 на /JobNotFound; amazon: 301 на другой узел (17.12).
  it.each(['/Recruiting/Jobs/JobNotFound', 'https://elsewhere.test/jobs/1'])(
    'после 404 на HEAD переход %s не делает вакансию открытой',
    async (location) => {
      const probe = createHttpLinkProbe({
        fetchImpl: async (_url, init) =>
          init?.method === 'HEAD'
            ? new Response(null, { status: 404 })
            : new Response(null, { status: 302, headers: { location } }),
      });

      expect(await probe('https://example.test/v1')).toEqual({ status: 404 });
    },
  );

  // B909: Indeed отдаёт http → 301 на https, а там 403: переход на тот же адрес не «открыта».
  it('после перехода с http на тот же https отвечает вторая страница', async () => {
    const probe = createHttpLinkProbe({
      fetchImpl: async (url) =>
        String(url).startsWith('http:')
          ? new Response(null, {
              status: 301,
              headers: { location: 'https://example.test/v1' },
            })
          : new Response(null, { status: 403 }),
    });

    const outcome = await probe('http://example.test/v1');
    expect(outcome).toEqual({ status: 403 });
    expect(judgeLinkOutcome(outcome, 'http://example.test/v1').verdict).toBe('unknown');
  });

  it('называет причину, когда ответа нет вовсе', async () => {
    const probe = createHttpLinkProbe({
      fetchImpl: async () => {
        throw new Error('The operation was aborted due to timeout');
      },
    });

    expect(await probe('https://example.test/v1')).toEqual({
      error: 'The operation was aborted due to timeout',
    });
  });
});

describe('Career Ops · HTML evidence', () => {
  it.each([
    ['<title>Just a moment...</title>', 'unknown'],
    ['<h1>This job is no longer available.</h1>', 'gone'],
    ['<title>Senior engineer</title><footer>This job is no longer available.</footer>', 'open'],
    ['<link rel="canonical" href="/acme/jobs/234567">', 'unknown'],
  ])('judges ATS HTTP 200 using the job page: %s', async (html, verdict) => {
    const probe = createHttpLinkProbe({
      fetchImpl: async (_url, init) => {
        expect(init?.method).toBe('GET');
        expect(init?.redirect).toBe('manual');
        return new Response(html, { headers: { 'content-type': 'text/html' } });
      },
    });
    const url = 'https://job-boards.greenhouse.io/acme/jobs/123456';
    expect(judgeLinkOutcome(await probe(url), url).verdict).toBe(verdict);
  });
});

describe('B878 · адрес Workday без имени доски', () => {
  const siteless = 'https://darktrace.wd3.myworkdayjobs.com/job/Cambridge/Engineer_JR1';
  const withSite =
    'https://darktrace.wd3.myworkdayjobs.com/DarktaceExternal/job/Cambridge/Engineer_JR1';

  it('не снимает по 404 и 410 адрес без доски', () => {
    for (const status of [404, 410])
      expect(judgeLinkOutcome({ status }, siteless).verdict).toBe('unknown');
  });

  it('снимает по 404 адрес с доской', () => {
    expect(judgeLinkOutcome({ status: 404 }, withSite).verdict).toBe('gone');
  });
});

describe('B878 · сбой сети и защита частоты не закрывают вакансию', () => {
  it('429, DNS и таймаут остаются «неизвестно»', () => {
    const url = 'https://careers-acme.icims.com/jobs/1/engineer/job';
    expect(judgeLinkOutcome({ status: 429 }, url).verdict).toBe('unknown');
    expect(judgeLinkOutcome({ error: 'getaddrinfo ENOTFOUND' }, url).verdict).toBe('unknown');
    expect(judgeLinkOutcome({ error: 'The operation was aborted' }, url).verdict).toBe('unknown');
  });
});
