import { describe, expect, it, vi } from 'vitest';

/** B805 — robots.txt не останавливает чтение досок работодателей и лент. */
const requested: string[] = [];

vi.mock('../connectors/publicHost', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../connectors/publicHost')>()),
  resolvesPublic: async () => true,
}));

vi.mock('../connectors/publicFetch', () => ({
  publicFetch: async (input: string | URL) => {
    const url = String(input);
    requested.push(url);
    if (url.endsWith('/robots.txt')) return new Response('User-agent: *\nDisallow: /\n');
    return Response.json([]);
  },
}));

import { fetchRipplingBoard } from './atsBoardSourceFetchers';
import { createFeedClient } from './freehire/feedClient';
import { RobotsPolicyLoader } from './robotsPolicyLoader';

describe('robots.txt Disallow не блокирует сбор', () => {
  it('доска ATS читается', async () => {
    const vacancies = await fetchRipplingBoard(
      {
        id: 'ats-rippling-acme',
        name: 'Acme',
        type: 'json_api',
        enabled: true,
        targetUrl: 'https://api.rippling.com/platform/api/ats/v1/board/acme/jobs',
        refreshIntervalMinutes: 60,
        itemsFoundTotal: 0,
        itemsActiveTotal: 0,
      },
      'acme',
    );

    expect(vacancies).toEqual([]);
    expect(requested.filter((url) => !url.endsWith('/robots.txt'))).toHaveLength(1);
  });

  it('лента читается', async () => {
    const client = createFeedClient({
      fetchImpl: (async () => new Response('feed')) as typeof fetch,
      robots: new RobotsPolicyLoader({
        fetchRobots: async () => ({ status: 200, body: 'User-agent: *\nDisallow: /\n' }),
      }),
      sleep: async () => {},
    });

    await expect(client.getText('https://example.com/feed.xml')).resolves.toBe('feed');
  });
});
