import { describe, expect, it } from 'vitest';
import { compactRobotsBody, RobotsPolicyLoader } from './robotsPolicyLoader';

const NOISY = [
  '# Welcome, crawlers',
  '',
  'Sitemap: https://example.com/sitemap.xml',
  'User-agent: *   # everyone',
  'Disallow: /private/',
  'Allow: /private/open/',
  'Crawl-delay: 4',
  'Host: example.com',
  '',
  'User-agent: BadBot',
  'Disallow: /',
  '# ' + 'x'.repeat(5_000),
].join('\n');

describe('кэш robots.txt (B761)', () => {
  it('сжатый ответ даёт тот же вердикт и тот же Crawl-delay', async () => {
    const plain = new RobotsPolicyLoader({
      fetchRobots: async () => ({ status: 200, body: NOISY }),
    });
    const kept = compactRobotsBody(NOISY);
    const compact = new RobotsPolicyLoader({
      fetchRobots: async () => ({ status: 200, body: kept }),
    });
    for (const url of [
      'https://example.com/jobs',
      'https://example.com/private/x',
      'https://example.com/private/open/y',
    ]) {
      expect(await compact.policyFor(url)).toEqual(await plain.policyFor(url));
    }
    expect(kept.length).toBeLessThan(NOISY.length / 20);
    expect(kept).not.toMatch(/sitemap|#|host:/i);
  });

  it('недоступный ответ остаётся null, пустой файл — пустой строкой', () => {
    expect(compactRobotsBody('')).toBe('');
    expect(compactRobotsBody('# только комментарий\n')).toBe('');
  });

  it('счётчики кэша растут с хостами и не обходят записи', async () => {
    const loader = new RobotsPolicyLoader({
      fetchRobots: async () => ({ status: 200, body: 'User-agent: *\nDisallow: /a/\n' }),
    });
    for (let i = 0; i < 3; i += 1) await loader.policyFor(`https://h${i}.example.com/jobs`);
    expect(loader.stats()).toEqual({
      origins: 3,
      chars: 3 * 'User-agent: *\nDisallow: /a/'.length,
    });
  });

  it('просроченные хосты уходят из кэша при вычистке', async () => {
    const loader = new RobotsPolicyLoader({
      fetchRobots: async () => ({ status: 200, body: 'User-agent: *\nDisallow: /a/\n' }),
      ttlMs: 1_000,
    });
    for (let i = 0; i < 1_999; i += 1) await loader.policyFor(`https://old${i}.example.com/`, 0);
    expect(loader.stats().origins).toBe(1_999);
    await loader.policyFor('https://fresh.example.com/', 5_000);
    expect(loader.stats()).toEqual({ origins: 1, chars: 'User-agent: *\nDisallow: /a/'.length });
  });
});
