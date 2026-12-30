import { beforeEach, describe, expect, it, vi } from 'vitest';
import { API_READ_TIMEOUT_MS, apiFetch } from '../../coach/apiClient';
import { getFirstListPage, getSortedMatchedPage } from './b640Api';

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
const building = () =>
  json({ data: [], meta: { building: true, retryAfterMs: 5, total: 0, nextOffset: null } });
const ready = () =>
  json({ data: [{ cluster: { id: 'a' }, explanation: {} }], meta: { total: 1, nextOffset: null } });

beforeEach(() => fetchMock.mockReset());

// B702 (prod 30.11): a list still being built answers «building»; the screen keeps its loading line.
describe('B702: подборка собирается — экран ждёт и спрашивает снова', () => {
  it('порция по столбцу приходит, когда список собран', async () => {
    fetchMock
      .mockResolvedValueOnce(building())
      .mockResolvedValueOnce(building())
      .mockResolvedValueOnce(ready());
    const page = await getSortedMatchedPage({ key: 'fit', dir: 'desc' }, [], 0);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(page.rows).toHaveLength(1);
  });

  it('первое чтение списка тоже', async () => {
    fetchMock.mockResolvedValueOnce(building()).mockResolvedValueOnce(ready());
    const page = await getFirstListPage(new AbortController().signal);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(page.total).toBe(1);
  });

  it('ушёл с экрана — повторов нет', async () => {
    const controller = new AbortController();
    fetchMock.mockImplementation(async () => {
      controller.abort();
      return building();
    });
    await expect(
      getSortedMatchedPage({ key: 'fit', dir: 'desc' }, [], 0, controller.signal),
    ).rejects.toThrow();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  // B940 (прод 30.12): сборка идёт 63–76 с, а один срок в 20 с на всё ожидание её обрывал.
  it('у каждого запроса первого чтения свой срок, уход с экрана обрывает текущий', async () => {
    const controller = new AbortController();
    const deadline = vi.spyOn(AbortSignal, 'timeout');
    fetchMock.mockResolvedValueOnce(building()).mockResolvedValueOnce(ready());
    await getFirstListPage(controller.signal);
    expect(deadline.mock.calls).toEqual([[API_READ_TIMEOUT_MS], [API_READ_TIMEOUT_MS]]);
    const last = fetchMock.mock.lastCall?.[1]?.signal;
    expect(last?.aborted).toBe(false);
    controller.abort();
    expect(last?.aborted).toBe(true);
    deadline.mockRestore();
  });
});
