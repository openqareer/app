import { expect, test, type Page } from '../fixtures/test';
import { mockResponses, siteDraft } from './responsesFixture';
import { FULL } from './resumeDocumentFixture';

/** Снимок экрана для приёмки: `B640_SHOTS=<папка>`. */
async function shot(page: Page, name: string) {
  if (!process.env.B640_SHOTS) return;
  await page.waitForTimeout(600);
  await page.screenshot({
    path: `${process.env.B640_SHOTS}/${name}-${test.info().project.name}.png`,
  });
}

/** «Отклики» с данным раньше согласием. */
async function openWithConsent(page: Page, on: boolean, versionId: string) {
  await mockResponses(page, { automation: on, plan: 'max' });
  await page.unroute('**/api/v1/candidate/automation**');
  const consents = ['drafts', 'send_after_approval', 'notifications', 'automatic_submission'].map(
    (key) => ({
      id: key,
      key,
      version: '1',
      text: '',
      acceptedAt: '2026-12-01T10:00:00.000Z',
      revokedAt: null,
    }),
  );
  const window = { start: '09:00', end: '19:00' };
  const schedule = {
    timezone: 'Europe/Moscow',
    dailyLimits: { hh: 20, linkedin: 10, site: 10 },
    minPauseMinutes: 5,
    maxPauseMinutes: 15,
    sendWindows: { hh: window, linkedin: window, site: window },
    quietWindows: [],
    excludedDates: [],
    breakAfterSent: 5,
    breakMinutes: 30,
    stopAfterErrors: 1,
  };
  await page.route('**/api/v1/candidate/automation**', (route) =>
    route.fulfill({
      json: {
        data: {
          settings: {
            candidateId: 'candidate-fixture',
            enabled: on,
            mode: 'automatic',
            pausedUntil: null,
            updatedAt: null,
            rules: {
              roles: ['Руководитель разработки', 'Engineering Manager'],
              minimumMatchPercent: 80,
              platforms: ['hh', 'linkedin', 'site'],
              excludeStopCompanies: true,
            },
          },
          consents,
          stopCompanies: [],
          queueCounts: {},
          deliveryStats: { sentToday: 0, failedWeek: 0, attemptedWeek: 0 },
          schedule,
          schedulerRuntime: { emergencyPaused: false },
          linkedinPublishing: { enabled: false, reason: '' },
          ...schedule,
          autoApply: {
            stop: versionId.endsWith('1.1')
              ? { code: 'apply_mandate_required', company: null, applicationId: null }
              : null,
            unconfirmed: null,
            waiting: null,
            unanswered: 0,
            waitingForApp: 0,
          },
        },
      },
    }),
  );
  const consent = {
    id: 'c1',
    capability: 'actions_on_behalf',
    versionId: versionId,
    grantedAt: '2026-12-01T10:00:00.000Z',
    revokedAt: null,
  };
  await page.route('**/api/v1/me/consents**', (route) =>
    route.fulfill({ json: { data: { consents: [consent] } } }),
  );
  await page.goto('/app/responses', { waitUntil: 'domcontentloaded' });
}

for (const on of [true, false]) {
  test(`B965: прежнее согласие, автоотклики ${on ? 'включены' : 'выключены'}`, async ({ page }) => {
    await openWithConsent(page, on, 'actions_on_behalf-v1.1');
    await expect(page.getByRole('switch', { name: 'Автоотклики' })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText('Обновите согласие, без него')).toHaveCount(on ? 1 : 0);
    if (on) await shot(page, '5a-otkliki');
    await page.getByRole('button', { name: 'Настроить' }).first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Обновите согласие, без него')).toBeVisible();
    await shot(page, on ? '5b-nastroit' : '5b-off-nastroit');
    if (!on) return;
    await dialog.getByRole('link', { name: 'Обновить согласие' }).click();
    await expect(page).toHaveURL(/account\/data\?consent=/u);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    const renew = page.getByRole('button', { name: 'Обновить согласие' });
    await expect(renew).toBeFocused({ timeout: 15_000 });
    await expect(renew).toBeInViewport();
    await expect(page.getByText('автоотклики ждут обновления согласия')).toBeVisible();
    await shot(page, '5c-dannye');
  });
}

test('B1012: новая редакция согласия предлагается один раз, автоотклики не стоят', async ({
  page,
}) => {
  await openWithConsent(page, true, 'actions_on_behalf-v1.3');
  const offer = page.getByText('Обновите согласие, чтобы откликаться и там');
  await expect(offer).toBeVisible({ timeout: 15_000 });
  await shot(page, '1-otkliki');
  await page.getByRole('button', { name: 'Обновить согласие' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('правилами и условиями сайта')).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Дать согласие' })).toBeInViewport();
  await shot(page, '2-soglasie');
  await dialog.getByRole('button', { name: 'Отмена' }).click();
  await page.getByRole('button', { name: 'Не сейчас' }).click();
  await expect(offer).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('switch', { name: 'Автоотклики' })).toBeVisible({ timeout: 15_000 });
  await expect(offer).toHaveCount(0);
});

test('B965: профиль изменили после одобрения — у кнопки сказано, почему резюме новое', async ({
  page,
}) => {
  await mockResponses(page, { applications: siteDraft() });
  await page.route('**/api/v1/candidate/b640/vacancies/*', (route) =>
    route.fulfill({
      status: 404,
      json: { error: { code: 'vacancy_not_found', message: 'Вакансия не найдена.' } },
    }),
  );
  await page.route('**/api/v1/candidate/vacancies/*/resume-edits', (route) =>
    route.fulfill({ json: { data: { edits: [], lang: 'ru' } } }),
  );
  await page.route('**/api/v1/candidate/vacancies/*/letter-approvals/latest', (route) =>
    route.fulfill({
      json: {
        data: {
          approval: {
            applicationId: 'a-draft',
            documentId: 'doc-1',
            approvedAt: '2026-12-20T10:00:00.000Z',
            status: 'approved',
            sent: false,
            resume: {
              kind: 'targeted',
              versionId: 'v-1',
              documentId: 'doc-2',
              snapshotAt: '2026-12-20T10:00:00.000Z',
            },
            subject: null,
            body: 'Здравствуйте! Руковожу платформой 8 лет.',
            variantId: null,
            resumeOutdated: true,
          },
        },
      },
    }),
  );
  await page.route('**/api/v1/candidate/vacancies/*/letter-resume', (route) =>
    route.fulfill({ json: { data: { ready: true, replaceable: true, versionId: 'v-2' } } }),
  );
  await page.route('**/api/v1/candidate/resume/versions/*', (route) =>
    route.fulfill({
      json: {
        data: {
          version: {
            id: 'v-2',
            title: 'Head of Engineering',
            revision: 2,
            snapshot: { document: FULL },
          },
          currentMasterRevision: 'r',
        },
      },
    }),
  );
  await page.goto('/app/responses/a-draft/letter?step=resume', { waitUntil: 'domcontentloaded' });
  const line = page.getByText('Профиль изменился, проверьте новое резюме');
  await expect(line).toBeVisible({ timeout: 15_000 });
  await line.scrollIntoViewIfNeeded();
  await shot(page, '3-rezume');
});

test('B965: «Перейти на Max» закрывает окно настроек', async ({ page }) => {
  await mockResponses(page, { plan: 'pro' });
  await page.goto('/app/responses', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Настроить' }).first().click();
  await page.getByRole('dialog').getByRole('link', { name: 'Перейти на Max' }).click();
  await expect(page).not.toHaveURL(/responses/u);
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
