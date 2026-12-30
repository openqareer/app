import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import { detailTextSourceFor } from './detailTextSources';
import { fetchGenericCorporateVacancies } from './genericCorporateSiteAdapter';
import { isPartialReading } from './partialReading';
import { needsFullText } from './textNeedQueue';

vi.mock('../connectors/publicHost', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../connectors/publicHost')>()),
  resolvesPublic: async () => true,
}));

const SOURCE = {
  id: 'src-skelar-consumer',
  name: 'SKELAR',
  type: 'career_site',
  targetUrl: 'https://jobs.ashbyhq.com/skelar',
} as VacancySourceConfig;
const API = 'https://api.ashbyhq.com/posting-api/job-board/skelar';

const posting = (id: string, title: string) => ({ id, title, locationName: 'Remote' });

function serve(apiStatus: number, postings: readonly object[]): void {
  const data = JSON.stringify({ jobBoard: { jobPostings: postings } });
  vi.stubGlobal('fetch', async (url: string | URL) => {
    if (String(url) === SOURCE.targetUrl)
      return new Response(`<script>window.__appData = ${data};\n</script>`);
    return new Response('', { status: String(url) === API ? apiStatus : 404 });
  });
}

const known = (id: string): UnifiedVacancy =>
  ({
    id: `${SOURCE.id}:${id}`,
    title: 'UA Manager',
    description: 'Run user acquisition.',
    fullDescription: 'Run user acquisition. Own the budget.',
    requiredSkills: ['User Acquisition'],
    publishedAt: '2026-12-01T10:00:00.000Z',
  }) as UnifiedVacancy;

afterEach(() => vi.unstubAllGlobals());

describe('B886: список Ashby со страницы доски, когда API отвечает 404', () => {
  const read = () =>
    fetchGenericCorporateVacancies(SOURCE, undefined, (id) =>
      id === `${SOURCE.id}:old` ? known('old') : undefined,
    );

  it('у известной вакансии текст и дата остаются прежними', async () => {
    serve(404, [posting('old', 'UA Manager')]);
    const [vacancy] = await read();
    expect(vacancy).toMatchObject({
      id: `${SOURCE.id}:old`,
      url: 'https://jobs.ashbyhq.com/skelar/old',
      description: 'Run user acquisition.',
      fullDescription: 'Run user acquisition. Own the budget.',
      publishedAt: '2026-12-01T10:00:00.000Z',
      requiredSkills: ['User Acquisition'],
    });
  });

  it('новая идёт без текста, и её текст дочитывает очередь', async () => {
    serve(404, [posting('new', 'Designer')]);
    const [vacancy] = await read();
    expect(vacancy?.fullDescription).toBeUndefined();
    expect(vacancy?.description).toBe('Designer');
    const queue = detailTextSourceFor(SOURCE.id);
    expect(queue?.detailUrl(SOURCE.id, vacancy!)).toBe('https://jobs.ashbyhq.com/skelar/new');
  });

  it('вакансия, чей текст пришёл из API доски, в очередь текста не встаёт', () => {
    const listed = { description: 'Run user acquisition. '.repeat(30) };
    expect(needsFullText(listed, SOURCE.id)).toBe(false);
    expect(needsFullText({ description: 'Designer' }, SOURCE.id)).toBe(true);
  });

  it('чтение неполное: по нему никого не снимают', async () => {
    serve(404, [posting('old', 'UA Manager'), posting('new', 'Designer')]);
    const vacancies = await read();
    expect(vacancies).toHaveLength(2);
    expect(isPartialReading(vacancies)).toBe(true);
  });

  it.each([403, 503])('другой отказ API (%i) остаётся ошибкой', async (status) => {
    serve(status, [posting('new', 'Designer')]);
    await expect(read()).rejects.toThrow(String(status));
  });

  it('404 и пустая страница — ошибка, а не пустая доска', async () => {
    serve(404, []);
    await expect(read()).rejects.toThrow(/404/);
  });
});
