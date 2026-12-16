import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchGenericCorporateVacancies } from './genericCorporateSiteAdapter';
import { fetchWithStealthFallback } from './jobspyAdapters';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';

vi.mock('../connectors/publicHost', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../connectors/publicHost')>()),
  resolvesPublic: async () => true,
}));

/** Заголовки пришли, тело не кончается: оборвать может только сигнал запроса. */
function hangingResponse(signal: AbortSignal | null | undefined): Response {
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      signal?.addEventListener('abort', () => controller.error(signal.reason));
    },
  });
  return new Response(body, { status: 200 });
}

const source = (targetUrl: string): VacancySourceConfig => ({
  id: 'src-company-site-acme',
  name: 'Acme',
  type: 'career_site',
  enabled: true,
  targetUrl,
  refreshIntervalMinutes: 60,
  itemsFoundTotal: 0,
  itemsActiveTotal: 0,
});

async function settledWithin(work: Promise<unknown>, ms: number): Promise<boolean> {
  let settled = false;
  void work.then(
    () => (settled = true),
    () => (settled = true),
  );
  await vi.advanceTimersByTimeAsync(ms);
  return settled;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => hangingResponse(init?.signal));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('network reads have their own deadline (B761)', () => {
  it('ends a company page whose body never finishes', async () => {
    const work = fetchGenericCorporateVacancies(source('https://acme.example.com/careers'));

    await expect(settledWithin(work, 120_000)).resolves.toBe(true);
  });

  it.each([
    'https://boards.greenhouse.io/acme',
    'https://jobs.lever.co/acme',
    'https://jobs.ashbyhq.com/acme',
    'https://apply.workable.com/acme',
    'https://acme.recruitee.com',
    'https://jobs.smartrecruiters.com/acme',
    'https://acme.wd1.myworkdayjobs.com/careers',
  ])('ends an embedded board that never finishes: %s', async (targetUrl) => {
    const work = fetchGenericCorporateVacancies(source(targetUrl));

    await expect(settledWithin(work, 300_000)).resolves.toBe(true);
  });

  it('ends the direct request of the stealth fallback', async () => {
    const work = fetchWithStealthFallback('https://acme.example.com/feed');

    await expect(settledWithin(work, 120_000)).resolves.toBe(true);
  });
});
