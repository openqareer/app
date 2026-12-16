import { expect, test, type Page } from '../fixtures/test';
import { mockSignedInCabinet } from '../fixtures/mockSignedInCabinet';

/**
 * B877: резюме разобрано, а мест работы нет (студент) — «Загрузить резюме» главным действием не
 * возвращается ни на «Сегодня», ни в профиле. 1440 и 390 — проекты конфига.
 */

const STUDENT = {
  overview: {},
  goals: [],
  workplace: null,
  profileExperiences: [],
  profileDraft: {
    education: [
      { id: 'edu-1', institution: 'Псковский государственный университет', endDate: '2027' },
    ],
    skills: [
      { id: 'skill-1', name: 'Python' },
      { id: 'skill-2', name: 'SQL' },
      { id: 'skill-3', name: 'Figma' },
    ],
  },
  profileReader: {
    method: 'rules',
    model: null,
    promptRevision: null,
    readAt: '2026-12-16T12:00:00.000Z',
  },
};

async function openAs(page: Page, path: string): Promise<void> {
  await mockSignedInCabinet(page, { cabinetB640: true, careerDiary: STUDENT });
  await page.route('**/api/v1/candidate/status/today', (route) =>
    route.fulfill({
      json: {
        data: {
          today: {
            status: 'job_search',
            title: 'Ищу работу',
            chosen: false,
            since: null,
            modules: [{ key: 'next_action', title: 'Следующее действие' }],
            revert: null,
          },
        },
      },
    }),
  );
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  await expect(page.getByTestId('cabinet-b640')).toBeVisible({ timeout: 15_000 });
}

async function shot(page: Page, name: string, project: string): Promise<void> {
  const dir = process.env.SHOTS;
  if (dir) await page.screenshot({ path: `${dir}/${name}-${project}.png` });
}

test('B877: «Сегодня» после перезагрузки показывает разобранное резюме студента', async ({
  page,
}, testInfo) => {
  await openAs(page, '/app/today');
  await page.getByRole('button', { name: 'Пропустить' }).click();

  await expect(page.getByRole('heading', { name: 'Резюме прочитано' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Выбрать роль' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Открыть профиль' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Загрузить резюме' })).toHaveCount(0);
  await shot(page, 'today-student', testInfo.project.name);
});

test('B877: профиль студента не зовёт загрузить резюме главной кнопкой', async ({
  page,
}, testInfo) => {
  await openAs(page, '/app/profile');

  await expect(page.getByText('Python', { exact: true }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Загрузить резюме' })).toHaveCount(0);
  await shot(page, 'profile-student', testInfo.project.name);
});
