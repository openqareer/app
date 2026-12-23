import { expect, test, type Page } from '../fixtures/test';
import { mockSignedInCabinet } from '../fixtures/mockSignedInCabinet';

const SHOTS = process.env.B640_SHOTS;
const CYRILLIC = /[а-яё]/iu;
/** Оболочка и заголовки: содержимое разделов переводится своими карточками. */
const SHELL = ['.rail', '.topbar', '.bottomnav', '.sec-tabs', '.crumbs', '.skip'];
const PATHS = [
  '/app/today',
  '/app/profile',
  '/app/career',
  '/app/vacancies',
  '/app/responses',
  '/app/diary',
  '/app/account',
  '/app/account/connections',
  '/app/notifications',
  '/app/tariffs',
];

async function openEnglish(page: Page, interfaceLanguage: 'ru' | 'en' = 'en'): Promise<void> {
  await mockSignedInCabinet(page, {
    cabinetB640: true,
    initialSession: {
      id: 'candidate-en',
      username: 'alex.morgan',
      displayName: 'Alex Morgan',
      role: 'candidate',
      emailVerified: true,
      features: { cabinetB640: true },
      interfaceLanguage,
    },
  });
  await page.goto('/app', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('html')).toHaveAttribute('lang', interfaceLanguage, {
    timeout: 15_000,
  });
  await expect(page.getByTestId('cabinet-b640')).toBeVisible({ timeout: 15_000 });
}

async function go(page: Page, path: string): Promise<void> {
  await page.evaluate((to) => {
    window.history.pushState(null, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
}

/** Видимый текст, подписи для чтения с экрана и обрезанные надписи оболочки. */
async function readShell(page: Page) {
  return page.evaluate((selectors) => {
    const shown = selectors
      .flatMap((selector) => [...document.querySelectorAll<HTMLElement>(`.b640 ${selector}`)])
      .filter((element) => element.getClientRects().length > 0);
    const all = shown.flatMap((element) => [
      element,
      ...element.querySelectorAll<HTMLElement>('*'),
    ]);
    return {
      text: shown.map((element) => element.innerText),
      labels: all.flatMap((element) =>
        ['aria-label', 'title', 'placeholder'].map((name) => element.getAttribute(name) ?? ''),
      ),
      clipped: all
        .filter((element) => element.matches('h1, span, a') && !element.matches('.vh, .vh *'))
        .filter((element) => {
          const box = element.closest('a, button, h1')?.getBoundingClientRect();
          const own = element.getBoundingClientRect();
          const cut =
            getComputedStyle(element).overflowX !== 'visible' &&
            element.scrollWidth > element.clientWidth + 1;
          const outside = box && element.matches('.rail span, .bottomnav span');
          return cut || (outside && (own.left < box.left - 1 || own.right > box.right + 1));
        })
        .map((element) => element.innerText),
      overflow: document.documentElement.scrollWidth - window.innerWidth,
    };
  }, SHELL);
}

test.describe('B845: оболочка кабинета на английском', () => {
  test('в оболочке всех разделов нет русского текста, обрезки и прокрутки вбок', async ({
    page,
  }, testInfo) => {
    await openEnglish(page);
    for (const path of PATHS) {
      await go(page, path);
      await expect(page.locator('[data-b640-node]').first()).toBeVisible();
      await expect(page.locator('[data-b640-node="not-found"]'), path).toHaveCount(0);
      const shell = await readShell(page);
      expect(shell.text.join('\n'), path).not.toMatch(CYRILLIC);
      expect(shell.labels.join('\n'), path).not.toMatch(CYRILLIC);
      expect(shell.clipped, path).toEqual([]);
      expect(shell.overflow, path).toBeLessThanOrEqual(0);
      if (SHOTS) {
        const name = path.split('/').pop();
        await page.screenshot({ path: `${SHOTS}/en-${name}-${testInfo.project.name}.png` });
      }
    }
  });

  test('1440: у «Дневника» есть подсказка «Кто видит»', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop-1440', 'на 390 раздел открывают из меню «Ещё»');
    await openEnglish(page);
    await go(page, '/app/diary');
    await expect(page.getByRole('button', { name: 'Who can see this' })).toBeVisible();
  });

  test('390: меню «Ещё» на английском', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile-390', 'меню есть только на телефоне');
    await openEnglish(page);
    await page.getByRole('button', { name: 'More', exact: true }).click();
    await expect(page.getByRole('menuitem')).toHaveText([
      'Career',
      'Career journal',
      /^Notifications/u,
      'Plans',
      'AAccount',
    ]);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/en-more-mobile-390.png` });
  });

  test('список языков: стрелки язык не меняют, нажатие сохраняет; русскому словарь не грузится', async ({
    page,
  }) => {
    const loaded: string[] = [];
    page.on('request', (request) => loaded.push(new URL(request.url()).pathname));
    await openEnglish(page, 'ru');
    await go(page, '/app/account/app');
    const list = page.getByRole('group', { name: 'Язык' });
    const russian = list.getByRole('button', { name: 'Русский' });
    const english = list.getByRole('button', { name: 'English' });
    await expect(russian).toHaveAttribute('aria-pressed', 'true');
    expect((await english.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    await russian.focus();
    await page.keyboard.press('ArrowRight');
    expect(loaded.filter((path) => path.includes('interface-language'))).toEqual([]);
    expect(loaded.filter((path) => /dictionar|\/en-[\w-]+\.js/iu.test(path))).toEqual([]);

    const saved = page.waitForRequest('**/api/v1/account/interface-language');
    await english.click();
    expect((await saved).postDataJSON()).toEqual({ language: 'en' });
  });
});
