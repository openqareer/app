import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';

vi.mock('../connectors/publicHost', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../connectors/publicHost')>()),
  resolvesPublic: async () => true,
}));

const detailIds: string[] = [];
const POSTINGS = Array.from({ length: 40 }, (_, index) => ({
  uuid: `job-${String(index).padStart(2, '0')}`,
  name: `Engineer ${index}`,
  url: `https://ats.rippling.com/acme/jobs/job-${index}`,
}));

function gemAnswer(body: string): Response {
  const { variables } = JSON.parse(body) as { variables: { extId?: string } };
  if (!variables.extId)
    return Response.json({
      data: {
        oatsExternalJobPostings: {
          jobPostings: POSTINGS.map(({ uuid, name }) => ({ id: uuid, extId: uuid, title: name })),
        },
      },
    });
  detailIds.push(variables.extId);
  return Response.json({
    data: {
      oatsExternalJobPosting: {
        id: variables.extId,
        extId: variables.extId,
        title: 'Engineer',
        descriptionHtml: `<p>Fresh text of ${variables.extId}</p>`,
      },
    },
  });
}

vi.mock('../connectors/publicFetch', () => ({
  publicFetch: async (input: string | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.includes('gem.com') && init?.method === 'POST') return gemAnswer(String(init.body));
    if (url.endsWith('/robots.txt')) return new Response('', { status: 404 });
    const id = /\/jobs\/([^/]+)$/.exec(url)?.[1];
    if (!id) return Response.json(POSTINGS);
    detailIds.push(id);
    const posting = POSTINGS.find((item) => item.uuid === id);
    return Response.json({ ...posting, description: { role: `<p>Fresh text of ${id}</p>` } });
  },
}));

vi.mock('./atsRequestPacing', () => ({
  withAtsRequest: (_provider: string, request: (startedAt: () => void) => Promise<unknown>) =>
    request(() => undefined),
}));

import { fetchGemBoard, fetchRipplingBoard } from './atsBoardSourceFetchers';

const SOURCE = {
  id: 'ats-rippling-acme',
  name: 'Acme',
  type: 'json_api' as const,
  enabled: true,
  targetUrl: 'https://api.rippling.com/platform/api/ats/v1/board/acme/jobs',
  refreshIntervalMinutes: 60,
  itemsFoundTotal: 0,
  itemsActiveTotal: 0,
};

const stored = (id: string, description: string): UnifiedVacancy =>
  ({ id, title: 'Engineer', description }) as UnifiedVacancy;

describe('B886: опрос доски не стирает прочитанный текст', () => {
  beforeEach(() => {
    detailIds.length = 0;
  });

  it('Rippling: карточка вне предела опроса сохраняет прежний текст, без текста идут первыми', async () => {
    // Текст уже есть у первых 30 вакансий, у последних десяти — только название.
    const known = (id: string) => {
      const index = Number(id.slice(-2));
      return stored(id, index < 30 ? `Stored text ${index}` : 'Engineer');
    };
    const vacancies = await fetchRipplingBoard(SOURCE, 'acme', known);
    const textOf = (index: number) =>
      vacancies.find(
        (item) => item.id === `ats-rippling-acme:job-${String(index).padStart(2, '0')}`,
      )?.fullDescription;

    expect(detailIds).toHaveLength(25);
    expect(detailIds.slice(0, 10)).toEqual(POSTINGS.slice(30).map((item) => item.uuid));
    expect(textOf(35)).toBe('Fresh text of job-35');
    expect(textOf(29)).toBe('Stored text 29');
    expect(vacancies.every((item) => item.fullDescription)).toBe(true);
  });

  it('Rippling: название не выдаётся за полный текст', async () => {
    const vacancies = await fetchRipplingBoard(SOURCE, 'acme', undefined);
    expect(vacancies.filter((item) => item.fullDescription)).toHaveLength(25);
  });

  it('Gem: прочитанный раньше текст остаётся у карточек вне предела опроса', async () => {
    const source = { ...SOURCE, id: 'ats-gem-acme', targetUrl: 'https://jobs.gem.com/acme' };
    const known = (id: string) =>
      stored(id, Number(id.slice(-2)) < 30 ? 'Stored text' : 'Engineer');
    const vacancies = await fetchGemBoard(source, 'acme', known);

    expect(vacancies).toHaveLength(40);
    expect(detailIds.slice(0, 10)).toEqual(POSTINGS.slice(30).map((item) => item.uuid));
    expect(vacancies.every((item) => item.fullDescription)).toBe(true);
    expect(vacancies.some((item) => item.fullDescription === 'Stored text')).toBe(true);
  });
});
