// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mount, type Mounted } from '../b640/kit/testDom';
import { AdminPaymentsView } from './AdminPaymentsView';

let view: Mounted | null = null;
afterEach(() => {
  view?.unmount();
  view = null;
  vi.unstubAllGlobals();
});

describe('B875: раздел «Оплаты»', () => {
  it('показывает счётчики, кто и сколько, и причину срыва', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            data: {
              counts: { created: 3, paid: 1, unpaid: 2, errors: 4 },
              items: [
                {
                  invoiceId: 7, createdAt: '2026-11-10T10:00:00.000Z', username: 'client.one', planId: 'basic',
                  amountKopecks: 99_000, status: 'failed', problem: 'gateway_failed',
                },
              ],
            },
          }),
          { headers: { 'content-type': 'application/json' } },
        ),
      ),
    );
    view = mount(<AdminPaymentsView />);
    const root = view.container;
    await vi.waitFor(async () => {
      await act(async () => undefined);
      expect(root.textContent).toContain('@client.one · Standard · 990 ₽');
    });
    expect(root.querySelectorAll('.admin-stat-card__value')[3]?.textContent).toBe('4');
    expect(root.textContent).toContain('Робокасса отклонила создание счёта или не ответила');
  });
});
