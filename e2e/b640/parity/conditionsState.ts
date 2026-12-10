import type { Page } from '@playwright/test';
import { openCareer } from '../careerFixture';

/** Условия поиска по набору макета career-conditions#usloviya (числа и выбранные места). */
const PLACE_COUNTS = {
  relocationHelp: 16,
  remote: 64,
  remoteFrom: { ru: 52, any: 12 },
  places: [
    { location: 'Москва', region: 'ru', count: 208 },
    { location: 'Санкт-Петербург', region: 'ru', count: 22 },
    { location: 'Казань', region: 'ru', count: 9 },
    { location: 'Белград, Сербия', count: 9 },
    { location: 'Дубай, ОАЭ', count: 7 },
    { location: 'Ереван, Армения', count: 6 },
    { location: 'Берлин, Германия', count: 5 },
    { location: 'Амстердам, Нидерланды', count: 4 },
  ],
};

const PROFILE = {
  citizenship: ['РФ'],
  searchLocations: ['Москва', 'Удалённо из РФ', 'Сербия'],
  languages: [],
  workFormats: ['home_market', 'remote_home'],
  salaryFloor: 250_000,
  salaryCurrency: 'RUB',
  hasFamily: false,
};

export async function openConditionsMockup(page: Page): Promise<void> {
  await openCareer(page, '/app/career?view=conditions');
  await page.route(
    (url) => url.pathname.endsWith('/candidate/condition-place-counts'),
    (route) => route.fulfill({ json: { data: PLACE_COUNTS } }),
  );
  await page.route(
    (url) => url.pathname.endsWith('/candidate/decision-profile'),
    (route) => route.fulfill({ json: { data: PROFILE } }),
  );
  await page.reload();
  await page.locator('.cc-form, .lead.cc').first().waitFor();
}
