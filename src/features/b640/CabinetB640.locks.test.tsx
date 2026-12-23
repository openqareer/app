// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '../coach/coachApi';
import { resetTariffFeatureCache } from '../tariffs/useTariffFeature';
import { CabinetB640 } from './CabinetB640';
import { mount, type Mounted } from './kit/testDom';

vi.mock('../shell/candidateBillingApi', () => ({
  getCandidateBillingSummary: () => Promise.resolve({ currentPlan: 'free' }),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const session: AuthUser = {
  username: 'free.test',
  email: null,
  displayName: 'Мария Соколова',
  role: 'candidate',
  isTest: true,
  candidateId: 'candidate-1',
  features: { cabinetB640: true },
};

let view: Mounted | null = null;

beforeEach(() => {
  resetTariffFeatureCache();
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({
      matches: false,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    })),
  );
  vi.stubGlobal(
    'fetch',
    vi.fn(() => new Promise<Response>(() => undefined)),
  );
});
afterEach(() => {
  view?.unmount();
  view = null;
  vi.unstubAllGlobals();
});

describe('«Мои связи» на Free: замок тарифа вместо ошибки загрузки', () => {
  it.each(['/app/profile/connections', '/app/profile/contacts'])(
    '%s',
    async (path) => {
      await act(async () => {
        view = mount(
          <CabinetB640
            session={session}
            path={path}
            onNavigate={() => undefined}
            onSessionChange={() => undefined}
          />,
        );
      });
      await vi.waitFor(
        () => expect(view!.container.querySelector('[data-feature-locked]')).not.toBeNull(),
        { timeout: 10_000 },
      );
      expect(view!.container.textContent).toContain('на тарифе Standard');
    },
    20_000,
  );
});
