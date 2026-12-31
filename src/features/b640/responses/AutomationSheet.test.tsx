// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CandidateAutomationSnapshot } from '../../automation/automationApi';
import { mount, type Mounted } from '../kit/testDom';
import type { AutomationView } from './model/automationView';

vi.mock('../kit', async (original) => ({
  ...(await original<typeof import('../kit')>()),
  Link: ({ to, children }: { to: string; children: string }) => <a href={to}>{children}</a>,
}));
vi.mock('./data/useAsync', () => ({ useAsync: () => ({ state: { status: 'ready', data: null } }) }));
vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }));

const api = vi.hoisted(() => ({ updateCandidateAutomationRules: vi.fn(async () => ({})), saveCandidateAutomationSchedule: vi.fn(async () => ({})), countAutomationMatches: vi.fn(async () => 42) }));
vi.mock('../../automation/automationApi', async (original) => ({ ...(await original<object>()), ...api }));

const { AutomationSheet } = await import('./AutomationSheet');

let view: Mounted | null = null;
afterEach(() => view?.unmount());

async function open(needsWorkCountries?: boolean, rules: object = {}, autoApply: object = {}, startAtAnswers = false) {
  const snapshot = {
    settings: { rules: { roles: ['COO'], platforms: ['site'], minimumMatchPercent: 80, excludeStopCompanies: true, ...rules }, mode: 'approval_required' },
    autoApply: { waitingForApp: 0, ...(needsWorkCountries ? { needsWorkCountries } : {}), ...autoApply },
    schedule: { dailyLimits: { hh: 20, linkedin: 5, site: 5 } },
  } as unknown as CandidateAutomationSnapshot;
  const model = { needsPlan: false, dayLimit: 5, consentKeys: ['automatic_submission'], canSendAtOnce: true } as unknown as AutomationView;
  await act(async () => {
    view = mount(<AutomationSheet open snapshot={snapshot} view={model} outdated={false} startAtAnswers={startAtAnswers} onClose={vi.fn()} onSaved={vi.fn()} onFailed={vi.fn()} />);
  });
  return document.body;
}

describe('B922: автоотклики не знают, где кандидат вправе работать', () => {
  it('в настройках одна строка, и она ведёт к полю стран', async () => {
    const root = await open(true);
    expect(root.textContent).toContain('Укажите страны, где у вас есть право на работу');
    expect([...root.querySelectorAll('a')].map((link) => link.getAttribute('href'))).toContain('/app/career?view=conditions&field=work-countries');
  });

  it('пропусков нет: строки нет', async () => {
    expect((await open()).textContent).not.toContain('Укажите страны');
  });
});

describe('B1012: ответы для форм работодателей', () => {
  const picked = (root: HTMLElement, key: string) =>
    [...root.querySelectorAll<HTMLInputElement>(`[data-answer="${key}"] input`)].map((input) => input.checked);

  it('без ответа не выбрано ничего, SMS подставлен из анкеты, ответ из правил сильнее', async () => {
    const root = await open(false, { formAnswers: { adult: true } }, { recalledSms: false });
    expect(picked(root, 'background')).toEqual([false, false]);
    expect(picked(root, 'adult')).toEqual([true, false]);
    expect(picked(root, 'sms')).toEqual([false, true]);
  });

  it('ответы сохраняются вместе с правилами', async () => {
    const root = await open(false, { formAnswers: { adult: true } });
    await act(async () => root.querySelector<HTMLInputElement>('[data-answer="arbitration"] input[type="radio"]:not(:checked)')!.click());
    await act(async () => root.querySelector<HTMLInputElement>('input[id$="-consent"]')?.click());
    const save = [...root.querySelectorAll('button')].find((one) => one.textContent?.includes('Сохранить'))!;
    await act(async () => save.click());
    expect(api.updateCandidateAutomationRules).toHaveBeenCalledWith(
      expect.objectContaining({ roles: ['COO'], formAnswers: { adult: true, arbitration: true } }),
      expect.anything(),
    );
  });

  it('«Ответить» прокручивает к первому вопросу без ответа', async () => {
    const seen: (string | null)[] = [];
    Element.prototype.scrollIntoView = function scrollIntoView() { seen.push(this.getAttribute('data-answer')); };
    await open(false, { formAnswers: { background: true } }, {}, true);
    await act(async () => { await new Promise((resolve) => { setTimeout(resolve, 60); }); });
    expect(seen).toContain('companyRules');
  });
});
