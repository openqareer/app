import { beforeEach, expect, it, vi } from 'vitest';
import { apiFetch } from '../../coach/apiClient';
import { getB640Company, getB640CompanyPage } from './companiesApi';

vi.mock('../../coach/apiClient', async (original) => ({
  ...(await original<typeof import('../../coach/apiClient')>()),
  apiFetch: vi.fn(),
}));

const fetchMock = vi.mocked(apiFetch);
const json = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
const building = () => json({ data: null, meta: { building: true, retryAfterMs: 5 } });

beforeEach(() => fetchMock.mockReset());

// B939 (прод 23.12): на месте загрузки была ошибка, хотя подборка просто считалась.
it('B939: список и карточка компаний ждут подборку и спрашивают снова', async () => {
  fetchMock.mockResolvedValueOnce(building()).mockResolvedValueOnce(json({ data: { total: 7 } }));
  expect((await getB640CompanyPage()).total).toBe(7);
  fetchMock.mockResolvedValueOnce(building()).mockResolvedValueOnce(json({ data: { roleTotal: 2 } }));
  expect((await getB640Company('a')).roleTotal).toBe(2);
  expect(fetchMock).toHaveBeenCalledTimes(4);
});
