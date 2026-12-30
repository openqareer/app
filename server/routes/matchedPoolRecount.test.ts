import { afterEach, describe, expect, it } from 'vitest';
import { timeBudget } from '../../shared/testing/timeBudget';
import { createB640Harness, poolItem } from '../testHelpers/b640VacancyHarness';
import { forgetMatchedListsForTests } from './matchedVacancyList';

const COMPANIES = '/api/v1/candidate/b640/companies';
const ROLES = '/api/v1/candidate/role-hypotheses';
const TODAY = '/api/v1/candidate/today?tz=Europe/Moscow';
const closers: Array<() => Promise<void>> = [];
afterEach(async () => {
  forgetMatchedListsForTests();
  for (const close of closers.splice(0)) await close();
});

async function setup() {
  const harness = await createB640Harness({
    pool: () => [poolItem({ id: 'c-1', title: 'Инженер данных', company: 'Ромашка' })],
  });
  closers.push(harness.close);
  return harness;
}

type Harness = Awaited<ReturnType<typeof setup>>;

/** Правка профиля: новый подтверждённый факт меняет ключ подборки, роли остаются. */
function editProfile(harness: Harness): void {
  harness.candidates.importResumeEvidence(harness.candidateIds['flagged.test'], {
    sourceLabel: 'Резюме',
    entries: [{ memoryId: 'skill-kafka', domain: 'skill', statement: 'Kafka' }],
  });
}

// Прод 23.12 12:10–12:12Z: 503 через 12 с давали только эти два маршрута.
describe('B939, B940: подборка считается заново', () => {
  it(
    'без прежнего списка «Компании» отвечают «собираем», а не 503',
    async () => {
      const harness = await setup();
      harness.hangPool(true);
      const startedAt = performance.now();
      const response = await harness.get(COMPANIES, 'flagged.test');
      expect(response.statusCode).toBe(200);
      expect(response.json().meta).toMatchObject({ building: true });
      expect(response.json().meta.retryAfterMs).toBeGreaterThan(0);
      expect(performance.now() - startedAt).toBeLessThan(timeBudget(5_000));
    },
    timeBudget(20_000),
  );

  it(
    'карточка компании тоже отвечает «собираем»',
    async () => {
      const harness = await setup();
      harness.hangPool(true);
      const response = await harness.get(`${COMPANIES}/${'a'.repeat(24)}`, 'flagged.test');
      expect(response.statusCode).toBe(200);
      expect(response.json().meta).toMatchObject({ building: true });
    },
    timeBudget(20_000),
  );

  // Прод 25.12 13:04 МСК: роли сменились, шесть 503 по 12 с дал этот маршрут.
  it(
    'люди компании отвечают «собираем», а не 503',
    async () => {
      const harness = await setup();
      const url = `${COMPANIES}/${encodeURIComponent('ромашка')}/people`;
      harness.hangPool(true);
      const startedAt = performance.now();
      const response = await harness.get(url, 'flagged.test');
      expect(response.statusCode).toBe(200);
      expect(response.json()).toMatchObject({ data: null, meta: { building: true } });
      expect(performance.now() - startedAt).toBeLessThan(timeBudget(5_000));
    },
    timeBudget(20_000),
  );

  // Прод 30.12 13:48 МСК: после смены ролей три 503 по 12 с дал список ролей «Карьеры».
  it(
    'роли «Карьеры» отвечают «собираем», а не 503, экрану, который умеет ждать',
    async () => {
      const harness = await setup();
      harness.hangPool(true);
      const startedAt = performance.now();
      const response = await harness.get(`${ROLES}?building=1`, 'flagged.test');
      expect(response.statusCode).toBe(200);
      expect(response.json()).toMatchObject({ data: null, meta: { building: true } });
      expect(performance.now() - startedAt).toBeLessThan(timeBudget(5_000));
      harness.hangPool(false);
    },
    timeBudget(20_000),
  );

  it(
    'готовые роли «Карьеры» отдаются сразу списком',
    async () => {
      const harness = await setup();
      const response = await harness.get(`${ROLES}?building=1`, 'flagged.test');
      expect(response.statusCode).toBe(200);
      expect(Array.isArray(response.json().data)).toBe(true);
      expect(response.json().meta.building).toBeUndefined();
    },
    timeBudget(20_000),
  );

  it(
    'приложение прежней версии «собираем» не понимает: ему по-прежнему 503 с просьбой повторить',
    async () => {
      const harness = await setup();
      harness.hangPool(true);
      const response = await harness.get(ROLES, 'flagged.test');
      expect(response.statusCode).toBe(503);
      expect(response.json().error).toMatchObject({ code: 'vacancy_match_busy', retryable: true });
    },
    timeBudget(30_000),
  );

  it(
    'без прежнего списка «Сегодня» отдаёт дела дня и говорит, что вакансии считаются',
    async () => {
      const harness = await setup();
      harness.hangPool(true);
      const response = await harness.get(TODAY, 'flagged.test');
      expect(response.statusCode).toBe(200);
      expect(response.json().data).toMatchObject({ vacanciesPending: true, queue: [] });
    },
    timeBudget(20_000),
  );

  it(
    'после правки профиля «Сегодня» и «Компании» отдают прежний список с отметкой обновления',
    async () => {
      const harness = await setup();
      expect((await harness.get(TODAY, 'flagged.test')).json().data).toMatchObject({
        vacanciesPending: false,
        vacanciesRefreshing: false,
      });
      editProfile(harness);
      harness.hangPool(true);
      const [today, companies] = await Promise.all([
        harness.get(TODAY, 'flagged.test'),
        harness.get(COMPANIES, 'flagged.test'),
      ]);
      expect(today.json().data).toMatchObject({
        vacanciesPending: false,
        vacanciesRefreshing: true,
        digest: { newVacancies: 1 },
      });
      expect(companies.json().data).toMatchObject({ total: 1, refreshing: true });
      // Два чтения ждут один расчёт: первый список и один новый.
      expect(harness.poolReads()).toBe(2);
    },
    timeBudget(20_000),
  );
});
