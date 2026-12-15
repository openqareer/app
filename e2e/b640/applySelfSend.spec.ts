import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from '../fixtures/test';
import { LETTER, mockApply } from './applyFixture';
import { phone } from './applyPhone';
import { expectGates } from './gates';
import { expectLastActionReachable } from './lastActionReachable';
import { responseFixtures } from './responsesFixture';
import { FULL } from './resumeDocumentFixture';

const SHOTS = process.env.B640_SHOTS;
const POST_URL = 'https://t.me/pm_jobs/812';
const EMAIL = 'hr@greencode.example';
const SEEN_AT = '2026-12-14T09:00:00.000Z';

/** Пост в Telegram-канале, отклик — письмом на адрес из текста вакансии. */
const card = {
  cluster: {
    id: 'cluster-a-draft',
    canonicalTitle: 'Head of Engineering',
    canonicalCompany: 'Гринкод',
    canonicalLocation: 'Удалённо',
    isRemote: true,
    workFormat: 'remote',
    descriptionSummary: `Резюме и письмо присылайте на ${EMAIL}.`,
    skills: [],
    primaryUrl: POST_URL,
    sources: [
      {
        sourceType: 'telegram',
        sourceId: 'tg',
        sourceName: 'Telegram',
        sourceUrl: POST_URL,
        observedAt: SEEN_AT,
      },
    ],
    firstObservedAt: SEEN_AT,
    lastSeenAt: SEEN_AT,
    status: 'active',
    vacanciesCount: 1,
  },
  explanation: {
    clusterId: 'cluster-a-draft',
    roleMatch: 'target',
    matchingPoints: [],
    missingPoints: [],
    matchingCount: 0,
    missingCount: 0,
    summary: '',
    calculatedAt: SEEN_AT,
  },
  applyTarget: {
    channel: 'email',
    url: POST_URL,
    formUrl: `mailto:${EMAIL}`,
    email: EMAIL,
    origin: 'text',
  },
};

const item = {
  vacancyId: 'cluster-a-draft',
  applicationId: 'a-draft',
  title: 'Head of Engineering',
  company: 'Гринкод',
  url: POST_URL,
  reason: 'email',
  host: 't.me',
  state: 'ready',
  preparing: false,
  missingAnswers: 0,
  letter: LETTER,
  createdAt: SEEN_AT,
};

function telegramDraft() {
  return responseFixtures().map((entry) =>
    entry.id === 'a-draft'
      ? { ...entry, vacancy: { ...(entry.vacancy as object), url: POST_URL, source: 'telegram' } }
      : entry,
  );
}

/** Полный профиль: резюме собрано под вакансию, письмо одобрено, адрес известен. */
async function mockEmailItem(page: Page) {
  await mockApply(page, { approvedBody: LETTER, applications: telegramDraft() });
  await page.route('**/api/v1/candidate/b640/vacancies/*', (route) =>
    route.fulfill({ json: { data: card } }),
  );
  await page.route('**/api/v1/candidate/vacancies/*/resume-edits', (route) =>
    route.fulfill({ json: { data: { edits: [], lang: 'ru' } } }),
  );
  await page.route('**/api/v1/candidate/vacancies/*/letter-resume', (route) =>
    route.fulfill({ json: { data: { ready: true, versionId: 'v-1' } } }),
  );
  const version = {
    id: 'v-1',
    title: 'Head of Engineering',
    revision: 1,
    snapshot: { document: FULL },
  };
  await page.route('**/api/v1/candidate/resume/versions/v-1', (route) =>
    route.fulfill({ json: { data: { version, currentMasterRevision: 'r' } } }),
  );
  await page.route('**/api/v1/candidate/manual-applications**', (route) => {
    const list = new URL(route.request().url()).pathname.endsWith('/manual-applications');
    return route.fulfill({ json: { data: list ? [item] : item } });
  });
}

/** Окно во всю высоту страницы: закреплённые панели встают вниз, а не поверх середины снимка. */
async function shoot(page: Page, path: string) {
  mkdirSync(SHOTS as string, { recursive: true });
  const width = page.viewportSize()?.width ?? 1440;
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.setViewportSize({ width, height });
  await page.screenshot({ path });
}

/** Сколько занимают закреплённые блок действия и нижнее меню: от верха кнопки до низа окна. */
async function pinnedHeight(page: Page) {
  const button = await page.getByRole('link', { name: 'Откликнуться' }).boundingBox();
  return (page.viewportSize()?.height ?? 0) - (button?.y ?? 0);
}

test.describe('B787: отклик письмом кандидат отправляет сам', () => {
  test('резюме файлом, письмо и адрес работодателя на одном экране', async ({ page }, testInfo) => {
    await mockEmailItem(page);
    await page.goto('/app/responses/a-draft/letter', { waitUntil: 'domcontentloaded' });

    await expect(page.getByText(EMAIL).first()).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('link', { name: 'Откликнуться' })).toHaveAttribute(
      'href',
      /^mailto:hr@greencode\.example\?subject=/u,
    );
    await expect(page.getByRole('link', { name: 'Написать' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Скачать' })).toBeVisible();
    await expect(page.getByText('Марина Соколова').first()).toBeVisible();
    await expect(page.getByText('в форму на сайте')).toHaveCount(0);
    await expectGates(page);

    if (phone(page)) {
      // Первый экран телефона: внизу только кнопка и отметка, почта — в странице под письмом.
      expect(await pinnedHeight(page)).toBeLessThanOrEqual(844 * 0.2);
      if (SHOTS) {
        mkdirSync(SHOTS, { recursive: true });
        await page.screenshot({ path: `${SHOTS}/self-send-fold.png` });
      }
      await expectLastActionReachable(page);
    }
    if (SHOTS) await shoot(page, `${SHOTS}/self-send-${testInfo.project.name}.png`);
  });
});
