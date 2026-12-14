// Витрины состояний «Навыки», «Условия поиска» и LinkedIn: по фикстуре на состояние (parts.json).
import type { Page, Route } from '@playwright/test';
import { openSkillCheck, type SkillOptions } from '../skillCheckFixture';
import { PMO_ROLE, pmoEvaluation, pmoRun } from './careerSkillsRun';
import { openConditions } from './careerVacanciesStates';
import { mockLinkedin } from './linkedinStates';
import type { ParityState } from './states';

const SKILLS = '/app/career/skills';
const POSTS = '/app/profile/linkedin/posts';
const FEED = '/app/profile/linkedin/feed';
const ANSWER = 'Соберу руководителей филиалов и найду, где застряли.';

type Reply = (route: Route) => Promise<unknown> | void;

const json =
  (data: unknown): Reply =>
  (route) =>
    route.fulfill({ json: { data } });
const fail: Reply = (route) =>
  route.fulfill({ status: 500, json: { error: { code: 'internal', message: 'x' } } });
/** Ответ не приходит: на экране остаётся ожидание. */
const never: Reply = () => undefined;

async function shows(page: Page, text: string | RegExp): Promise<void> {
  await page.getByText(text).first().waitFor({ state: 'visible', timeout: 20_000 });
  await page.waitForTimeout(800);
}

const sheet =
  (section: string) =>
  (name: string, open: ParityState['open']): ParityState => ({
    id: `${section}#sostoyaniya-${name}`,
    root: 'main',
    open,
  });

/** Диктовка браузера: `denied` — доступ к микрофону не дали. */
async function fakeSpeech(page: Page, denied: boolean): Promise<void> {
  await page.addInitScript((isDenied) => {
    class Recognition {
      processLocally = true;
      onstart: (() => void) | null = null;
      onerror: ((event: { error: string }) => void) | null = null;
      onend: (() => void) | null = null;
      static available = async () => 'available';
      start() {
        setTimeout(
          () => (isDenied ? this.onerror?.({ error: 'not-allowed' }) : this.onstart?.()),
          0,
        );
      }
      stop() {
        setTimeout(() => this.onend?.(), 0);
      }
      abort() {
        this.stop();
      }
    }
    (window as unknown as { SpeechRecognition: unknown }).SpeechRecognition = Recognition;
  }, denied);
}

async function openQuestion(page: Page, options: SkillOptions = {}): Promise<void> {
  await openSkillCheck(page, SKILLS, {
    ready: true,
    run: pmoRun(),
    searchRoles: [PMO_ROLE],
    ...options,
  });
  await page.getByLabel('Ваш ответ').waitFor({ timeout: 20_000 });
}

async function answer(page: Page): Promise<void> {
  await page.getByLabel('Ваш ответ').fill(ANSWER);
  await page.getByRole('button', { name: 'Проверить ответ' }).click();
}

/** Проверку начать нельзя: сервер отвечает этим состоянием. */
async function openBlocked(page: Page, current: Record<string, unknown>): Promise<void> {
  await openSkillCheck(page, SKILLS, { searchRoles: [PMO_ROLE] });
  await page.route('**/role-skill-assessments/current*', json(current));
  await page.reload({ waitUntil: 'domcontentloaded' });
}

const BLOCKED = { roleTitle: PMO_ROLE, sampleSize: 4, requirementCount: 1 };

