import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { resolveApplyTarget } from '../../domain/applyTarget/applyTarget';
import { createFeedClient } from '../freehire/feedClient';
import {
  fetchFreehireFeed,
  FREEHIRE_FEED_SOURCES,
  freehireFeedFor,
} from '../freehire/freehireFeeds';
import { confirmsLiveness, sourceKind } from '../poolLiveness';
import { isCancelled, mailto } from './build';
import { fileCursorStore, memoryCursorStore } from './cursorStore';
import { euresApplyUrl, euresPlan } from './eures';
import { PLATFORM_IDS, platformCap, platformEnabled } from './flags';
import { jobBankPlan, readJobBankCards, readJobBankDetail } from './jobbankCanada';
import { jobtechPlan } from './jobtech';
import { shinePlan } from './sitemapPlatforms';
import { DEFAULT_LIMITS, readPortion, type PlatformPlan } from './partitionReader';
import { splitWindow } from './timeWindows';
import { trudvsemPlan } from './trudvsem';

const NOW = Date.parse('2026-12-24T00:00:00.000Z');

/** Отвечает по первому совпавшему куску адреса; незнакомый адрес — 404. */
function site(routes: Record<string, unknown>) {
  const asked: string[] = [];
  const client = createFeedClient({
    fetchImpl: (async (input: string | URL | Request) => {
      const url = String(input);
      asked.push(url);
      const key = Object.keys(routes).find((part) => url.includes(part));
      if (!key) return new Response('no', { status: 404 });
      const body = routes[key];
      return new Response(typeof body === 'string' ? body : JSON.stringify(body));
    }) as typeof fetch,
    sleep: async () => {},
    retries: 0,
  });
  return { client, asked };
}

function read<P, I>(plan: PlatformPlan<P, I>, routes: Record<string, unknown>) {
  const { client } = site(routes);
  return readPortion({
    plan,
    store: memoryCursorStore(),
    client,
    context: { observedAt: new Date(NOW).toISOString(), sourceName: 'Test' },
    sourceId: 'src-fh-test',
    limits: DEFAULT_LIMITS,
    now: () => NOW,
  });
}

const PARAGRAPH = 'Start of the text. Middle of the text. End of the text.';

describe('флаги площадок', () => {
  it('по умолчанию включены только названные с потолком, `off` выключает', () => {
    expect(platformEnabled('jobtech', {})).toBe(true);
    expect(platformEnabled('jobtech', { OPENQAREER_PLATFORM_JOBTECH: 'off' })).toBe(false);
    expect(platformEnabled('trudvsem', {})).toBe(true);
    expect(platformEnabled('trudvsem', { OPENQAREER_PLATFORM_TRUDVSEM: 'off' })).toBe(false);
    expect(platformCap('trudvsem', {})).toBe(28_000);
    expect(platformEnabled('jobbankca', {})).toBe(false);
    expect(platformCap('jobtech', {})).toBe(52_000);
    expect(platformCap('eures', {})).toBe(2_000);
    expect(platformEnabled('jobtech', { OPENQAREER_PLATFORM_JOBTECH: 'on' })).toBe(true);
    for (const id of PLATFORM_IDS.filter((p) => p === 'jobbankca')) {
      expect(FREEHIRE_FEED_SOURCES.find((s) => s.id === `src-fh-${id}`)?.enabled).toBe(false);
      expect(sourceKind(`src-fh-${id}`).kind).toBe('aggregator');
    }
  });

  it('потолок из кода, меняется переменной', () => {
    expect(platformCap('jobbankca', {})).toBe(100_000);
    expect(platformCap('eures', { OPENQAREER_PLATFORM_EURES_MAX: '500' })).toBe(500);
  });
});

describe('снятие по обходу', () => {
  it('Job Bank и «Работа России» обходом не снимают', () => {
    expect(jobBankPlan.dropsByWalk).toBe(false);
    expect(trudvsemPlan.dropsByWalk).toBe(false);
  });
});

