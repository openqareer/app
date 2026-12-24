import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveApplyTarget } from '../../domain/applyTarget/applyTarget';
import { createFeedClient } from '../freehire/feedClient';
import { FREEHIRE_FEED_SOURCES } from '../freehire/freehireFeeds';
import { sourceKind } from '../poolLiveness';
import { cbopPlan, plSalary } from './cbop';
import { fileCursorStore, memoryCursorStore } from './cursorStore';
import { euresApplyUrl, euresPlan } from './eures';
import { PLATFORM_IDS, platformCap, platformEnabled } from './flags';
import { jobBankPlan, readJobBankCards, readJobBankDetail } from './jobbankCanada';
import { jobtechPlan } from './jobtech';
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
  it('без переменной выключены и в реестре, включается `on`', () => {
    expect(platformEnabled('jobtech', {})).toBe(false);
    expect(platformEnabled('jobtech', { OPENQAREER_PLATFORM_JOBTECH: 'on' })).toBe(true);
    for (const id of PLATFORM_IDS.filter((p) => p !== 'trudvsem')) {
      expect(FREEHIRE_FEED_SOURCES.find((s) => s.id === `src-fh-${id}`)?.enabled).toBe(false);
      expect(sourceKind(`src-fh-${id}`).kind).toBe('aggregator');
    }
  });

  it('потолок по умолчанию 100 тысяч, меняется переменной', () => {
    expect(platformCap('eures', {})).toBe(100_000);
    expect(platformCap('eures', { OPENQAREER_PLATFORM_EURES_MAX: '500' })).toBe(500);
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
      emitted: 1,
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

describe('CBOP', () => {
  const list = {
    payload: {
      ofertyPracyPage: {
        totalElements: 1,
        last: true,
        content: [
          {
            id: 'abc',
            stanowisko: 'Opiekun',
            pracodawca: 'DPS',
            miejscePracy: 'Wronki',
            dataDodaniaCbop: '23.12.2026',
            wynagrodzenie: 'od 5 110 PLN',
            zakresObowiazkow: 'Opieka',
            email: 'dps@example.pl',
          },
        ],
      },
    },
  };
  const detail = {
    payload: {
      warunki: { zakresObowiazkow: 'Opieka nad osobami', inneInformacje: 'Koniec oferty' },
      wymagania: { wyksztalcenie: ['średnie'] },
      pracodawca: { email: 'dps@example.pl', sposobAplikowania: 'bezpośrednio do pracodawcy' },
    },
  };

  it('берёт все разделы карточки, зарплату и почту', async () => {
    const result = await read(cbopPlan, { wyszukiwanie: list, 'szczegoly/abc': detail });
    const [vacancy] = result.vacancies;
    for (const part of ['Opieka nad osobami', 'średnie', 'Koniec oferty', 'do pracodawcy'])
      expect(vacancy?.fullDescription).toContain(part);
    expect(vacancy?.salary).toMatchObject({ from: 5110, currency: 'PLN' });
    expect(vacancy?.applyUrl).toBe('mailto:dps@example.pl');
  });

  it('карточка не открылась — вакансия с текстом списка без полного', async () => {
    const [vacancy] = (await read(cbopPlan, { wyszukiwanie: list })).vacancies;
    expect(vacancy?.description).toContain('Opieka');
    expect(vacancy?.fullDescription).toBeUndefined();
  });

  it('разбирает зарплату с диапазоном и копейками', () => {
    expect(plSalary('od 30,50 PLN do 35 PLN')).toEqual({ from: 30.5, to: 35, currency: 'PLN' });
    expect(plSalary('')).toBeUndefined();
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
    expect(asked[0]).toContain('modifiedFrom=2026-12-23T22');
  });
});
