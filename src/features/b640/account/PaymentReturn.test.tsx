// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mount, type Mounted } from '../kit/testDom';
import { PaymentReturn } from './PaymentReturn';

const getCheckout = vi.hoisted(() => vi.fn());
vi.mock('../../tariffs/tariffUpgradeApi', () => ({ getCandidateCheckout: getCheckout }));
vi.mock('../shell/Link', () => ({
  Link: ({ to, children }: { to: string; children: React.ReactNode }) => <a href={to}>{children}</a>,
}));

let view: Mounted | null = null;
function render(element: React.ReactElement): HTMLElement {
  view = mount(element);
  return view.container;
}
const shows = (text: string, timeout = 2_000) =>
  vi.waitFor(
    async () => {
      await act(async () => undefined);
      expect(view?.container.textContent).toContain(text);
    },
    { timeout },
  );

afterEach(() => {
  view?.unmount();
  view = null;
  getCheckout.mockReset();
  window.localStorage.clear();
});

const checkout = (status: string) => ({ invoiceId: 7, planId: 'basic', status });

describe('B875: итог сразу после возврата с оплаты', () => {
  it('Success: счёт читается сам и дочитывается, пока банк не подтвердил', async () => {
    getCheckout.mockResolvedValueOnce(checkout('pending')).mockResolvedValue(checkout('paid'));
    const onPaid = vi.fn();
    render(<PaymentReturn search="?OutSum=990.000000&InvId=7&SignatureValue=x" onPaid={onPaid} />);
    await shows('Оплата ещё не пришла');
    await shows('Standard подключён', 6_000);
    expect(onPaid).toHaveBeenCalledTimes(1);
    expect(getCheckout).toHaveBeenCalledWith(7);
  });

  it('Fail: «Платёж не прошёл» и повтор того же тарифа', async () => {
    getCheckout.mockResolvedValue(checkout('pending'));
    const root = render(<PaymentReturn search="?OutSum=990.000000&InvId=7" onPaid={vi.fn()} />);
    await shows('Платёж не прошёл');
    expect(root.querySelector('a')?.getAttribute('href')).toBe('/app/account/billing?pay=basic');
  });

  it('без номера в адресе берётся счёт, открытый в соседней вкладке', async () => {
    window.localStorage.setItem('oq:pending-checkout', JSON.stringify({ invoiceId: 7, at: Date.now() }));
    getCheckout.mockResolvedValue(checkout('paid'));
    render(<PaymentReturn search="" onPaid={vi.fn()} />);
    await shows('Standard подключён');
    expect(window.localStorage.getItem('oq:pending-checkout')).toBeNull();
  });

  it('обычный заход в раздел ничего не показывает и не запрашивает', () => {
    const root = render(<PaymentReturn search="" onPaid={vi.fn()} />);
    expect(root.textContent).toBe('');
    expect(getCheckout).not.toHaveBeenCalled();
  });
});
