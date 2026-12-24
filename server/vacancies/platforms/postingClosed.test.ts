import { describe, expect, it, vi } from 'vitest';
import { holdPlatformCaps } from '../composeVacancyEngine';
import { createHttpLinkProbe, judgeLinkOutcome } from '../linkLivenessProbe';
import type { VacancyPoolStore } from '../vacancyPoolStore';
import { useHeldCount } from './platformSources';
import { validThroughExpired } from './postingPage';

vi.mock('./platformSources', async (original) => ({
  ...(await original<typeof import('./platformSources')>()),
  useHeldCount: vi.fn(),
}));

const PAGES = [
  'https://www.shine.com/jobs/engineer/acme/123',
  'https://www.xing.com/jobs/berlin-engineer-123',
  'https://www.jobs.ch/en/vacancies/detail/00000000-0000-0000-0000-000000000000/',
];

const page = (validThrough: string) =>
  `<html><title>Engineer</title>${' '.repeat(200_000)}<script type="application/ld+json">${JSON.stringify(
    { '@type': 'JobPosting', validThrough },
  )}</script></html>`;

async function verdict(url: string, status: number, body = ''): Promise<string> {
  const probe = createHttpLinkProbe({
    fetchImpl: (async () =>
      new Response(body, { status, headers: { 'content-type': 'text/html' } })) as typeof fetch,
  });
  return judgeLinkOutcome(await probe(url), url).verdict;
}

describe.each(PAGES)('закрытие по странице вакансии: %s', (url) => {
  it('404 и 410 — снята; 403, 429, 500 — неизвестно', async () => {
    for (const status of [404, 410]) expect(await verdict(url, status)).toBe('gone');
    for (const status of [403, 429, 500]) expect(await verdict(url, status)).toBe('unknown');
  });

  it('прошедший validThrough в конце длинной страницы — снята, будущий — открыта', async () => {
    expect(await verdict(url, 200, page('2020-01-01'))).toBe('gone');
    expect(await verdict(url, 200, page('2099-01-01'))).toBe('open');
  });
});

describe('потолок площадки считается по карточкам пула', () => {
  it('держит счётчик источника', async () => {
    holdPlatformCaps({
      countSourceSlice: (id: string) => ({ total: id === 'src-fh-xing' ? 7 : 0, active: 0 }),
    } as unknown as VacancyPoolStore);
    const count = vi.mocked(useHeldCount).mock.calls.at(-1)![0];
    expect(await count('src-fh-xing')).toBe(7);
  });
});

describe('срок вакансии', () => {
  const at = (iso: string) => Date.parse(iso);

  it('дата без времени действует весь день и ещё сутки по UTC', () => {
    expect(validThroughExpired('2026-12-24', at('2026-12-24T09:00:00Z'))).toBe(false);
    expect(validThroughExpired('2026-12-24', at('2026-12-25T23:59:00Z'))).toBe(false);
    expect(validThroughExpired('2026-12-24', at('2026-12-26T00:01:00Z'))).toBe(true);
  });

  it('дата со временем истекает в названный миг; пустая и мусор не истекают', () => {
    expect(validThroughExpired('2026-12-24T10:00:00+02:00', at('2026-12-24T07:59:00Z'))).toBe(
      false,
    );
    expect(validThroughExpired('2026-12-24T10:00:00+02:00', at('2026-12-24T08:01:00Z'))).toBe(true);
    expect(validThroughExpired(undefined, at('2030-01-01T00:00:00Z'))).toBe(false);
    expect(validThroughExpired('скоро', at('2030-01-01T00:00:00Z'))).toBe(false);
  });
});
