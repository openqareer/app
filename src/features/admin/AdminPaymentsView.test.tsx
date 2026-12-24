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

describe('B883: отключение автопродления по обращению', () => {
  const row = {
    invoiceId: 7, createdAt: '2026-11-10T10:00:00.000Z', username: 'client.one', userId: 'user-1',
    planId: 'pro', amountKopecks: 99_000, status: 'paid', problem: null,
  };
  const json = (data: unknown) =>
    new Response(JSON.stringify({ data }), { headers: { 'content-type': 'application/json' } });

  async function open(confirmed: boolean) {
    let autoRenew = true;
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      if (init?.method === 'POST') {
        autoRenew = false;
        return json({ autoRenew: false });
      }
      return json({ counts: { created: 1, paid: 1, unpaid: 0, errors: 0 }, items: [{ ...row, autoRenew }] });
    });
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('confirm', vi.fn(() => confirmed));
    view = mount(<AdminPaymentsView />);
    const root = view.container;
    await vi.waitFor(async () => {
      await act(async () => undefined);
      expect(root.textContent).toContain('Отключить автопродление');
    });
    const button = [...root.querySelectorAll('button')].find((b) => b.textContent === 'Отключить автопродление');
    await act(async () => button?.click());
    const posts = () => fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST');
    return { root, posts };
  }

  it('после подтверждения шлёт запрос и убирает кнопку', async () => {
    const { root, posts } = await open(true);
    await vi.waitFor(async () => {
      await act(async () => undefined);
      expect(root.textContent).not.toContain('Отключить автопродление');
    });
    expect(posts()).toHaveLength(1);
    expect(String(posts()[0]?.[0])).toContain('/api/v1/admin/payments/user-1/cancel-renewal');
  });

  it('без подтверждения ничего не отправляет', async () => {
    const { posts } = await open(false);
    expect(posts()).toHaveLength(0);
  });
});