describe('место обхода', () => {
  it('переживает перезапуск в файле рядом с базой; битый файл — обход заново', () => {
    const dir = mkdtempSync(join(tmpdir(), 'oq-cursor-'));
    const path = join(dir, 'cursors.json');
    const cursor = {
      stack: ['a'],
      page: 3,
      cycleStartedAt: 'x',
      dirty: false,
      seen: 1,
      failures: 0,
    };
    fileCursorStore(path).save('src', cursor);
    expect(fileCursorStore(path).load('src')).toEqual(cursor);
    expect(fileCursorStore(join(dir, 'none.json')).load('src')).toBeUndefined();
    rmSync(dir, { recursive: true, force: true });
  });
});

describe('JobTech', () => {
  const hit = {
    id: '1',
    headline: 'Engineer',
    webpage_url: 'https://arbetsformedlingen.se/platsbanken/annonser/1',
    description: { text: PARAGRAPH },
    must_have: { skills: [{ label: 'Kotlin' }] },
    employer: { name: 'Acme AB' },
    workplace_address: { municipality: 'Luleå', country: 'Sverige' },
    publication_date: '2026-12-23T10:00:00',
    application_details: { email: 'jobs@acme.se' },
  };

  it('собирает весь текст, требования и адрес отклика', async () => {
    const result = await read(jobtechPlan, {
      'jobsearch.api': { total: { value: 1 }, hits: [hit] },
    });
    const [vacancy] = result.vacancies;
    expect(vacancy?.fullDescription).toContain('End of the text');
    expect(vacancy?.fullDescription).toContain('Kotlin');
    expect(vacancy?.applyUrl).toBe('mailto:jobs@acme.se');
    expect(resolveApplyTarget({ vacancy: vacancy! })).toMatchObject({
      channel: 'email',
      email: 'jobs@acme.se',
    });
  });

  it('отрезок времени делится пополам, свежая половина сверху', () => {
    const [older, newer] = splitWindow({
      from: '2026-01-01T00:00:00Z',
      to: '2026-01-03T00:00:00Z',
    })!;
    expect(older).toEqual({ from: '2026-01-01T00:00:00Z', to: '2026-01-02T00:00:00Z' });
    expect(newer!.to).toBe('2026-01-03T00:00:00Z');
    expect(
      splitWindow({ from: '2026-01-01T00:00:00Z', to: '2026-01-01T00:00:30Z' }),
    ).toBeUndefined();
  });
});

describe('EURES', () => {
  it('берёт текст и инструкцию отклика из карточки', async () => {
    const result = await read(
      { ...euresPlan, roots: () => [{ country: 'de' }] },
      {
        'jv-search/search': {
          numberRecords: 1,
          jvs: [
            {
              id: 'x1',
              title: 'Dev',
              description: 'short',
              creationDate: NOW - 1000,
              employer: null,
              locationMap: { DE: ['DE212'] },
            },
          ],
        },
        'jv/id/x1': {
          preferredLanguage: 'de',
          jvProfiles: {
            de: {
              description: PARAGRAPH,
              employer: { name: '12K Media' },
              applicationInstructions: ['Bewerben: https://jobs.example.de/p?a=1&amp;b=2.'],
            },
          },
        },
      },
    );
    const [vacancy] = result.vacancies;
    expect(vacancy?.company).toBe('12K Media');
    expect(vacancy?.fullDescription).toContain('End of the text');
    expect(vacancy?.applyUrl).toBe('https://jobs.example.de/p?a=1&b=2');
  });

  it('почта в инструкции — отклик письмом', () => {
    expect(euresApplyUrl(['Send to hr@firma.pl please'])).toBe('mailto:hr@firma.pl');
    expect(euresApplyUrl(['By phone'])).toBeUndefined();
  });

  it('номер Bundesagentur с косой чертой кодируется дважды: иначе открывается поиск', () => {
    const ba = 'https://www.arbeitsagentur.de/jobsuche/jobdetail/';
    const direct = `${ba}13319-907983%252F1_10886CS-S`;
    for (const given of ['13319-907983/1_10886CS-S', '13319-907983%2F1_10886CS-S'])
      expect(euresApplyUrl([`Details: <a href="${ba}${given}">x</a>`])).toBe(direct);
    expect(euresApplyUrl([`Apply ${direct}`])).toBe(direct);
    expect(euresApplyUrl([`${ba}10001-1004210994-S`])).toBe(`${ba}10001-1004210994-S`);
  });

  it('ссылка на поиск Bundesagentur не берётся: отклик ведёт на страницу EURES', () => {
    for (const link of [
      'https://www.arbeitsagentur.de/jobsuche/',
      'https://www.arbeitsagentur.de/jobsuche/suche?was=Koch',
      'https://www.arbeitsagentur.de/jobsuche/jobdetail/',
    ])
      expect(euresApplyUrl([`Bewerbung: ${link}`])).toBeUndefined();
    const other = 'https://www.arbeitsagentur.de/vor-ort/mannheim';
    expect(euresApplyUrl([other])).toBe(other);
  });

  it('крупная страна дробится по группам ISCO, группа — нет', () => {
    expect(euresPlan.split?.({ country: 'de' })!.length).toBeGreaterThan(30);
    expect(euresPlan.split?.({ country: 'de', isco: '52' })).toBeUndefined();
  });
});

