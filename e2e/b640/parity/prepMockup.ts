// «Подготовка» и «Ответ на вопрос» с данными макета interview.html (g24, g24a): 4 вопроса и строка
// зарплаты, два готовых ответа, две истории, планка 250 000 ₽, запись интервью включена.
import type { Page } from '@playwright/test';
import { mockPrep, PREP_NOW } from '../interviewFixture';
import type { ParityPrep } from './prepEngineMockup';

const MOCKUP: ParityPrep = {
  questions: [
    'Как вы запускали проектный офис с нуля?',
    'Как вели портфель, когда урезали бюджет?',
    'Расскажите о конфликте между филиалами',
    'Почему уходите из «Норд Строй»?',
  ],
  askThem: [
    'Кто сейчас отвечает за портфель проектов?',
    'Что офис должен сделать за первые полгода?',
    'Почему открыта позиция?',
  ],
};

function story(id: string, title: string) {
  return {
    id,
    title,
    fields: { situation: title, task: 'Задача', action: 'Действия', result: 'Результат' },
    sourceFactIds: [`fact-${id}`],
    version: 1,
    createdAt: PREP_NOW,
    updatedAt: PREP_NOW,
    confidence: 'confirmed',
    sourceFacts: [],
  };
}

/** g24: подписи «Пример: …» на подготовке. */
const PREP_STORIES = [
  story('story-office', 'учётная система в трёх филиалах'),
  story('story-conflict', 'спор складов и закупок'),
];

/** g24a: варианты ответа на вопрос о бюджете. */
const ANSWER_STORIES = [
  story('story-office', 'Запуск учётной системы в трёх филиалах'),
  story('story-budget', 'Бюджет портфеля из 14 проектов строительства'),
];

const COMPANY = {
  company: {
    key: 'north',
    name: 'Северный Терминал',
    location: '',
    industry: 'Порт и терминалы в Санкт-Петербурге',
    vacancyCount: 1,
    contactsCount: null,
    contactsImportedAt: null,
    want: false,
    nextStep: null,
    hasRecruiter: false,
    recruiterSearchStatus: 'not_started',
    sources: [],
    vacancies: [],
    recruiters: [],
    relocation: null,
  },
  roleVacancies: [],
  roleTotal: 0,
  roleNextOffset: null,
  otherVacancies: [],
  otherTotal: 0,
  applications: {},
};

/** Первый и третий вопросы отвечены: «Готовы ответы на 3 из 5» вместе с зарплатой. */
const PARAGRAPHS = [
  ['parity-q1', PREP_STORIES[0]!],
  ['parity-q3', PREP_STORIES[1]!],
].map(([questionId, item]) => {
  const { fields, sourceFactIds } = item as ReturnType<typeof story>;
  return { questionId, field: 'situation', text: fields.situation, sourceFactId: sourceFactIds[0] };
});

export async function openPrepMockup(
  page: Page,
  state: 'podgotovka' | 'otvet' = 'podgotovka',
): Promise<void> {
  const stories = state === 'otvet' ? ANSWER_STORIES : PREP_STORIES;
  await page.clock.setFixedTime(new Date(PREP_NOW));
  await page.addInitScript((data) => Object.assign(window, { __OQ_PARITY_PREP__: data }), MOCKUP);
  await mockPrep(page, { mockup: 'north', interviewRecording: true });
  await page.route('**/api/v1/candidate/decision-profile', (route) =>
    route.fulfill({ json: { data: { salaryFloor: 250_000, salaryCurrency: 'RUB' } } }),
  );
  await page.route('**/api/v1/candidate/star-stories', (route) =>
    route.fulfill({ json: { data: { stories, facts: [] } } }),
  );
  await page.route('**/api/v1/candidate/applications/r-arka/star-prep', (route) =>
    route.fulfill({
      json: {
        data: {
          applicationId: 'r-arka',
          paragraphs: PARAGRAPHS,
          version: 1,
          updatedAt: PREP_NOW,
        },
      },
    }),
  );
  // На макете строки остатка пробных нет: счётчик не прочитался — экран работает без неё.
  await page.route('**/api/v1/candidate/billing/quotas', (route) => route.fulfill({ status: 500 }));
  // Макет: о компании одна строка «Чем занята».
  await page.route('**/api/v1/candidate/b640/companies/*', (route) =>
    route.fulfill({ json: { data: COMPANY } }),
  );
  await page.goto('/app/responses/next/interview', { waitUntil: 'domcontentloaded' });
}
