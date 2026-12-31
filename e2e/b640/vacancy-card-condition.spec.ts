import type { Page } from '@playwright/test';
import { ADVICE_FIT } from '../../src/features/b640/vacancies/card/desktop/testFit';
import { expect, test } from '../fixtures/test';
import { openV2Card } from './vacancyV2Fixture';

/** Причина без процента стоит на месте «Мало требований для расчёта» и не двигает соседей. */
function unscored(gate?: string): object {
  const requirements = gate ? ADVICE_FIT.requirements : ADVICE_FIT.requirements.slice(0, 2);
  return {
    state: 'ready',
    requirements,
    result: {
      status: gate ? 'blocked' : 'unknown',
      dataState: 'unknown',
      coveragePercent: null,
      coverage: { matched: 0, total: requirements.length, unknown: requirements.length },
      reason: gate ? 'blocked_gate' : 'too_few_skills',
      gates: gate ? { [gate]: { status: 'blocked', reason: 'x' } } : {},
      assessments: [],
    },
  };
}

const NOTICE = '.vc2-col > .vc2-notice';

async function layout(page: Page, text: string) {
  const notice = page.locator(NOTICE);
  await expect(notice).toContainText(text, { timeout: 20_000 });
  const top = async (selector: string) =>
    Math.round((await page.locator(selector).first().boundingBox())!.y);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
  return {
    notice: await top(NOTICE),
    text: await top('.vc2-text'),
    money: await top('.vc2-money'),
    company: await top('.vc2-company'),
  };
}

test('причина без процента: регион, уровень, самая длинная; соседние блоки на месте', async ({
  page,
}, info) => {
  await openV2Card(page, { fit: unscored() });
  const few = await layout(page, 'Мало требований для расчёта');
  const reasons = [
    ['region', 'Регион вакансии не входит в ваши условия поиска'],
    ['level', 'Уровень вакансии не входит в ваши условия поиска'],
    ['workAuthorization', 'Вакансия требует права на работу, которого нет в профиле'],
  ] as const;
  for (const [gate, text] of reasons) {
    await openV2Card(page, { fit: unscored(gate) });
    expect(await layout(page, text), gate).toEqual(few);
    await expect(page.locator(NOTICE)).not.toContainText('Мало требований');
    const shots = process.env.OQ_SHOTS_DIR;
    if (shots) await page.screenshot({ path: `${shots}/reason-${gate}-${info.project.name}.png` });
  }
});
