import { expect, test } from '../fixtures/test';
import { openResume } from './openResumeFixture';
import { FULL } from './resumeDocumentFixture';

test.use({ browserName: 'webkit' });

// eslint-disable-next-line no-empty-pattern -- Playwright требует разбор первым аргументом
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== 'desktop-1440', 'колесо мыши');
});

/** Резюме длиннее одного листа. */
const LONG = {
  ...FULL,
  experience: Array.from({ length: 6 }, () => FULL.experience).flat(),
};

test('Прод 31.12: «Открыть» — резюме листается до конца колесом внутри окна', async ({ page }) => {
  await openResume(page, LONG);
  await page.goto('/app/responses/a-draft/letter', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Открыть', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Резюме' });
  const sheet = dialog.getByRole('article', { name: 'Резюме' });
  await expect(sheet).toBeVisible();
  const box = (await dialog.boundingBox())!;
  const size = page.viewportSize()!;
  const pageTop = () => page.evaluate(() => [scrollY, document.scrollingElement!.scrollTop]);
  const before = await pageTop();
  const measure = await dialog.evaluate((node) => {
    const body = node.querySelector('.pf-db')!;
    return { dialog: node.clientHeight, body: body.clientHeight, content: body.scrollHeight };
  });
  expect(measure.content).toBeGreaterThan(size.height);
  expect(measure.body).toBeLessThanOrEqual(measure.dialog);
  await page.mouse.move(box.x + box.width / 2, box.y + Math.min(box.height, size.height) / 2);
  for (let step = 0; step < 40; step += 1) await page.mouse.wheel(0, 600);
  await expect(sheet.getByText('Английский')).toBeInViewport();
  expect(await pageTop()).toEqual(before);
});
