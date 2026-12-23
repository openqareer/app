import { beforeAll, describe, expect, it } from 'vitest';
import { config, noSessions, successProvider } from './appTestHarness';
import { buildApp } from './app';
import { SqliteCandidateStore } from './data/sqliteCandidateStore';
import { MultiSourceVacancyEngine } from './vacancies/multiSourceVacancyEngine';
import type { UnifiedVacancy } from './domain/unifiedVacancy';
import { MemoryVacancyPoolStore } from './vacancies/memoryVacancyPoolStore';

const FRENCH =
  'Nous recherchons une personne pour notre équipe qui travaille avec nous sur les produits de la société et des clients.';
const RUSSIAN = 'Мы ищем человека в нашу команду, который будет работать над продуктом.';

let counter = 0;

function vacancy(title: string, location: string, text: string): UnifiedVacancy {
  const index = (counter += 1);
  const url = `https://boards.example.com/job/${index}`;
  const own = Array.from({ length: 30 }, (_, word) => `t${index}w${word}`).join(' ');
  return {
    id: `v${index}`,
    fingerprint: `f${index}`,
    title,
    company: `Employer${index} Works${index}`,
    location,
    isRemote: false,
    description: `${text} ${own}`,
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
  };
}

const many = (count: number, title: string, location: string, text: string) =>
  Array.from({ length: count }, () => vacancy(title, location, text));

type App = Awaited<ReturnType<typeof buildApp>>;

async function build(): Promise<App> {
  const store = new MemoryVacancyPoolStore();
  store.replaceSourceSlice('src-remoteok', [
    ...many(5, 'Chef de projet', 'Paris', FRENCH),
    vacancy('Comptable général (H/F)', 'Paris', FRENCH),
    ...many(5, 'Менеджер проекта', 'Москва', RUSSIAN),
    vacancy('Стеклодув', 'Москва', RUSSIAN),
  ]);
  const engine = new MultiSourceVacancyEngine({ pool: store });
  engine.restore();
  return buildApp({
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
}

let app: App;
beforeAll(async () => {
  app = await build();
});

const get = (url: string) => app.inject({ method: 'GET', url: encodeURI(url) });
/** Таблица вакансий: ссылки на списки ролей вокруг неё остаются. */
const rows = (html: string) => /<table class="jt">[\s\S]*?<\/table>/u.exec(html)?.[0] ?? '';

describe('B918: поиск по названию вакансии', () => {
  it.each([
    ['/fr/vacancies/paris?title=comptable', 'Comptable général', 'Chef de projet', 'comptable'],
    ['/fr/vacancies?title=comptable', 'Comptable général', 'Chef de projet', 'comptable'],
    ['/vacancies/moscow?title=стеклодув', 'Стеклодув', 'Менеджер проекта', 'стеклодув'],
    ['/vacancies?title=стеклодув', 'Стеклодув', 'Менеджер проекта', 'стеклодув'],
  ])('%s показывает только найденное и оставляет запрос в поле', async (url, found, other, q) => {
    const response = await get(url);
    expect(response.statusCode).toBe(200);
    expect(rows(response.body)).toContain(found);
    expect(rows(response.body)).not.toContain(other);
    expect(response.body).toContain(`value="${q}" data-title="${q}"`);
    // Отобранный список в индекс не идёт: на другом языке noindex, на русском canonical без запроса.
    if (url.startsWith('/fr/')) expect(response.body).toContain('noindex');
    else
      expect(response.body).toContain(
        `rel="canonical" href="https://openqareer.com${url.split('?')[0]}"`,
      );
  });

  it.each(['/fr/vacancies/paris?title=glassblower', '/vacancies/moscow?title=glassblower'])(
    '%s без совпадений остаётся страницей поиска',
    async (url) => {
      const response = await get(url);
      expect(response.statusCode).toBe(200);
      expect(response.body).toContain('value="glassblower"');
    },
  );

  it('скрипт узнаёт по HEAD, что в городе нет списка должности', async () => {
    const response = await app.inject({ method: 'HEAD', url: '/fr/vacancies/paris/glassblower' });
    expect(response.statusCode).toBe(302);
  });

  it.each(['/fr/vacancies/paris', '/vacancies/moscow', '/vacancies'])(
    'без входа поиск по названию на %s ограничен по частоте, сам список нет',
    async (path) => {
      const fresh = await build();
      const status = async (url: string) => (await fresh.inject({ method: 'GET', url })).statusCode;
      const codes: number[] = [];
      for (let index = 0; index <= 20; index += 1) {
        codes.push(await status(`${path}?title=word${index}`));
      }
      expect(codes.at(-2)).toBe(200);
      expect(codes.at(-1)).toBe(429);
      expect(await status(path)).toBe(200);
    },
  );
});
