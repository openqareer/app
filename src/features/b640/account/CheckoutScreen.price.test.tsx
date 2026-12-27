// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CoachApiError } from '../../coach/apiClient';
import { click, mount, type Mounted } from '../kit/testDom';
import { ToastHost } from '../kit/Toast';
import { nodeByCode } from '../routes';
import { ShellProvider } from '../shell/ShellContext';
import { BillingScreen } from './BillingScreen';

const api = vi.hoisted(() => ({ getSummary: vi.fn(), createCheckout: vi.fn() }));
vi.mock('../../shell/candidateBillingApi', () => ({
  getCandidateBillingSummary: api.getSummary,
  getCandidateBillingReceipts: async () => ({ receipts: [], nextCursor: null }),
  cancelCandidateBillingRenewal: vi.fn(),
}));
vi.mock('../../tariffs/tariffUpgradeApi', () => ({
  createCandidateCheckout: api.createCheckout,
  getCandidateCheckout: vi.fn(),
}));

const summary = (priceCurrency: 'RUB' | 'USD', priceMinor: number) => ({
  currentPlan: 'free',
  subscription: null,
  priceCurrency,
  plans: [
    {
      id: 'basic',
      name: 'Standard',
      amountKopecks: 99_000,
      currency: 'RUB',
      priceCurrency,
      priceMinor,
      interval: 'month',
    },
  ],
});

let view: Mounted | null = null;
afterEach(() => view?.unmount());

const settle = () => act(async () => new Promise<void>((done) => setTimeout(done, 0)));

async function openCheckout(): Promise<HTMLElement> {
  const value = {
    session: { username: 'a', role: 'candidate', emailVerified: true },
    path: '/app/account',
    search: '?pay=basic',
    match: null,
    consultantRoute: null,
    navigate: vi.fn(),
    signOut: async () => undefined,
    theme: 'light',
    setTheme: vi.fn(),
  } as unknown as Parameters<typeof ShellProvider>[0]['value'];
  view = mount(
    <ShellProvider value={value}>
      <BillingScreen node={nodeByCode('t03')!} />
      <ToastHost />
    </ShellProvider>,
  );
  await settle();
  return view.container;
}

const pay = (root: Element) =>
  [...root.querySelectorAll('button')].find(
    (item) => item.textContent?.trim() === 'Перейти к оплате',
  )!;

describe('B971: цена на экране оплаты равна счёту', () => {
  it('цена сменилась — видна новая, повторное нажатие уходит с новой валютой', async () => {
    api.getSummary
      .mockResolvedValueOnce(summary('RUB', 99_000))
      .mockResolvedValue(summary('USD', 1_900));
    api.createCheckout.mockRejectedValue(
      new CoachApiError('Цена изменилась.', 'billing_price_changed', false),
    );
    const root = await openCheckout();

    click(pay(root));
    await settle();

    expect(api.createCheckout.mock.calls[0]?.[0].shownCurrency).toBe('RUB');
    expect(root.textContent).toContain('Цена изменилась. Проверьте новую и нажмите ещё раз.');
    expect(root.querySelector('dl.kv')?.textContent).toContain('$19');
    click(pay(root));
    await settle();
    expect(api.createCheckout.mock.calls[1]?.[0].shownCurrency).toBe('USD');
  });
});
