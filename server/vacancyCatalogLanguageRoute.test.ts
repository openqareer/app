import { beforeAll, describe, expect, it, vi } from 'vitest';
import { config, noSessions, successProvider } from './appTestHarness';
import { buildApp } from './app';
import { TITLE_SEARCH_MAX } from './routes/vacancyCatalogRoutes';
import { SqliteCandidateStore } from './data/sqliteCandidateStore';
import { MultiSourceVacancyEngine } from './vacancies/multiSourceVacancyEngine';
import type { UnifiedVacancy } from './domain/unifiedVacancy';
import { MemoryVacancyPoolStore } from './vacancies/memoryVacancyPoolStore';
import { encodeFrom } from './vacancies/catalogLanguageList';
import { CATALOG_LANGUAGES, type CatalogLanguage } from './vacancies/catalogLanguageRegions';
import { localizedSitemapPaths, siteLanguage } from '../shared/siteLanguages';

interface Sample {
  readonly title: string;
  readonly text: string;
  readonly location: string;
}

const ENGLISH =
  'We are looking for a developer to join our team and build the products that our customers use with us every day.';

const LOCAL: Readonly<Record<CatalogLanguage, Sample>> = {
  en: { title: 'Backend Engineer', location: 'London', text: ENGLISH },
  de: {
    title: 'Softwareentwickler (m/w/d)',
    location: 'Berlin',
    text: 'Wir suchen für unser Team eine Person, die mit uns an den Produkten arbeitet und die Verantwortung für die Qualität übernimmt.',
  },
  es: {
    title: 'Desarrollador de software',
    location: 'Madrid',
    text: 'Buscamos una persona para nuestro equipo que trabaje con nosotros en los productos de la empresa y con experiencia en el desarrollo.',
  },
  'pt-br': {
    title: 'Desenvolvedor de software',
    location: 'Sao Paulo',
    text: 'Buscamos uma pessoa para o nosso time que trabalhe com a gente nos produtos da empresa e com experiência em desenvolvimento.',
  },
  fr: {
    title: 'Développeur logiciel (H/F)',
    location: 'Paris',
    text: 'Nous recherchons une personne pour notre équipe qui travaille avec nous sur les produits de la société et des clients.',
  },
};

const FIRST = ['Acme', 'Globex', 'Initech', 'Umbrella', 'Hooli', 'Vandelay', 'Wonka', 'Stark'];
const SECOND = ['Labs', 'Works', 'Systems', 'Digital', 'Group', 'Soft', 'Cloud', 'Data'];

let counter = 0;

function vacancy(sample: Sample, overrides: Partial<UnifiedVacancy> = {}): UnifiedVacancy {
  const index = (counter += 1);
  const url = overrides.url ?? `https://boards.example.com/job/${index}`;
  const employer = `${FIRST[index % FIRST.length]} ${SECOND[Math.floor(index / FIRST.length) % SECOND.length]}`;
  // Похожие тексты движок склеил бы в одну вакансию: у каждой свой работодатель и свой хвост.
  const own = Array.from({ length: 30 }, (_, word) => `k${index}w${word}`).join(' ');
  return {
    id: `v${index}`,
    fingerprint: `f${index}`,
    title: sample.title,
    company: employer,
    location: sample.location,
    isRemote: sample.location === 'Remote',
    description: `${sample.text} ${own}`,
    requiredSkills: ['React'],
    url,
    provenance: {
      sourceType: 'json_api',
      sourceId: 'src-remoteok',
      sourceUrl: url,
      observedAt: new Date().toISOString(),
    },
    publishedAt: new Date(Date.now() - index * 60_000).toISOString(),
    status: 'active',
    ...overrides,
  };
}

const many = (count: number, sample: Sample) =>
  Array.from({ length: count }, () => vacancy(sample));

const REMOTE: Sample = { title: 'Frontend Developer', location: 'Remote', text: ENGLISH };
const RUSSIAN: Sample = {
  title: 'Разработчик интерфейсов',
  location: 'Berlin',
  text: 'Мы ищем разработчика в нашу команду, который будет работать над продуктом.',
};

function pool(): UnifiedVacancy[] {
  return [
    ...CATALOG_LANGUAGES.flatMap((code) => many(8, LOCAL[code])),
    ...many(8, REMOTE),
    ...many(3, { ...LOCAL.en, location: 'Berlin' }),
    vacancy(RUSSIAN, { company: 'Quiet Harbor' }),
    vacancy(
      { ...LOCAL.de, title: 'Vertriebsleiter (m/w/d)' },
      { url: 'https://hh.ru/vacancy/101', company: 'Headhunter Only' },
    ),
    // Город записан другим своим именем: в списках Бенгалуру это «Bangalore».
    ...many(3, { ...LOCAL.en, location: 'Bangalore' }),
  ];
}