const LIST = `<article id="a"><a href="/jobsearch/jobposting/5;jsessionid=z?x=1"><h3>
<span class="noctitle"> physiotherapist
</span></h3><ul><li class="date">December 23, 2026
</li><li class="business">REHAB &amp; WELLNESS</li>
<li class="location"><span class="fas"></span> <span class="wb-inv">Location</span>
  Coquitlam (BC)</li></ul></a></article>`;

const DETAIL = `<div typeof="JobPosting"><span property="title">physiotherapist</span>
<h2 class="subtitle">Job details</h2><span class="hidden" property="description">duplicate</span>
<span property="minValue" content="47.00">47</span><span property="maxValue" content="49.00">49</span>
<span property="unitText" class="hidden">HOUR</span>
<div property="responsibilities"><h4>Tasks</h4><p>Assess patients</p></div>
<div property="jobBenefits"><p>Dental plan</p></div>
<div class="job-posting-detail-apply"><h3>Who can apply</h3></div>
<div id="applynow" class="job-posting-detail-apply">hidden form</div>
<p property="validThrough">2027-01-06</p></div>`;

describe('Job Bank', () => {
  it('читает карточки выдачи', () => {
    expect(readJobBankCards(LIST)).toEqual([
      {
        id: '5',
        title: 'physiotherapist',
        company: 'REHAB & WELLNESS',
        location: 'Coquitlam (BC)',
        date: 'December 23, 2026',
      },
    ]);
  });

  it('берёт все разделы страницы без меню отклика и повторов', () => {
    const { full, salary } = readJobBankDetail(DETAIL);
    expect(full).toContain('Assess patients');
    expect(full).toContain('Dental plan');
    expect(full).toContain('Who can apply');
    expect(full).toContain('2027-01-06');
    expect(full).not.toContain('hidden form');
    expect(full).not.toContain('duplicate');
    expect(salary).toEqual({ from: 47, to: 49, period: 'hour' });
  });

  it('перепечатку с чужого сайта с обрезанным текстом не берёт', async () => {
    const external = '<a id="externalJobLink" href="https://www.civicjobs.ca/jobs?id=1">apply</a>';
    const result = await read(jobBankPlan, {
      'jobsearch?sort=D&page=1': LIST.replace('jobposting/5;', 'jobposting/6;'),
      jobposting: external,
      'jobsearch?sort=D&page=2': '<html></html>',
    });
    expect(result.vacancies).toEqual([]);
  });

  it('отдаёт вакансию со ссылкой на страницу и полным текстом', async () => {
    const [vacancy] = (
      await read(jobBankPlan, { 'jobsearch?sort=D&page=1': LIST, jobposting: DETAIL })
    ).vacancies;
    expect(vacancy?.url).toBe('https://www.jobbank.gc.ca/jobsearch/jobposting/5');
    expect(vacancy?.fullDescription).toContain('Dental plan');
    expect(vacancy?.salary?.currency).toBe('CAD');
  });
});

