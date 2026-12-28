import type { Page } from '@playwright/test';
import { expect, test } from '../fixtures/test';
import { mockSignedInCabinet } from '../fixtures/mockSignedInCabinet';
import { expectGates, GATES_WITHOUT_FIRST_SCREEN } from './gates';
import { installHhWindow } from './hhApplyFixture';

/** B982: «Подключения» → «Сменить резюме» в приложении: какое резюме уходит в автоотклики. */
const SHOTS = process.env.B640_SHOTS;
interface Resume {
  readonly id: string;
  readonly title: string;
  readonly updatedLabel?: string;
}
const RESUMES: readonly Resume[] = [
  { id: 'abc1', title: 'Руководитель разработки', updatedLabel: 'обновлено 24 декабря' },
  { id: 'abc2', title: 'Технический директор (CTO)', updatedLabel: 'обновлено 3 ноября' },
  { id: 'abc3', title: 'Директор по информационным технологиям' },
];
const DUTY =
  'Отвечал за платформу, на которой работают двенадцать продуктовых команд. Перевёл релизы с раза в месяц на ежедневные, сократил расходы на инфраструктуру на 40 %.';
const places = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    employer: `Компания ${index + 1}`,
    title: 'Руководитель разработки',
    period: `${2020 - index * 2} — ${2022 - index * 2}`,
    text: `${DUTY}\nСобрал команду из ${20 + index} человек.`,
  }));
const sections = {
  title: 'Руководитель разработки',
  about: 'Пятнадцать лет строю команды и платформы.',
  skills: ['Go', 'Kubernetes', 'PostgreSQL', 'Найм'],
  placesComplete: true,
  places: places(8),
};

type State = 'unread' | 'unconfirmed' | 'changed' | 'confirmed';

