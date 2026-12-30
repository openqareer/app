import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { apiFetch } from './apiClient';
import { getRoleHypotheses } from './coachApi';

vi.mock('./apiClient', async (original) => ({
  ...(await original<typeof import('./apiClient')>()),
  apiFetch: vi.fn(),
}));

const fetchMock = vi.mocked(apiFetch);
const json = (body: unknown) =>
  new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });

beforeEach(() => {
  vi.useFakeTimers();
  fetchMock.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
});

// Прод 30.12: «Сегодня» и «Карьера» читают роли, пока подборка пересчитывается.
it('B940: роли дожидаются подборки и говорят серверу, что умеют ждать', async () => {
  fetchMock
    .mockResolvedValueOnce(json({ data: null, meta: { building: true, retryAfterMs: 3_000 } }))
    .mockResolvedValueOnce(json({ data: [{ id: 'a', title: 'Аналитик' }], meta: {} }));
  const read = getRoleHypotheses(undefined, 'Europe/Moscow');
  await vi.advanceTimersByTimeAsync(3_000);
  expect(await read).toEqual([{ id: 'a', title: 'Аналитик' }]);
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(fetchMock.mock.calls[0]?.[0]).toBe(
    '/api/v1/candidate/role-hypotheses?building=1&tz=Europe%2FMoscow',
  );
});
