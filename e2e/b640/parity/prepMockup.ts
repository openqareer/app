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

const STORIES = [
  story('story-office', 'Запуск учётной системы в трёх филиалах'),
  story('story-budget', 'Бюджет портфеля из 14 проектов строительства'),
];

/** Первый и третий вопросы отвечены: «Готовы ответы на 3 из 5» вместе с зарплатой. */
const PARAGRAPHS = [
  ['parity-q1', STORIES[0]!],
  ['parity-q3', STORIES[1]!],
].map(([questionId, item]) => {
  const { fields, sourceFactIds } = item as (typeof STORIES)[number];
  return { questionId, field: 'situation', text: fields.situation, sourceFactId: sourceFactIds[0] };
});

export async function openPrepMockup(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date(PREP_NOW));
  await page.addInitScript((data) => Object.assign(window, { __OQ_PARITY_PREP__: data }), MOCKUP);
  await mockPrep(page, { mockup: 'north', interviewRecording: true });
  await page.route('**/api/v1/candidate/decision-profile', (route) =>
    route.fulfill({ json: { data: { salaryFloor: 250_000, salaryCurrency: 'RUB' } } }),
  );
  await page.route('**/api/v1/candidate/star-stories', (route) =>
    route.fulfill({ json: { data: { stories: STORIES, facts: [] } } }),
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
  await page.goto('/app/responses/next/interview', { waitUntil: 'domcontentloaded' });
}
