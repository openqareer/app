import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from '../fixtures/test';
import { LETTER, mockApply } from './applyFixture';
import { phone } from './applyPhone';
import { expectGates } from './gates';
import { siteDraft } from './responsesFixture';
import { FULL } from './resumeDocumentFixture';

const SHOTS = process.env.B640_SHOTS;
const AT = '2026-12-24T09:00:00.000Z';

const item = {
  vacancyId: 'cluster-a-draft',
  applicationId: 'a-draft',
  title: 'Head of Engineering',
  company: 'Гринкод',
  url: 'https://boards.greenhouse.io/acme/jobs/1',
  reason: 'other',
  host: 'boards.greenhouse.io',
  state: 'needs_answer',
  preparing: false,
  missingAnswers: 4,
  letter: LETTER,
  createdAt: AT,
};

/** Отклик с вопросами, чьё одобренное резюме разошлось с профилем: собрано новое. */
async function mockOutdated(page: Page) {
  const applications = siteDraft().map((entry) =>
    entry.id === 'a-draft' ? { ...entry, materials: { coverLetter: true, resume: true } } : entry,
  );
  await mockApply(page, { questionnaire: true, applications });
  const resume = (versionId: string) => ({
    kind: 'targeted',
    versionId,
    documentId: `doc-${versionId}`,
    snapshotAt: AT,
  });
  const attached: string[] = [];
  await page.route('**/api/v1/candidate/b640/responses/summary', (route) =>
    route.fulfill({
      json: {
        data: {
          autoApplicationIds: [],
          approvedLetterIds: ['a-draft'],
          outdatedResumeIds: attached.length ? [] : ['a-draft'],
        },
      },
    }),
  );
  await page.route('**/api/v1/candidate/vacancies/*/letter-approvals/latest', (route) =>
    route.fulfill({
      json: {
        data: {
          approval: {
            applicationId: 'a-draft',
            documentId: 'doc-1',
            approvedAt: AT,
            status: 'approved',
            sent: false,
            resume: resume(attached.at(-1) ?? 'v-old'),
            subject: null,
            body: LETTER,
            variantId: null,
            ...(attached.length ? {} : { resumeOutdated: true }),
          },
        },
      },
    }),
  );
  await page.route('**/api/v1/candidate/vacancies/*/resume-edits', (route) =>
    route.fulfill({ json: { data: { edits: [], lang: 'ru' } } }),
  );
  await page.route('**/api/v1/candidate/vacancies/*/letter-resume', (route) => {
    if (route.request().method() !== 'PUT')
      return route.fulfill({
        json: { data: { ready: true, replaceable: true, versionId: 'v-new' } },
      });
    const { versionId } = route.request().postDataJSON() as { versionId: string };
    attached.push(versionId);
    return route.fulfill({ json: { data: { resume: resume(versionId) } } });
  });
  await page.route('**/api/v1/candidate/resume/versions/*', (route) => {
    const id = new URL(route.request().url()).pathname.split('/').at(-1);
    const version = { id, title: item.title, revision: 1, snapshot: { document: FULL } };
    return route.fulfill({ json: { data: { version, currentMasterRevision: 'r' } } });
  });
  await page.route('**/api/v1/candidate/manual-applications**', (route) => {
    const list = new URL(route.request().url()).pathname.endsWith('/manual-applications');
    return route.fulfill({ json: { data: list ? [item] : item } });
  });
  return attached;
}

async function shoot(page: Page, name: string) {
  if (!SHOTS) return;
  mkdirSync(SHOTS, { recursive: true });
  const width = page.viewportSize()?.width;
  await page.screenshot({ path: `${SHOTS}/new-resume-${name}-${width}.png` });
}

test('B955: список зовёт проверить новое резюме, на экране его одобряют первым', async ({
  page,
}) => {
  const attached = await mockOutdated(page);
  await page.goto('/app/responses', { waitUntil: 'domcontentloaded' });
  const row = page.locator('tr[data-response-id="a-draft"]');
  await expect(row).toContainText('Проверьте новое резюме', { timeout: 15_000 });
  await expect(row).not.toContainText('без ответа');
  await shoot(page, 'list');
  // На 390 действие открывается в раскрытом отклике.
  if (phone(page)) await row.click();
  await page.getByRole('link', { name: 'Проверить', exact: true }).first().click();

  const approve = page.getByRole('button', { name: 'Одобрить резюме' });
  await expect(approve).toHaveClass(/is-primary/u, { timeout: 15_000 });
  await expect(approve).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('article', { name: 'Резюме' })).toBeInViewport();
  const reason = page.getByText('Профиль изменился, проверьте новое резюме');
  await expect(reason).toBeInViewport({ ratio: 1 });
  const [line, button] = [(await reason.boundingBox())!, (await approve.boundingBox())!];
  const gap = button.y - (line.y + line.height);
  expect(gap, 'строка прямо над кнопкой').toBeGreaterThanOrEqual(0);
  expect(gap, 'между строкой и кнопкой ничего нет').toBeLessThanOrEqual(24);
  const send = page.getByText('Откликнуться', { exact: true }).last();
  await expect(send).toBeVisible();
  await expect(send).not.toHaveClass(/is-primary/u);
  await expect(page.getByRole('button', { name: 'Отметить отправленным' })).toBeEnabled();
  await expectGates(page);
  await shoot(page, 'apply');

  await approve.click();
  await expect(send).toHaveClass(/is-primary/u);
  await expect(reason).toHaveCount(0);
  expect(attached).toEqual(['v-new']);
  await shoot(page, 'approved');
});