function skillStates(): ParityState[] {
  const state = sheet('career-skills');
  return [
    state('zapis', async (p) => {
      await fakeSpeech(p, false);
      await openQuestion(p);
      await p.getByRole('button', { name: 'Надиктовать' }).click();
      await p.getByRole('button', { name: 'Остановить запись' }).first().waitFor();
      await p.waitForTimeout(800);
    }),
    state('net-mikrofona', async (p) => {
      await fakeSpeech(p, true);
      await openQuestion(p);
      await p.getByRole('button', { name: 'Надиктовать' }).click();
      await shows(p, /Нет доступа к микрофону/u);
    }),
    state('ocenivaem', async (p) => {
      await openQuestion(p);
      await p.route('**/role-skill-assessments/*/cases/*/answer', never);
      await answer(p);
      await shows(p, 'Оцениваем ответ');
    }),
    state('ocenka-ne-poluchilas', async (p) => {
      await openQuestion(p, { failAnswers: 1 });
      await answer(p);
      await shows(p, 'Оценка не получилась');
    }),
    state('ne-zaschitan', async (p) => {
      await openQuestion(p);
      await p.route('**/role-skill-assessments/*/cases/*/answer', (route) => {
        const run = pmoRun();
        const grades = ['confirmed', 'not_confirmed', 'not_confirmed'] as const;
        const evaluation = { ...pmoEvaluation(ANSWER, grades), grade: 'not_confirmed' };
        const cases = run.cases.map((record, index) =>
          index === 1
            ? { ...record, status: 'answered', answer: ANSWER, evaluation, decision: 'pending' }
            : record,
        );
        return route.fulfill({
          json: { data: { state: 'run', run: { ...run, revision: run.revision + 1, cases } } },
        });
      });
      await answer(p);
      await shows(p, 'Пройти ещё раз');
    }),
    state('na-peresmotr', async (p) => {
      const run = pmoRun();
      const caseId = run.cases[1]!.assessmentCase.id;
      const evaluation = pmoEvaluation(ANSWER, ['confirmed', 'confirmed', 'partial']);
      const cases = run.cases.map((record, index) =>
        index === 1 ? { ...record, status: 'answered', answer: ANSWER, evaluation } : record,
      );
      const modelError = { action: 'appeal', code: 'provider_pending', caseId };
      await openSkillCheck(p, SKILLS, { searchRoles: [PMO_ROLE] });
      await p.route(
        '**/role-skill-assessments/current*',
        json({ state: 'run', run: { ...run, status: 'model_error', modelError, cases } }),
      );
      await p.reload({ waitUntil: 'domcontentloaded' });
      await shows(p, 'Ответ отправлен на пересмотр. Итог придёт сюда');
    }),
    state('rol-ne-vybrana', async (p) => {
      await openBlocked(p, { state: 'role_not_selected' });
      await shows(p, 'Сначала выберите роль поиска');
    }),
    state('malo-vakansij', async (p) => {
      await openBlocked(p, { ...BLOCKED, state: 'too_few_vacancies', threshold: 10 });
      await shows(p, 'Для этой роли проверки пока нет');
    }),
    state('trebovaniya', async (p) => {
      await openBlocked(p, { ...BLOCKED, state: 'insufficient_requirements', collecting: true });
      await shows(p, /ещё собираются/u);
    }),
  ];
}

const decisionProfile = (url: URL) => url.pathname.endsWith('/candidate/decision-profile');
const MONEY = 'Деньги от, ₽ в месяц на руки';

async function saveMoney(page: Page, value: string): Promise<void> {
  await openConditions(page);
  await page.getByLabel(MONEY).fill(value);
  await page.getByRole('button', { name: /^Сохранить/u }).click();
}

/** Условия с заданным ответом на чтение профиля. */
async function openConditionsReply(page: Page, reply: Reply): Promise<void> {
  await openConditions(page);
  await page.route(decisionProfile, reply);
  await page.reload({ waitUntil: 'domcontentloaded' });
}

function conditionStates(): ParityState[] {
  const state = sheet('career-conditions');
  return [
    state('sohraneno', async (p) => {
      await saveMoney(p, '260 000');
      await shows(p, 'Сохранено. Подборка обновится');
    }),
    state('summa-ne-ciframi', async (p) => {
      await saveMoney(p, '250 тыс');
      await shows(p, /Введите сумму цифрами/u);
    }),
    state('summa-slishkom-bolshaya', async (p) => {
      await saveMoney(p, '250 000 000');
      await shows(p, /Слишком большая сумма/u);
    }),
    state('ne-sohranilos', async (p) => {
      await openConditions(p);
      await p.route(decisionProfile, (route) =>
        route.request().method() === 'PUT' ? fail(route) : route.fallback(),
      );
      await p.getByLabel(MONEY).fill('260 000');
      await p.getByRole('button', { name: /^Сохранить/u }).click();
      await shows(p, /Не сохранилось/u);
    }),
    state('spravochnik', async (p) => {
      await p.route(/geoDirectory(Data)?[^/]*\.(js|ts)(\?.*)?$/u, (route) => route.abort());
      await openConditions(p).catch(() => undefined);
      await shows(p, 'Список городов и стран не загрузился.');
    }),
    state('zagruzka', async (p) => {
      await openConditionsReply(p, never);
      await shows(p, 'Загружаем условия поиска');
    }),
    state('ne-zagruzilis', async (p) => {
      await openConditionsReply(p, fail);
      await shows(p, 'Не удалось загрузить условия поиска.');
    }),
  ];
}

