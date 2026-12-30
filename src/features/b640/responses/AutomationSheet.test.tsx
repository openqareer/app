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

const { AutomationSheet } = await import('./AutomationSheet');

let view: Mounted | null = null;
afterEach(() => view?.unmount());

async function open(needsWorkCountries?: boolean) {
  const snapshot = {
    settings: { rules: { roles: ['COO'], platforms: ['site'], minimumMatchPercent: 80, excludeStopCompanies: true }, mode: 'approval_required' },
    autoApply: { waitingForApp: 0, ...(needsWorkCountries ? { needsWorkCountries } : {}) },
  } as unknown as CandidateAutomationSnapshot;
  const model = { needsPlan: false, dayLimit: 5, consentKeys: ['automatic_submission'], canSendAtOnce: true } as unknown as AutomationView;
  await act(async () => {
    view = mount(<AutomationSheet open snapshot={snapshot} view={model} outdated={false} onClose={vi.fn()} onSaved={vi.fn()} onFailed={vi.fn()} />);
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
