// @vitest-environment jsdom
// @vitest-environment-options {"url":"https://openqareer.com/signup"}
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetFunnelState } from '../../services/funnelAnalytics';
import { apiFetch } from './apiClient';

// B864: транспорт кабинета шлёт шаг только после успешного ответа и только по согласию.
const json = (status: number, data: unknown = {}) =>
  new Response(JSON.stringify({ data }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

function statsCalls(fetchMock: ReturnType<typeof vi.fn>): string[] {
  return fetchMock.mock.calls
    .map((call) => String(call[0]))
    .filter((url) => url.includes('stats.openqareer.com'));
}

describe('шаги воронки через apiFetch', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    resetFunnelState();
    window.localStorage.clear();
    fetchMock = vi.fn(async (url: string) =>
      String(url).includes('stats.openqareer.com') ? new Response(null) : json(201, { id: 'u-1' }),
    );
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  const consent = () =>
    window.localStorage.setItem(
      'oq-consent-cabinet',
      JSON.stringify({ v: 1, mc: true, at: new Date().toISOString() }),
    );

  it('без нового согласия ни одного запроса к stats.openqareer.com, даже при прежнем mt', async () => {
    window.localStorage.setItem(
      'oq-consent-analytics',
      JSON.stringify({ ym: true, mt: true, at: new Date().toISOString() }),
    );
    await apiFetch('/api/v1/auth/register', { method: 'POST', body: '{}' });
    await apiFetch('/api/v1/candidate/resume/import', { method: 'POST', body: '{}' });
    expect(statsCalls(fetchMock)).toEqual([]);
  });

  it('с согласием регистрация шлёт одно событие с названием шага и без данных ответа', async () => {
    consent();
    const response = await apiFetch('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email: 'ivan@example.com', displayName: 'Иван' }),
    });
    expect(response.status).toBe(201);
    const calls = statsCalls(fetchMock);
    expect(calls).toHaveLength(1);
    const url = new URL(calls[0]);
    expect(url.searchParams.get('e_a')).toBe('signup_completed');
    expect(url.searchParams.get('url')).toBe('https://openqareer.com/signup');
    expect(decodeURIComponent(calls[0])).not.toMatch(/ivan|Иван|u-1/u);
    expect(fetchMock.mock.calls.find((c) => String(c[0]).includes('stats'))?.[1]).toMatchObject({
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    });
  });

  it('ответ с ошибкой шага не засчитывает', async () => {
    consent();
    fetchMock.mockImplementation(async () => json(422));
    await expect(
      apiFetch('/api/v1/auth/register', { method: 'POST', body: '{}' }),
    ).resolves.toBeDefined();
    expect(statsCalls(fetchMock)).toEqual([]);
  });
});