async function openLinkedin(page: Page, path: string, routes: Record<string, Reply> = {}) {
  await mockLinkedin(page);
  for (const [url, reply] of Object.entries(routes)) await page.route(url, reply);
  await page.goto(path, { waitUntil: 'domcontentloaded' });
}

const RHYTHM = {
  postsPerWeek: 1,
  days: ['fri'],
  time: '10:00',
  timezone: 'Europe/Moscow',
  comments: { perDay: 2, days: ['mon'], from: '10:00', to: '18:00' },
};

function linkedinStates(): ParityState[] {
  const state = sheet('linkedin');
  return [
    state('posty-ne-zagruzilis', async (p) => {
      await openLinkedin(p, POSTS, { '**/api/v1/candidate/drafts?*': fail });
      await shows(p, 'Не удалось загрузить посты');
    }),
    state('kommentarii-ne-zagruzilis', async (p) => {
      await openLinkedin(p, FEED, { '**/api/v1/candidate/b640/linkedin/feed-posts?*': fail });
      await shows(p, 'Не удалось загрузить комментарии');
    }),
    state('ritm-ne-sohranilsya', async (p) => {
      await openLinkedin(p, `${FEED}?stage=queue`, {
        '**/api/v1/candidate/b640/linkedin/rhythm': (route) =>
          route.request().method() === 'GET' ? json(RHYTHM)(route) : fail(route),
      });
      await p.getByRole('button', { name: 'Настроить' }).first().click();
      await p.getByRole('dialog').getByRole('button', { name: 'Сохранить' }).click();
      await shows(p, /Ритм не сохранился/u);
    }),
    state('chernovik', async (p) => {
      await openLinkedin(p, `${POSTS}?view=new`, {
        '**/api/v1/candidate/drafts': (route) =>
          route.request().method() === 'POST' ? undefined : route.fallback(),
      });
      await p.getByLabel('Своя тема').fill('Приёмка на складе');
      await p.getByRole('button', { name: 'Подготовить черновик' }).click();
      await shows(p, 'Готовим черновик…');
    }),
    state('kommentarij', async (p) => {
      await openLinkedin(p, FEED, {
        '**/api/v1/candidate/b640/linkedin/feed-posts': never,
      });
      await p.getByText('Добавить пост').first().click();
      await p.getByLabel('Текст поста').fill('Запустили три склада за квартал.');
      await p.getByRole('button', { name: 'Подготовить комментарий' }).click();
      await shows(p, 'Готовим комментарий…');
    }),
    state('v-plane', async (p) => {
      await openLinkedin(p, `${POSTS}?post=d1`, {
        '**/api/v1/candidate/drafts/d1': json({ id: 'd1' }),
        '**/api/v1/candidate/b640/linkedin/queue': json({
          scheduledAt: '2026-12-04T07:00:00.000Z',
        }),
      });
      await p.getByRole('button', { name: 'Одобрить и поставить в план' }).click();
      await shows(p, /Поставили в план/u);
    }),
    state('posty-pusto', async (p) => {
      await openLinkedin(p, POSTS, {
        '**/api/v1/candidate/drafts?*': json([]),
      });
      await shows(p, 'Постов пока нет');
    }),
  ];
}

export const SHEET_PARITY_STATES: readonly ParityState[] = [
  ...skillStates(),
  ...conditionStates(),
  ...linkedinStates(),
];