type App = Awaited<ReturnType<typeof buildApp>>;
let app: App;

async function build() {
  const store = new MemoryVacancyPoolStore();
  store.replaceSourceSlice('src-remoteok', pool());
  const engine = new MultiSourceVacancyEngine({ pool: store });
  engine.restore();
  const built = await buildApp({
    config,
    coachProvider: successProvider,
    candidateStore: new SqliteCandidateStore({
      databasePath: ':memory:',
      encryptionKey: config.dataEncryptionKey,
    }),
    authService: noSessions,
    serveStatic: false,
    multiSourceVacancyEngine: engine,
  });
  return { app: built, engine };
}

beforeAll(async () => {
  app = (await build()).app;
});

const get = (url: string) => app.inject({ method: 'GET', url });
const main = (html: string) => /<main id="main"[\s\S]*<\/main>/u.exec(html)?.[0] ?? '';
const CYRILLIC = /[\u0400-\u04FF]+/u;

/** Блоки, кнопки и поля по порядку: тег и класс, повторы подряд свёрнуты. */
function skeleton(html: string): string[] {
  const tokens = [
    ...main(html).matchAll(
      /<(section|form|div|nav|h1|h2|h3|button|input|label|details|table|ul|a)\b([^>]*)>/gu,
    ),
  ].map(([, tag, attributes]) => `${tag}.${/class="([^"]*)"/u.exec(attributes!)?.[1] ?? ''}`);
  return tokens.filter((token, index) => token !== tokens[index - 1]);
}

