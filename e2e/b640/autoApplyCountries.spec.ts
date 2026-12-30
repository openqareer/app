import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from '../fixtures/test';
import { mockApply } from './applyFixture';
import { mockResponses, siteDraft } from './responsesFixture';

const SHOTS = process.env.B640_SHOTS;

async function shoot(page: Page, name: string) {
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    .toBe(true);
  if (!SHOTS) return;
  mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${SHOTS}/${name}-${page.viewportSize()?.width}.png` });
}

test('B922: из настроек автооткликов кандидат называет страны, где может работать', async ({
  page,
}) => {
  await mockResponses(page, { automation: true, plan: 'max', needsWorkCountries: true });
  const saved: Record<string, unknown>[] = [];
  await page.route('**/api/v1/candidate/decision-profile', (route) => {
    if (route.request().method() === 'PUT')
      saved.push(route.request().postDataJSON() as Record<string, unknown>);
    const profile = saved.at(-1) ?? {
      citizenship: [],
      languages: [],
      workFormats: ['remote_home'],
      searchLocations: ['Москва'],
    };
    return route.fulfill({ json: { data: profile } });
  });
  await page.goto('/app/responses', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Настроить' }).first().click({ timeout: 15_000 });
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('Укажите страны, где у вас есть право на работу')).toBeVisible();
  await shoot(page, '1-nastroiki');

  await dialog.getByRole('link', { name: 'Указать', exact: true }).click();
  const field = page.getByRole('group', { name: 'Где у вас есть право на работу' });
  await expect(field).toBeInViewport({ timeout: 15_000 });
  await field.getByRole('button', { name: 'Страна' }).click();
  await page.getByRole('searchbox', { name: 'Найти: страна' }).fill('серб');
  await shoot(page, '2-poisk-strany');
  await page.getByRole('button', { name: 'Сербия' }).last().click();
  await expect(field.getByRole('button', { name: 'Сербия' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await shoot(page, '3-strana-vybrana');
  await page.getByRole('button', { name: 'Сохранить условия' }).click();
  await expect
    .poll(() => saved.at(-1)?.workRights)
    .toEqual([{ country: 'RS', status: 'authorized' }]);
});

test('B922: на экране одобрения вместо типовых вопросов — контакты автоотклика', async ({
  page,
}) => {
  await mockApply(page, { questionnaire: true, autoApply: true, applications: siteDraft() });
  const contact = {
    fullName: 'Марина Соколова',
    email: 'marina@example.com',
    phone: '+7 900 000-00-00',
    location: 'Казань, Россия',
    links: ['https://www.linkedin.com/in/marina-example'],
  };
  await page.route('**/api/v1/candidate/resume', (route) =>
    route.fulfill({ json: { data: { projection: { master: { contact } } } } }),
  );
  await page.goto('/app/responses/a-draft/letter', { waitUntil: 'domcontentloaded' });
  const contacts = page.getByRole('region', { name: 'Контакты' });
  await expect(contacts).toBeVisible({ timeout: 15_000 });
  for (const value of [contact.fullName, contact.email, contact.phone, contact.location])
    await expect(contacts).toContainText(value);
  await expect(contacts).toContainText('Согласие на обработку данных');
  await expect(contacts).toContainText('Если работодатель спросит что-то ещё, отклик подождёт вас');
  await expect(page.getByText('Вопросы работодателя')).toHaveCount(0);
  await expect(page.getByText('Резюме и письмо вставьте в форму')).toHaveCount(0);
  await contacts.evaluate((block) => block.scrollIntoView({ block: 'center' }));
  await shoot(page, '4-kontakty');
});
