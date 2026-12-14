import type { Page, Route } from '@playwright/test';
import { mockResponses } from '../responsesFixture';
import {
  REVIEW_LOW_DATA,
  reviewReadyData,
  RESPONSES_NOW,
  THREE_WEEKS_APPLICATIONS,
} from './responsesData';
import type { ParityState } from './states';

/** Ждёт видимости и даёт странице устояться: как в states.ts. */
type Settle = (page: Page, ready: string) => Promise<void>;

const REVIEW_URL = '**/api/v1/candidate/applications/rejection-review';
const REVIEW_LINE = '[data-b640-section] .re-line';
type ReviewReply = (route: Route) => Promise<unknown> | void;

const json =
  (data: unknown): ReviewReply =>
  (route) =>
    route.fulfill({ json: { data } });
/** Ошибка сервера с его текстом: на экране стоит именно он. */
const failed =
  (message: string): ReviewReply =>
  (route) =>
    route.fulfill({ status: 500, json: { error: { code: 'internal', message } } });

/** g22z: экран разбора с нужным ответом сервера. */
async function openReview(
  settle: Settle,
  p: Page,
  reply: ReviewReply,
  url = '/app/responses/review',
) {
  await p.clock.setFixedTime(RESPONSES_NOW);
  await mockResponses(p, { applications: THREE_WEEKS_APPLICATIONS });
  await p.route(REVIEW_URL, reply);
  await p.goto(url, { waitUntil: 'domcontentloaded' });
  await settle(p, '[data-b640-section]');
}

const openRejection = (settle: Settle, p: Page) =>
  openReview(settle, p, json(REVIEW_LOW_DATA), '/app/responses/w-tdev?from=review');

/** Отметка причины: ответ сервера на сохранение задаёт итог строки. */
async function saveReason(settle: Settle, p: Page, reply: ReviewReply) {
  await openRejection(settle, p);
  await p.route('**/rejection-reason', reply);
  await p.getByRole('button', { name: 'Опыт' }).click();
  await p.getByRole('button', { name: 'Отметить, чего не хватило' }).click();
}

async function clickOnReady(
  settle: Settle,
  p: Page,
  click: { readonly url: string; readonly button: string; readonly reply: ReviewReply },
) {
  const { url, button, reply } = click;
  await openReview(settle, p, json(reviewReadyData()));
  await p.route(url, reply);
  await p.getByRole('button', { name: button, exact: true }).first().click();
}

/** Состояния витрины «Разбор отказов: состояния»: по одному на фикстуру (parts.json). */
export function reviewStateParts(settle: Settle): ParityState[] {
  const shows = (p: Page, text: string) => settle(p, `text=${text}`);
  const steps = `${REVIEW_URL}/steps`;
  const feedback = `${REVIEW_URL}/feedback`;
  const part = (name: string, root: string, open: ParityState['open']): ParityState => ({
    id: `responses#razbor-sostoyaniya-${name}`,
    root,
    open,
  });
  return [
    part('pusto', '.rv-lead', async (p) => {
      const none = { ...reviewReadyData(), rejectedCount: 0, rejections: [], recommendations: [] };
      await openReview(settle, p, json({ ...none, firstStep: null }));
      await shows(p, '0 отказов на 22 отклика');
    }),
    part('vilka', '.rv-chk > li:nth-child(2)', async (p) => {
      const checks = { ...REVIEW_LOW_DATA.checks, salaryBelow: null };
      await openReview(settle, p, json({ ...REVIEW_LOW_DATA, checks }));
      await shows(p, 'Зарплата от не указана.');
    }),
    part('ne-vybrali', REVIEW_LINE, async (p) => {
      await openRejection(settle, p);
      await p.getByRole('button', { name: 'Отметить, чего не хватило' }).click();
      await shows(p, 'Выберите, чего не хватило.');
    }),
    part('otmechena', '[data-b640-section]', async (p) => {
      await saveReason(
        settle,
        p,
        json({ reason: 'experience', note: null, recordedAt: RESPONSES_NOW }),
      );
      await shows(p, 'Отмечено');
    }),
    part('otmetka-ne-sohranilas', REVIEW_LINE, async (p) => {
      await saveReason(settle, p, failed('Не получилось сохранить. Повторите.'));
      await shows(p, 'Не получилось сохранить. Повторите.');
    }),
    part('rekomendaciya-otmechena', '[data-b640-section]', async (p) => {
      const reply = json({ key: 'k', mark: 'done' });
      await clickOnReady(settle, p, { url: steps, button: 'Готово', reply });
      await shows(p, 'Отмечено: готово');
    }),
    part('rekomendaciya-ne-sohranilas', '[data-b640-section]', async (p) => {
      await clickOnReady(settle, p, {
        url: steps,
        button: 'Готово',
        reply: failed('Отметка не сохранилась. Повторите.'),
      });
      await shows(p, 'Отметка не сохранилась. Повторите.');
    }),
    part('razbor-pomog', '[data-b640-section]', async (p) => {
      const reply = json({ helped: true });
      await clickOnReady(settle, p, { url: feedback, button: 'Да', reply });
      await shows(p, 'Спасибо, ответ записан');
    }),
    part('otvet-ne-sohranilsya', REVIEW_LINE, async (p) => {
      await clickOnReady(settle, p, {
        url: feedback,
        button: 'Да',
        reply: failed('Ответ не сохранился. Повторите.'),
      });
      await shows(p, 'Ответ не сохранился. Повторите.');
    }),
    part('zagruzka', '[data-b640-section]', async (p) => {
      await openReview(settle, p, () => undefined);
      await shows(p, 'Загружаем разбор…');
    }),
    part('ne-zagruzilsya', REVIEW_LINE, async (p) => {
      await openReview(settle, p, failed('Разбор не загрузился.'));
      await shows(p, 'Разбор не загрузился.');
    }),
  ];
}