describe('B918: каталог на других языках', () => {
  it.each(CATALOG_LANGUAGES)('корень /%s открыт поиску и без русского текста', async (code) => {
    const response = await get(`/${code}/vacancies`);
    const html = response.body;

    expect(response.statusCode).toBe(200);
    expect(html).toContain(`<html lang="${siteLanguage(code).htmlLang}">`);
    expect(html).toContain(
      `<link rel="canonical" href="https://openqareer.com/${code}/vacancies">`,
    );
    expect(html).not.toContain('<meta name="robots"');
    for (const other of CATALOG_LANGUAGES) {
      expect(html).toContain(`href="https://openqareer.com/${other}/vacancies"`);
    }
    expect(CYRILLIC.exec(main(html))?.[0]).toBeUndefined();
    expect(main(html)).toContain(LOCAL[code].title);
    expect(html).not.toContain('Headhunter Only');
  });

  it('сначала вакансии на языке страницы, потом английские', async () => {
    const html = main((await get('/de/vacancies/berlin')).body);

    const german = html.indexOf(LOCAL.de.title);
    const english = html.indexOf(LOCAL.en.title);
    expect(german).toBeGreaterThan(0);
    expect(english).toBeGreaterThan(german);
    expect(html).not.toContain(RUSSIAN.title);
    expect(html).not.toContain('Vertriebsleiter');
  });

  it('список и карточка закрыты от роботов, ссылки остаются на своём языке', async () => {
    const list = await get('/de/vacancies/berlin');
    expect(list.body).toContain('<meta name="robots" content="noindex, follow">');
    expect(list.body).not.toContain('hreflang="de"');
    // Перевода инструментов и зарплат ещё нет: ссылок на русские страницы в тексте страницы нет.
    expect(main(list.body)).not.toMatch(/href="\/(tools|salaries)/u);
    const job = /href="(\/de\/vacancies\/job\/[^"]+)"/u.exec(list.body)?.[1];
    expect(job).toBeTruthy();

    const card = await get(job!);
    expect(card.statusCode).toBe(200);
    expect(card.body).toContain('<html lang="de">');
    expect(card.body).toContain('<meta name="robots" content="noindex, follow">');
    expect(card.body).not.toContain('"@type":"JobPosting"');
    expect(CYRILLIC.exec(main(card.body))?.[0]).toBeUndefined();
    expect(card.body).toContain('href="/de/vacancies"');
  });

  it('русская вакансия открывается только на русском адресе', async () => {
    const russian = (await get('/vacancies/berlin')).body;
    const path = /href="(\/vacancies\/job\/[^"]*quiet-harbor[^"]*)"/u.exec(russian)?.[1];
    expect(path).toBeTruthy();

    const response = await get(`/de${path}`);
    expect(response.statusCode).toBe(302);
    expect(response.headers.location).toBe(path);
  });

  it('профессия города под другим написанием открывается по адресу города', async () => {
    const response = await get('/en/vacancies/bengaluru/backend-engineer');
    expect(response.statusCode).toBe(200);
    expect(main(response.body)).toContain('Bangalore');
  });

  it('города другого языка нет: ведёт в корень этого языка', async () => {
    const response = await get('/de/vacancies/london');
    expect(response.statusCode).toBe(302);
    expect(response.headers.location).toBe('/de/vacancies');
  });

  it('блоки, кнопки и фильтры одинаковы на всех языках', async () => {
    const pages = await Promise.all(
      CATALOG_LANGUAGES.map(async (code) =>
        skeleton((await get(`/${code}/vacancies/remote`)).body),
      ),
    );

    expect(pages[0]!.length).toBeGreaterThan(20);
    for (const page of pages) expect(page).toEqual(pages[0]);
  });

  it('продолжение с конца списка остаётся в разделе и не выдаёт его за пустой', async () => {
    const from = encodeFrom({ berlin: { publishedMs: 0, key: '0' } });
    const response = await get(`/de/vacancies/berlin?from=${from}`);

    expect(response.statusCode).toBe(200);
    expect(response.body).toContain('<meta name="robots" content="noindex, follow">');
    expect(response.body).not.toContain(LOCAL.de.title);
  });

  it('испорченный параметр продолжения — это первая страница', async () => {
    const response = await get('/de/vacancies/berlin?from=zzz');

    expect(response.body).toContain(LOCAL.de.title);
  });

  it('фильтр зарплаты считает в валюте страницы', async () => {
    const response = await get('/de/vacancies/berlin?salary=4000');
    expect(response.statusCode).toBe(200);
    expect(response.body).toContain('€');
    expect(response.body).toContain('<meta name="robots" content="noindex, follow">');
  });

  it('в карту сайта идут только корни, переключатель русского каталога ведёт на них', async () => {
    const paths = localizedSitemapPaths().filter((path) => path.includes('/vacancies'));
    expect(paths.sort()).toEqual(CATALOG_LANGUAGES.map((code) => `/${code}/vacancies`).sort());

    const russian = (await get('/vacancies/berlin')).body;
    expect(russian).toContain('<a href="/de/vacancies" lang="de"');
    expect(russian).not.toContain('hreflang=');
  });

  it('подсказки и числа главной отдаются на языке', async () => {
    const index = await get('/de/vacancies/search-index.json');
    expect(index.statusCode).toBe(200);
    expect(index.body).toContain('Berlin');
    expect(CYRILLIC.exec(index.body)?.[0]).toBeUndefined();

    const counts = (await get('/fr/vacancies/home-counts.json')).json<{
      cities: Record<string, number>;
    }>();
    expect(counts.cities.paris).toBeGreaterThan(0);
  });

  it('«куда ведёт Найти» отвечает сервер: город сохраняется, чужой не переспрашивается', async () => {
    const answer = async (url: string) => {
      const response = await get(url);
      expect(response.statusCode).toBe(200);
      expect(response.headers['cache-control']).toBe('public, max-age=300');
      return response.json<unknown>();
    };
    expect(await answer('/de/vacancies/resolve.json?city=berlin')).toEqual({ place: 'berlin' });
    expect(await answer('/de/vacancies/resolve.json?role=Glasbläser&city=Berlin')).toEqual({
      place: 'berlin',
      title: 'Glasbläser',
    });
    expect(await answer('/de/vacancies/resolve.json?role=Glasbläser&city=Atlantis')).toEqual({
      ask: 'city',
    });
    expect(await answer('/vacancies/resolve.json?role=стеклодув')).toEqual({ title: 'стеклодув' });
  });

  it('«Найти» без города: поиск названия, раздел профессии — только когда по названию пусто', async () => {
    const answer = async (url: string) => (await get(url)).json<Record<string, string>>();
    expect(await answer('/de/vacancies/resolve.json?role=Softwareentwickler')).toEqual({
      title: 'Softwareentwickler',
    });
    // Подсказка, которой нет ни в одном названии: открывается раздел «удалённо».
    const suggested = `?role=${encodeURIComponent('Фронтенд')}&roleSlug=frontend-developer`;
    expect(await answer(`/vacancies/resolve.json${suggested}`)).toEqual({
      place: 'remote',
      role: 'frontend-developer',
    });
  });

  it('раздел открывается, только когда поиск названия дочитан и пуст: «не успели» — не «нет»', async () => {
    const other = await build();
    const real = other.engine.getPublicCatalogEntriesPage.bind(other.engine);
    vi.spyOn(other.engine, 'getPublicCatalogEntriesPage').mockImplementation((query) =>
      query.title ? { items: [], total: 0 } : real(query),
    );
    const answer = async (url: string) =>
      (await other.app.inject({ method: 'GET', url })).json<Record<string, string>>();
    const label = 'Фронтенд';
    const ru = `/vacancies/resolve.json?role=${encodeURIComponent(label)}&roleSlug=frontend-developer`;
    const de = '/de/vacancies/resolve.json?role=Softwareentwickler';
    expect(await answer(ru)).toEqual({ place: 'remote', role: 'frontend-developer' });
    expect(await answer(de)).toHaveProperty('role');
    // Списки другого языка кешируются: берётся приложение без прежнего ответа.
    const cold = await build();
    vi.spyOn(cold.engine, 'getPublicCatalogEntriesPage').mockImplementation((query) =>
      query.title ? { items: [], total: 0, nextCursor: { publishedMs: 1, key: 'k' } } : real(query),
    );
    const late = async (url: string) =>
      (await cold.app.inject({ method: 'GET', url })).json<Record<string, string>>();
    expect(await late(ru)).toEqual({ title: label });
    expect(await late(de)).toEqual({ title: 'Softwareentwickler' });
    await other.app.close();
    await cold.app.close();
  });

  it('«Найти» ничего не пересчитывает по базе: каждое чтение идёт без COUNT', async () => {
    const other = await build();
    const read = vi.spyOn(other.engine, 'getPublicCatalogEntriesPage');
    await other.app.inject({
      method: 'GET',
      url: `/vacancies/resolve.json?role=${encodeURIComponent('Фронтенд')}&roleSlug=frontend-developer&city=Berlin`,
    });
    expect(read.mock.calls.length).toBeGreaterThan(0);
    expect(read.mock.calls.filter(([query]) => query.knownTotal === undefined)).toEqual([]);
    await other.app.close();
  });

  it('счётчики «Найти» и страницы поиска раздельные: на 429 «Найти» страница ещё открывается', async () => {
    const other = await build();
    const call = (url: string) => other.app.inject({ method: 'GET', url });
    for (const root of ['/vacancies', '/de/vacancies']) {
      for (let turn = 0; turn < TITLE_SEARCH_MAX; turn += 1) {
        await call(`${root}/resolve.json?role=Glas${turn}`);
      }
      expect((await call(`${root}/resolve.json?role=Glas`)).statusCode).toBe(429);
      expect((await call(`${root}?title=Glas`)).statusCode).toBe(200);
    }
    await other.app.close();
  });

  it('без входа поиск по названию из «Найти» ограничен по частоте, выбор с городом — нет', async () => {
    const other = await build();
    const call = (url: string) => other.app.inject({ method: 'GET', url });
    for (const root of ['/vacancies', '/de/vacancies']) {
      let last = 200;
      for (let turn = 0; turn <= TITLE_SEARCH_MAX; turn += 1) {
        last = (await call(`${root}/resolve.json?role=Glas${turn}`)).statusCode;
      }
      expect(last).toBe(429);
      expect((await call(`${root}/resolve.json?role=Glas&city=Berlin`)).statusCode).toBe(200);
    }
    await other.app.close();
  });

  it('пустой первый кусок «удалённо» остаётся списком: без «0» и без зова роботов дальше', async () => {
    const other = await build();
    const real = other.engine.getPublicCatalogEntriesPage.bind(other.engine);
    vi.spyOn(other.engine, 'getPublicCatalogEntriesPage').mockImplementation((query) =>
      query.place === 'remote'
        ? { items: [], total: 0, nextCursor: { publishedMs: 1, key: 'k' } }
        : real(query),
    );

    const response = await other.app.inject({ method: 'GET', url: '/de/vacancies/remote' });

    expect(response.statusCode).toBe(200);
    expect(response.body).toContain('rel="next nofollow" data-more');
    expect(response.body).not.toContain('<link rel="next"');
    expect(main(response.body)).not.toContain('<b>0</b>');
    expect(/<title>([^<]*)<\/title>/u.exec(response.body)?.[1]).not.toMatch(/\b0\b/u);
    await other.app.close();
  });

  it('без входа продолжение списка ограничено по частоте на все языки, первая страница нет', async () => {
    const from = (url: string) => app.inject({ method: 'GET', url, remoteAddress: '203.0.113.7' });
    const codes: number[] = [];
    for (let index = 0; index < 61; index += 1) {
      codes.push((await from('/de/vacancies/berlin?after=20')).statusCode);
    }

    expect(codes.slice(0, 60)).toEqual(Array.from({ length: 60 }, () => 200));
    expect(codes[60]).toBe(429);
    expect((await from('/en/vacancies?from=zzz')).statusCode).toBe(429);
    expect((await from('/de/vacancies/berlin')).statusCode).toBe(200);
  });

  it('без входа поиск по компании тоже ограничен по частоте: он читает базу мимо кеша', async () => {
    const from = (url: string) => app.inject({ method: 'GET', url, remoteAddress: '203.0.113.9' });
    const codes: number[] = [];
    for (let index = 0; index < 61; index += 1) {
      codes.push((await from(`/de/vacancies/berlin?company=nobody${index}`)).statusCode);
    }

    expect(codes[59]).toBe(200);
    expect(codes[60]).toBe(429);
    expect((await from('/de/vacancies/berlin')).statusCode).toBe(200);
  });
});
