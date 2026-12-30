import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SOURCE_QUERY, getAdminVacancySources } from './adminApi';
import { loadSourcesPage } from './vacancySourcesPage';

const PAGE = { items: [], total: 280_000, nextOffset: 7, registryTotal: 280_000, hasHh: false };

function stubFetch() {
  const fetchMock = vi.fn(
    async (_input: RequestInfo | URL) =>
      new Response(JSON.stringify({ data: PAGE }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function fakeDocument(initial: DocumentVisibilityState) {
  const target = new EventTarget();
  return Object.assign(target, { visibilityState: initial });
}

describe('источники вакансий в админке (B970)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('делает один запрос и сам по nextOffset не идёт', async () => {
    const fetchMock = stubFetch();
    await expect(getAdminVacancySources()).resolves.toEqual(PAGE);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('отдаёт поиск, фильтр и порядок серверу', async () => {
    const fetchMock = stubFetch();
    await getAdminVacancySources({ ...DEFAULT_SOURCE_QUERY, q: ' acme ', status: 'attention' }, 7);
    expect(String(fetchMock.mock.calls[0]![0])).toContain(
      'vacancy-sources?offset=7&q=acme&status=attention',
    );
  });

  it('скрытая вкладка не спрашивает, пока её не откроют', async () => {
    const fetchMock = stubFetch();
    const doc = fakeDocument('hidden');
    const loading = loadSourcesPage(DEFAULT_SOURCE_QUERY, 0, new AbortController().signal, doc);
    doc.dispatchEvent(new Event('visibilitychange'));
    await new Promise((resolve) => setImmediate(resolve));
    expect(fetchMock).not.toHaveBeenCalled();

    doc.visibilityState = 'visible';
    doc.dispatchEvent(new Event('visibilitychange'));
    await loading;
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
