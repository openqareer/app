import { expect, test, type Page } from '../fixtures/test';
import { matchedVacancyPage } from '../fixtures/readabilityWorkspace';
import { cabinetLanguage, expectEnglish, speakEnglish } from './englishCabinet';
import { PARITY_STATES } from './parity/states';
import { openCabinet } from './vacanciesFixture';
import { openV2Card } from './vacancyV2Fixture';
import { V2_STATES } from './vacancyV2States';

const SHOTS = process.env.B640_SHOTS;
/** Тот же проход по-русски — вторая половина пары снимков. */
const RUSSIAN = process.env.B640_SHOTS_LANG === 'ru';
const LIST = '/app/vacancies';
const ROW = '.b640 table.vt tbody tr.vt-row';

const OWN = {
  id: 'own-00000000-0000-4000-8000-000000000001',
  title: 'Руководитель платформы',
  company: 'Сфера Софт',
  location: 'Москва',
  workFormat: 'office',
  url: 'https://jobs.example.com/a/1',
  createdAt: '2026-11-18T10:00:00.000Z',
  coverage: { matched: 3, total: 5 },
  comparing: false,
};

const HIDDEN = {
  cluster: {
    id: 'hid-1',
    canonicalTitle: 'Руководитель платформы',
    canonicalCompany: 'Сфера Софт',
    canonicalLocation: 'Москва',
    isRemote: false,
    primaryUrl: 'https://example.com/careers',
    firstObservedAt: '2026-11-10T09:00:00Z',
    sources: [{ sourceId: 'hh', observedAt: '2026-11-10T09:00:00Z' }],
    companyFeatures: {},
  },
  explanation: { summary: '', calculatedAt: '2026-11-10T09:00:00Z' },
  hidden: { reasonId: 'comp-below', at: '2026-11-11T09:00:00Z' },
};

function parity(id: string): (page: Page) => Promise<void> {
  const state = PARITY_STATES.find((entry) => entry.id === id);
  if (!state) throw new Error(`Нет состояния ${id}`);
  return state.open;
}

async function openRowMenu(page: Page): Promise<void> {
  await openCabinet(page, LIST);
  await page.locator(ROW).first().locator('.va-more, .vw-more').first().click();
  await expect(page.locator('.va-m')).toBeVisible();
}

async function openTriage(page: Page, ok: boolean): Promise<void> {
  await openCabinet(page, LIST);
  await page.route('**/api/v1/candidate/b640/vacancy-triage', (route) => {
    if (!ok) return route.fulfill({ status: 500, json: { error: { message: 'x' } } });
    const rows = matchedVacancyPage(0, 45, 50).data.map(({ cluster }, index) => ({
      clusterId: cluster.id,
      verdict: index < 3 ? 'hide' : 'keep',
      ...(index < 3 ? { reason: 'role' } : {}),
    }));
    return route.fulfill({
      json: {
        data: {
          rows,
          questions: [],
          questionTotal: 0,
          summary: { total: rows.length, keep: rows.length - 3, hide: 3, needsData: 0 },
        },
        meta: { requestId: 'triage-1' },
      },
    });
  });
  await page.locator('.va-review').click();
  await expect(page.locator(ok ? 'section.is-triage' : '.vl-err')).toBeVisible();
}

async function openOwnError(page: Page): Promise<void> {
  await openCabinet(page, LIST, { own: [OWN] });
  await page.route('**/api/v1/candidate/b640/own-vacancies', (route) =>
    route.request().method() === 'POST'
      ? route.fulfill({
          json: { data: { outcome: 'unreadable', reason: 'failed' }, meta: { requestId: 'u' } },
        })
      : route.fallback(),
  );
  await page.locator('.va-addbtn').click();
  await page.locator('#va-add-in').fill('https://jobs.example.com/a/1');
  await page.locator('#va-add .va-add-foot .btn').click();
  await expect(page.locator('#va-add-st')).toBeVisible();
}

async function openHidden(page: Page): Promise<void> {
  await openCabinet(page, LIST, { hidden: [HIDDEN] });
  await page.locator('.vw-hidden summary').click();
  await expect(page.locator('.vw-hid-row')).toHaveCount(1);
}

async function openFilters(page: Page): Promise<void> {
  await openCabinet(page, LIST);
  await page.locator('.vw-fbar [aria-haspopup="dialog"]').first().click();
  await expect(page.locator('.vt-sheet')).toBeVisible();
}

async function openNothingFound(page: Page): Promise<void> {
  await openFilters(page);
  const today = RUSSIAN ? 'Сегодня' : { en: 'Today', de: 'Heute' }[cabinetLanguage()];
  await page.getByRole('button', { name: today, exact: true }).click();
  await page.locator('.vt-sheet input.vw-input[inputmode="numeric"]').fill('9000');
  await page.locator('.vt-sheet-show').click();
  await expect(page.locator('.vl-empty')).toBeVisible();
}

const STATES: readonly (readonly [string, (page: Page) => Promise<unknown>])[] = [
  ['list', (page) => openCabinet(page, LIST, { own: [OWN], applied: { 1: '2026-11-20' } })],
  ['no-experience', parity('vacancies#bez-opyta')],
  ['filters', openFilters],
  ['nothing-found', openNothingFound],
  ['row-menu', openRowMenu],
  ['triage', (page) => openTriage(page, true)],
  ['triage-failed', (page) => openTriage(page, false)],
  ['own-failed', openOwnError],
  ['hidden', openHidden],
  ['saved', parity('vacancies-saved#sohranennye')],
  ['saved-empty', (page) => openCabinet(page, '/app/vacancies/saved')],
  ['card', (page) => openV2Card(page)],
  ...V2_STATES.map(({ open }, index) => [`card-state-${index + 1}`, open] as const),
];

test.describe('B845: «Вакансии» на английском', () => {
  test.beforeEach(async ({ page }) => {
    if (!RUSSIAN) await speakEnglish(page);
  });

  for (const [name, open] of STATES) {
    test(`${name}: без русского текста, обрезки и прокрутки вбок`, async ({ page }, testInfo) => {
      await open(page);
      await settled(page);
      await shoot(page, name, testInfo.project.name);
      if (!RUSSIAN) await expectEnglish(page, '[data-testid="cabinet-b640"]');
    });
  }

  test('карточка: текст вакансии раскрыт, меню и письмо знакомому', async ({ page }, testInfo) => {
    await openV2Card(page);
    await settled(page);
    await page.locator('.vc2-text > summary').click();
    await page.locator('.vc2-more .vc2-ib').click();
    await shoot(page, 'card-open', testInfo.project.name);
    if (!RUSSIAN) await expectEnglish(page, '[data-testid="cabinet-b640"]');
  });
});

async function settled(page: Page): Promise<void> {
  await expect(page.locator('[data-b640-node]').first()).toBeVisible({ timeout: 20_000 });
}

async function shoot(page: Page, name: string, project: string): Promise<void> {
  if (!SHOTS) return;
  await page.screenshot({
    path: `${SHOTS}/${name}-${RUSSIAN ? 'ru' : 'en'}-${project}.png`,
    fullPage: true,
  });
}
