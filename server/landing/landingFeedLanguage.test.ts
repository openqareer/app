import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { convertSalary } from '../../shared/landingFeedMoney';
import { LANDING_STATS_SNAPSHOT, LANDING_TOKENS } from '../../shared/landingStats';
import { buildApp } from '../app';
import { config, noSessions, successProvider } from '../appTestHarness';
import { installIpCountryResolver } from '../auth/userRegion/ipCountrySchedule';
import { getCurrencyRates, setCurrencyRates } from '../currency/cbrRates';
import { SqliteCandidateStore } from '../data/sqliteCandidateStore';
import { resetLandingStats, setLandingStats } from './landingStatsCache';

/** Замечание владельца 23.12: валюта ленты следует языку страницы, а не стране посетителя. */
const rates = { date: '2026-12-22', rubPerUnit: { USD: 80, EUR: 100, BRL: 16 } };
const ratesBefore = getCurrencyRates();
const directories: string[] = [];
const closers: Array<() => Promise<void>> = [];

afterEach(async () => {
  for (const close of closers.splice(0)) await close();
  await Promise.all(directories.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
  installIpCountryResolver(null);
  setCurrencyRates(ratesBefore ?? { date: '2026-12-22', rubPerUnit: {} });
  resetLandingStats();
});

async function homeApp() {
  const root = await mkdtemp(join(tmpdir(), 'openqareer-feed-'));
  directories.push(root);
  await writeFile(
    join(root, 'index.html'),
    `<main>${LANDING_TOKENS.active}<i>${LANDING_TOKENS.feedAmount(0)}</i></main>`,
  );
  for (const code of ['en', 'de', 'es', 'fr', 'pt-br']) {
    await mkdir(join(root, code), { recursive: true });
    await writeFile(
      join(root, code, 'index.html'),
      `<main>${LANDING_TOKENS.active}<ul><li><a class="v" href="${LANDING_TOKENS.feed(0, 'href')}"></a>` +
        `<span class="s">${LANDING_TOKENS.feedAmount(0)}</span></li></ul></main>`,
    );
  }
  const candidateStore = new SqliteCandidateStore({
    databasePath: ':memory:',
    encryptionKey: config.dataEncryptionKey,
  });
  const app = await buildApp({
    config: { ...config, staticRoot: root },
    coachProvider: successProvider,
    candidateStore,
    authService: noSessions,
    serveStatic: true,
  });
  closers.push(async () => {
    await app.close();
    candidateStore.close();
  });
  return app;
}

function seed(salary: string) {
  // Без числа открытых и строк таблицы кэш такие показания не принимает.
  setLandingStats({
    ...LANDING_STATS_SNAPSHOT,
    activeCount: 100,
    vacancies: Array.from({ length: 7 }, () => ({ title: 'Аналитик', salary, country: 'Россия' })),
    // Меньше пяти строк русская главная заменяет ленту таблицей вакансий.
    feed: Array.from({ length: 5 }, (_, index) => ({
      title: `Аналитик ${index}`,
      salary,
      meta: '',
      href: `/vacancies/job/a${index}`,
    })),
    feedIntl: [
      {
        title: 'Data Analyst',
        salary,
        company: 'GitLab',
        remote: true,
        area: 'US',
        href: '/vacancies/job/b',
      },
    ],
  });
}

const plain = (text: string) => text.replace(/[\s\u00a0\u202f]+/gu, ' ');
const shownSalary = (html: string) =>
  plain(/<span class="s">([^<]*)/u.exec(html)?.[1] ?? /<i>([^<]*)/u.exec(html)?.[1] ?? '');

/** Посетитель из страны, валюта которой не совпадает ни с одной проверяемой страницей. */
async function open(url: string, country = 'AE') {
  const app = await homeApp();
  installIpCountryResolver(() => country);
  const response = await app.inject({
    url,
    headers: { 'user-agent': 'Mozilla/5.0', cookie: 'oq_price_currency=RUB' },
  });
  expect(response.statusCode).toBe(200);
  return response.body;
}

describe('B926: the feed currency follows the page language', () => {
  it.each([
    ['/', '≈ 8–9,6 млн ₽'],
    ['/en', '$100–120K'],
    ['/de', '≈ 80.000–96.000 €'],
    ['/es', '≈ 80.000–96.000 €'],
    ['/fr', '≈ 80 000–96 000 €'],
    ['/pt-br', '≈ R$ 500–600 mil'],
  ])('%s shows %s to a visitor from another country', async (url, expected) => {
    setCurrencyRates(rates);
    seed('100 000 — 120 000 $ в год');
    expect(shownSalary(await open(url))).toBe(expected);
  });

  it('keeps the employer sum on the Portuguese page when there is no BRL rate', async () => {
    setCurrencyRates({ date: '2026-12-22', rubPerUnit: { USD: 80, EUR: 100 } });
    seed('100 000 — 120 000 $ в год');
    expect(shownSalary(await open('/pt-br', 'BR'))).toBe('US$ 100–120 mil');
  });

  it('reads an employer sum already in reais', () => {
    expect(convertSalary('R$ 1', 'BRL', rates)).toBeNull();
    expect(convertSalary('9 000 R$ в месяц', 'BRL', rates)).toMatchObject({
      currency: 'BRL',
      converted: false,
    });
  });
});