/** Сервер: первое резюме читается и подтверждается, второе скрыто и подтверждено. */
async function openChooser(
  page: Page,
  resumes: readonly Resume[] = RESUMES,
): Promise<{ failRead: (fails: boolean) => void }> {
  await mockSignedInCabinet(page, { cabinetB640: true, billing: { initialPlan: 'max' } });
  await installHhWindow(page);
  await page.addInitScript((resumes) => {
    const tauri = (
      window as unknown as {
        __TAURI_INTERNALS__: { invoke: (command: string, args?: unknown) => Promise<unknown> };
      }
    ).__TAURI_INTERNALS__;
    const { invoke } = tauri;
    tauri.invoke = async (command, args) => {
      if (command === 'read_hh_resume_visibility') return 'visible';
      const url = (args as { request?: { url?: string } } | undefined)?.request?.url;
      if (command !== 'read_connector_session_page' || url?.includes('/resume/'))
        return invoke(command, args);
      const body = resumes
        .map(
          ({ id, title, updatedLabel }) =>
            `<a href="/resume/${id}">${title}</a><p>${updatedLabel ?? ''}</p>`,
        )
        .join('');
      return { ok: true, url, body };
    };
  }, resumes);
  await page.route('**/api/v1/candidate/connections', (route) =>
    route.fulfill({
      json: {
        data: [
          {
            platform: 'hh',
            available: true,
            capabilities: [],
            importsCareerHistory: true,
            status: 'connected',
            accessMode: 'native_session_snapshot',
            connectedAt: '2026-11-01T09:00:00.000Z',
            lastImportedAt: '2026-12-24T09:40:00.000Z',
            factCount: 12,
          },
        ],
      },
    }),
  );
  const states = new Map<string, State>([['abc2', 'confirmed']]);
  let fails = false;
  const data = () => ({
    resumes: resumes.map((resume) => {
      const state = states.get(resume.id) ?? 'unread';
      const text = state === 'unread' ? {} : { sections, mark: `mark-${resume.id}` };
      return { ...resume, state, ...(resume.id === 'abc2' ? { hidden: true } : {}), ...text };
    }),
  });
  const base = '**/api/v1/candidate/hh/resumes';
  await page.route(base, (route) =>
    route.fulfill({
      json: {
        data: {
          resumes,
          selected: { id: 'abc1', title: resumes[0]!.title, text: 'т' },
          readAt: '2026-12-24T09:40:00.000Z',
        },
      },
    }),
  );
  await page.route(`${base}/auto-apply`, (route) => {
    if (route.request().method() === 'PUT') {
      const { resumeId, confirmed } = route.request().postDataJSON();
      states.set(resumeId, confirmed ? 'confirmed' : 'unconfirmed');
    }
    return route.fulfill({ json: { data: data() } });
  });
  await page.route(`${base}/auto-apply/read`, (route) => {
    if (fails)
      return route.fulfill({
        status: 409,
        json: { error: { code: 'hh_resume_not_whole', message: 'x', retryable: true } },
      });
    const { id } = route.request().postDataJSON().resume;
    if (!states.has(id)) states.set(id, 'unconfirmed');
    return route.fulfill({ json: { data: data() } });
  });
  await page.goto('/app/account/connections?hh=resumes', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.hh2-pick')).toHaveCount(resumes.length, { timeout: 20_000 });
  return { failRead: (value) => (fails = value) };
}

/**
 * «Выбрать резюме» n03c стоит в строке hh.ru по утверждённому макету, а список резюме бывает
 * длиннее экрана: эти два правила к окну не относятся, остальные проверяются.
 */
const CHOOSER_GATES = GATES_WITHOUT_FIRST_SCREEN.filter((name) => name !== 'row_actions');

test('список, чтение, длинный текст в прокрутке, подтверждение и его снятие', async ({
  page,
}, info) => {
  const shot = async (name: string) => {
    if (SHOTS)
      await page.screenshot({ path: `${SHOTS}/${name}-${info.project.name}.png`, fullPage: true });
  };
  /** Высота самих кнопок на 390, а не невидимой области вокруг них. */
  const expectTall = async () => {
    if (info.project.name !== 'mobile-390') return;
    for (const button of await page.locator('.hh-choose button:visible').all())
      expect(
        (await button.boundingBox())!.height,
        (await button.textContent())!,
      ).toBeGreaterThanOrEqual(44);
  };
  const server = await openChooser(page);
  const first = page.locator('.hh2-pick').first();
  const second = page.locator('.hh2-pick').nth(1);
  await expect(second).toContainText('Скрыто на hh.ru');
  await expect(second).toContainText('Подтверждено для автооткликов');
  await expect(first).not.toContainText('Подтверждено для автооткликов');
  await expect(first).toContainText('Не подтверждено для автооткликов');
  await expectGates(page, { only: CHOOSER_GATES });
  await expectTall();
  await shot('1-spisok');

  const width = async () => (await first.boundingBox())!.width;
  const closedWidth = await width();

  server.failRead(true);
  await first.getByRole('button', { name: /^Показать текст/u }).click();
  await expect(first).toContainText('Резюме не прочиталось');
  await expect(first.locator('.hh-auto-text')).toHaveCount(0);
  await expectTall();
  await shot('2-ne-prochitano');

  server.failRead(false);
  await first.getByRole('button', { name: 'Повторить' }).click();
  const text = first.locator('.hh-auto-text');
  await expect(text).toContainText('сократил расходы на инфраструктуру на 40 %');
  expect(await width()).toBe(closedWidth);
  expect(await text.evaluate((box) => box.scrollHeight > box.clientHeight + 100)).toBe(true);
  await expectGates(page, { only: CHOOSER_GATES });
  await expectTall();
  await shot('3-dlinnyj-tekst');

  await first.getByRole('button', { name: 'Подтвердить для автооткликов' }).click();
  await expect(first).toContainText('Подтверждено для автооткликов');
  await expect(second).toContainText('Подтверждено для автооткликов');
  await expectTall();
  await shot('4-podtverzhdeno');

  await first.getByRole('button', { name: 'Снять подтверждение' }).click();
  await expect(first).not.toContainText('Подтверждено для автооткликов');
  await expect(first.getByRole('button', { name: 'Подтвердить для автооткликов' })).toBeVisible();
  await shot('5-snyato');
});

test('десять длинных резюме: страница прокручивается, кнопка под текстом видна и нажимается', async ({
  page,
}, info) => {
  const many = Array.from({ length: 10 }, (_, index) => ({
    id: `abc${index + 1}`,
    title: `Руководитель разработки высоконагруженных платформ и продуктовых команд, вариант ${index + 1}`,
  }));
  await openChooser(page, many);
  const last = page.locator('.hh2-pick').last();
  await last.getByRole('button', { name: /^Показать текст/u }).click();
  const confirm = last.getByRole('button', { name: 'Подтвердить для автооткликов' });
  await expect(confirm).toBeVisible();
  // Проверка вёрстки прокручивает страницу наверх, поэтому она раньше прокрутки к кнопке.
  await expectGates(page, { only: CHOOSER_GATES });
  // Нажатие без прокрутки ниже доказывает, что кнопку не закрывает нижняя навигация.
  await confirm.evaluate((button) => button.scrollIntoView({ block: 'center' }));
  await expect(confirm).toBeInViewport({ ratio: 1 });
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/6-desyat-${info.project.name}.png` });
  const box = (await confirm.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(last).toContainText('Подтверждено для автооткликов');
  const done = page.getByRole('button', { name: 'Выбрать резюме', exact: true });
  await done.scrollIntoViewIfNeeded();
  await expect(done).toBeInViewport({ ratio: 1 });
});