describe('Работа России целиком', () => {
  const row = (id: string) => ({
    vacancy: {
      id,
      'job-name': 'Токарь',
      company: { name: 'Завод', email: 'secret@zavod.ru' },
      duty: 'Точить',
      conditions: 'Вредные',
      term: [{ text: 'Соцпакет' }],
      vac_url: `https://trudvsem.ru/vacancy/card/1/${id}`,
      'creation-date': '2026-12-23',
    },
  });

  it('читает свежее окно и продолжает обход; контакты не берёт', async () => {
    const { client, asked } = site({
      'modifiedFrom=2019': { meta: { total: 1 }, results: { vacancies: [row('old')] } },
      modifiedFrom: { meta: { total: 1 }, results: { vacancies: [row('new')] } },
    });
    const result = await readPortion({
      plan: trudvsemPlan,
      store: memoryCursorStore(),
      client,
      context: { observedAt: new Date(NOW).toISOString(), sourceName: 'Работа' },
      sourceId: 'src-trudvsem',
      limits: DEFAULT_LIMITS,
      now: () => NOW,
    });
    expect(result.vacancies.map((v) => v.id)).toEqual(['src-trudvsem:new', 'src-trudvsem:old']);
    expect(result.vacancies[0]?.fullDescription).toContain('Вредные');
    expect(result.vacancies[0]?.fullDescription).toContain('Соцпакет');
    expect(JSON.stringify(result.vacancies)).not.toContain('secret@');
    expect(asked[0]).toContain('modifiedFrom=2026-12-22T00');
  });
});

describe('живость и отклик', () => {
  it('JobTech подтверждает открытую вакансию, остальные площадки — нет', () => {
    expect(confirmsLiveness('src-fh-jobtech')).toBe(true);
    expect(confirmsLiveness('src-fh-eures')).toBe(true);
    expect(confirmsLiveness('src-fh-jobbankca')).toBe(false);
  });

  it('в mailto попадает ровно один адрес без параметров', () => {
    expect(mailto(' hr@acme.se ')).toBe('mailto:hr@acme.se');
    for (const bad of ['a@x.pl, b@x.pl', 'a@x.pl?bcc=b@y.pl', 'a@x.pl;b@x.pl', 'x.pl', ''])
      expect(mailto(bad)).toBeUndefined();
    expect(euresApplyUrl(['mailto:a@x.pl?bcc=b@y.pl'])).toBeUndefined();
  });

  it('отмена отличается от таймаута', () => {
    expect(isCancelled(Object.assign(new Error('x'), { name: 'AbortError' }))).toBe(true);
    expect(isCancelled(Object.assign(new Error('x'), { name: 'TimeoutError' }))).toBe(false);
  });
});

describe('прежняя запись — только включённым площадкам', () => {
  async function asked(sourceId: string): Promise<number> {
    let calls = 0;
    const { client } = site({ '': { jobs: [], hits: [], total: { value: 0 }, results: [] } });
    await fetchFreehireFeed(sourceId, 'x', client, () => {
      calls += 1;
      return undefined;
    }).catch(() => undefined);
    return calls;
  }

  it('обычной ленте и выключенной площадке она не передаётся', async () => {
    const seen: unknown[] = [];
    const feed = freehireFeedFor('src-fh-jobindex')!;
    const list = vi.spyOn(feed, 'list').mockImplementation(async (...args) => {
      seen.push(args[3]);
      return { vacancies: [], partial: true };
    });
    await fetchFreehireFeed('src-fh-jobindex', 'x', undefined, () => undefined);
    list.mockRestore();
    expect(seen).toEqual([undefined]);
    expect(await asked('src-fh-jobtech')).toBe(0);
  });
});

