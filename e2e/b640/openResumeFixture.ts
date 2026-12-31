import type { Page, Route } from '@playwright/test';
import { expect } from '../fixtures/test';
import { mockResponses, siteDraft } from './responsesFixture';

/** Шаг «Резюме» отклика с готовым листом. */
export async function openResume(
  page: Page,
  document: object,
  edits = (route: Route) => route.fulfill({ json: { data: { edits: [], lang: 'ru' } } }),
) {
  await mockResponses(page, { applications: siteDraft() });
  await page.route('**/api/v1/candidate/b640/vacancies/*', (route) =>
    route.fulfill({
      status: 404,
      json: { error: { code: 'vacancy_not_found', message: 'Вакансия не найдена.' } },
    }),
  );
  await page.route('**/api/v1/candidate/vacancies/*/resume-edits', edits);
  await page.route('**/api/v1/candidate/vacancies/*/letter-approvals/latest', (route) =>
    route.fulfill({ json: { data: { approval: null } } }),
  );
  await page.route('**/api/v1/candidate/vacancies/*/letter-resume', (route) =>
    route.fulfill({ json: { data: { ready: true, versionId: 'v-1' } } }),
  );
  await page.route('**/api/v1/candidate/resume/versions/v-1', (route) =>
    route.fulfill({
      json: {
        data: {
          version: { id: 'v-1', title: 'Head of Engineering', revision: 1, snapshot: { document } },
          currentMasterRevision: 'r',
        },
      },
    }),
  );
  await page.goto('/app/responses/a-draft/letter?step=resume', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('article', { name: 'Резюме' })).toBeVisible({ timeout: 15_000 });
}