const posting = (extra: Record<string, unknown> = {}) =>
  `<script type="application/ld+json">${JSON.stringify({
    '@type': 'JobPosting',
    title: 'Engineer',
    hiringOrganization: { name: 'Acme' },
    description: `<p>${PARAGRAPH}</p> null null`,
    datePosted: '2026-12-20',
    jobLocation: [{ address: { addressLocality: 'Pune', addressCountry: 'IN' } }],
    ...extra,
  })}</script>`;

const SHINE_INDEX =
  '<sitemapindex><sitemap><loc>https://www.shine.com/sitemaps/all_jd_1_sitemap.xml</loc></sitemap>' +
  '<sitemap><loc>https://www.shine.com/sitemaps/blog_sitemap.xml</loc></sitemap></sitemapindex>';
const SHINE_FILE =
  '<urlset><url><loc>https://www.shine.com/jobs/dev/acme/11</loc><lastmod>2026-12-20</lastmod></url>' +
  '<url><loc>https://www.shine.com/jobs/old/acme/12</loc><lastmod>2026-01-01</lastmod></url></urlset>';

describe('площадки по sitemap', () => {
  it('идёт из индекса только по файлам вакансий и берёт полный текст свежих', async () => {
    const result = await read(shinePlan, {
      'index-all-sitemap': SHINE_INDEX,
      all_jd_1_sitemap: SHINE_FILE,
      '/jobs/dev/acme/11': posting(),
    });
    expect(result.vacancies).toHaveLength(1);
    const [vacancy] = result.vacancies;
    expect(vacancy?.company).toBe('Acme');
    expect(vacancy?.location).toBe('Pune, IN');
    expect(vacancy?.fullDescription).toBe(PARAGRAPH);
  });

  it('вакансию с вышедшим сроком не берёт', async () => {
    const result = await read(shinePlan, {
      'index-all-sitemap': SHINE_INDEX,
      all_jd_1_sitemap: SHINE_FILE,
      '/jobs/dev/acme/11': posting({ validThrough: '2026-12-01' }),
    });
    expect(result.vacancies).toEqual([]);
  });

  it('отказ площадки на странице вакансии не выдаётся за пустую выдачу', async () => {
    const { client } = site({ 'index-all-sitemap': SHINE_INDEX, all_jd_1_sitemap: SHINE_FILE });
    const blocked = {
      ...client,
      getText: async () => Promise.reject(new Error('403 www.shine.com')),
    };
    await expect(
      readPortion({
        plan: shinePlan,
        store: memoryCursorStore(),
        client: blocked,
        context: { observedAt: new Date(NOW).toISOString(), sourceName: 'Test' },
        sourceId: 'src-fh-test',
        limits: DEFAULT_LIMITS,
        now: () => NOW,
      }),
    ).rejects.toThrow('403');
  });
});

describe('sitemap: чужие файлы', () => {
  it('файл с другого адреса из индекса не открывается', async () => {
    const foreign = 'https://evil.example/sitemaps/all_jd_9_sitemap.xml';
    const { client, asked } = site({
      'index-all-sitemap': SHINE_INDEX.replace(
        '</sitemapindex>',
        `<sitemap><loc>${foreign}</loc></sitemap></sitemapindex>`,
      ),
      all_jd_1_sitemap: SHINE_FILE,
      '/jobs/dev/acme/11': posting(),
    });
    await readPortion({
      plan: shinePlan,
      store: memoryCursorStore(),
      client: { ...client, pause: async () => {} },
      context: { observedAt: new Date(NOW).toISOString(), sourceName: 'Test' },
      sourceId: 'src-fh-test',
      limits: DEFAULT_LIMITS,
      now: () => NOW,
    });
    expect(asked).not.toContain(foreign);
    expect(asked.some((url) => url.includes('all_jd_1_sitemap'))).toBe(true);
  });
});
