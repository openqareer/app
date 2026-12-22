import Fastify from 'fastify';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { registerReportedSeoBotObservability, reportedBot, seoSurface } from './reportedSeoBots';
import { timeBudget } from '../../shared/testing/timeBudget';

const names = ['YandexBot', 'YandexAdditional', 'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'Google-Extended', 'Googlebot', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Bingbot', 'Applebot'];
afterEach(() => vi.useRealTimers());

async function fixture(options?: { maxBuckets?: number }) {
  const app = Fastify();
  const log = vi.spyOn(app.log, 'info');
  registerReportedSeoBotObservability(app, options);
  app.get('/*', async (request, reply) => reply.code(request.headers['x-test-status'] ? Number(request.headers['x-test-status']) : 200).send('ok'));
  await app.ready();
  return { app, log };
}
function reports(log: { mock: { calls: unknown[][] } }) {
  return log.mock.calls.map(([value]) => value as { event?: string; buckets: { bot: string; count: number; status: string; verified?: string }[]; overflowResponses: number; complete: boolean; partial: boolean }).filter((value) => value?.event === 'seo_reported_bot_responses');
}

describe('reported crawler classification', () => {
  it('matches only bounded allowlisted tokens, with ambiguous identities separate', () => {
    for (const name of names) expect(reportedBot(`Mozilla/5.0 (compatible; ${name}/1.0)`)).toBe(name);
    expect(reportedBot('GPTBot Googlebot')).toBe('ambiguous');
    for (const ua of [undefined, '', 'Mozilla/5.0', 'Mozilla/5.0 (Macintosh) Safari/605', `GPTBot ${'a'.repeat(2048)}`]) expect(reportedBot(ua)).toBeNull();
  });
  it('puts unnamed self-declared crawlers into «other»', () => {
    for (const ua of ['FakeGPTBot', 'Googlebot-News', 'Mozilla/5.0 (compatible; AhrefsBot/7.0)', 'Amazonbot/0.1']) expect(reportedBot(ua)).toBe('other');
  });
  it('maps new public sections', () => {
    expect(seoSurface('/blog')).toBe('blog_index');
    expect(seoSurface('/blog/some-post?x=1')).toBe('blog_post');
    expect(seoSurface('/guides/cant-find-a-job')).toBe('guide');
    expect(seoSurface('/tools/other-tool')).toBe('tool');
  });
  it('accepts public surface shapes without retaining inputs', () => {
    expect(seoSurface('/vacancies/job/example?email=private')).toBe('vacancy_job');
    expect(seoSurface('/sitemaps/jobs-1.xml')).toBe('sitemap_shard');
    for (const path of ['/api/v1/admin/seo', '/app', '/admin', '/login', '/signup', '/unknown', '//host/faq', '/faq/extra', `/faq?${'x'.repeat(8192)}`]) expect(seoSurface(path)).toBeNull();
  });
});

describe('response aggregation lifecycle', () => {
  it('counts actual response statuses and excludes private, unknown and normal browser traffic', async () => {
    const { app, log } = await fixture();
    for (const status of [200, 200, 502, 503]) await app.inject({ url: '/faq?secret=hidden', headers: { 'user-agent': 'spoofed GPTBot/1.0', 'x-test-status': String(status), referer: 'private', 'x-forwarded-for': '127.1.2.3' } });
    for (const url of ['/api/private', '/app', '/admin', '/login', '/unknown']) await app.inject({ url, headers: { 'user-agent': 'GPTBot' } });
    await app.inject({ url: '/faq' });
    await app.inject({ url: '/faq', headers: { 'user-agent': 'GPTBot Googlebot' } });
    await app.close();
    const [report] = reports(log);
    expect(report).toMatchObject({ partial: true, complete: true, overflowResponses: 0 });
    expect(report.buckets).toEqual(expect.arrayContaining([
      { bot: 'GPTBot', surface: 'faq', status: '200', verified: 'na', count: 2 },
      { bot: 'GPTBot', surface: 'faq', status: '502', verified: 'na', count: 1 },
      { bot: 'GPTBot', surface: 'faq', status: '5xx', verified: 'na', count: 1 },
      { bot: 'ambiguous', surface: 'faq', status: '200', verified: 'na', count: 1 },
    ]));
    expect(report.buckets).toHaveLength(4);
    const json = JSON.stringify(report);
    for (const secret of ['hidden', 'spoofed', 'referer', '127.1.2.3', '/faq', 'secret']) expect(json).not.toContain(secret);
  });
  it('flushes at five minutes, resets counts and clears its timer on close', async () => {
    vi.useFakeTimers();
    const { app, log } = await fixture();
    const clear = vi.spyOn(globalThis, 'clearInterval');
    await app.inject({ url: '/faq', headers: { 'user-agent': 'GPTBot' } });
    vi.advanceTimersByTime(300_000);
    expect(reports(log)[0]).toMatchObject({ partial: false });
    await app.inject({ url: '/faq', headers: { 'user-agent': 'GPTBot' } });
    await app.close();
    expect(reports(log)).toHaveLength(2);
    expect(reports(log)[1].buckets[0].count).toBe(1);
    expect(clear).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(600_000);
    expect(reports(log)).toHaveLength(2);
  });
  it('bounds cardinality and reports dropped buckets as incomplete, then resets overflow', async () => {
    vi.useFakeTimers();
    const { app, log } = await fixture({ maxBuckets: 256 });
    const paths = ['/', '/faq', '/support', '/tools/country-fit', '/legal/terms', '/legal/privacy', '/robots.txt', '/llms.txt', '/sitemap.xml', '/vacancies', '/salaries', '/vacancies/moscow'];
    let requests = 0;
    for (const bot of names) for (const url of paths) for (const status of [200, 302, 404]) {
      await app.inject({ url, headers: { 'user-agent': bot, 'x-test-status': String(status) } });
      requests += 1;
    }
    vi.advanceTimersByTime(300_000);
    const [report] = reports(log);
    expect(report.buckets).toHaveLength(256);
    expect(report.complete).toBe(false);
    expect(report.overflowResponses).toBe(requests - 256);
    await app.inject({ url: '/faq', headers: { 'user-agent': 'GPTBot' } });
    await app.close();
    expect(reports(log)[1]).toMatchObject({ complete: true, overflowResponses: 0 });
  }, timeBudget(30_000));
});

describe('status groups, address verification and shutdown', () => {
  it('keeps 404 and 410 apart from other 4xx', async () => {
    const { app, log } = await fixture();
    for (const status of [404, 410, 429]) await app.inject({ url: '/vacancies/job/x', headers: { 'user-agent': 'ClaudeBot', 'x-test-status': String(status) } });
    await app.close();
    expect(reports(log)[0].buckets.map((b) => b.status).sort()).toEqual(['404', '410', '4xx']);
  });
  it('marks Googlebot by published address ranges and never stores the address', async () => {
    const { app, log } = await fixture();
    const ua = { 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1)' };
    await app.inject({ url: '/faq', headers: ua, remoteAddress: '66.249.66.1' });
    await app.inject({ url: '/faq', headers: ua, remoteAddress: '203.0.113.9' });
    await app.inject({ url: '/faq', headers: { 'user-agent': 'ClaudeBot' }, remoteAddress: '203.0.113.9' });
    await app.close();
    const { buckets } = reports(log)[0];
    expect(buckets).toEqual(expect.arrayContaining([
      expect.objectContaining({ bot: 'Googlebot', verified: 'yes', count: 1 }),
      expect.objectContaining({ bot: 'Googlebot', verified: 'no', count: 1 }),
      expect.objectContaining({ bot: 'ClaudeBot', verified: 'na', count: 1 }),
    ]));
    const json = JSON.stringify(reports(log));
    expect(json).not.toContain('66.249');
    expect(json).not.toContain('203.0.113');
  });
  it('writes the pending counts when a slot is stopped, before the five-minute tick', async () => {
    vi.useFakeTimers();
    const { app, log } = await fixture();
    await app.inject({ url: '/blog', headers: { 'user-agent': 'Bingbot/2.0' } });
    expect(reports(log)).toHaveLength(0);
    await app.close();
    expect(reports(log)).toHaveLength(1);
    expect(reports(log)[0]).toMatchObject({ partial: true });
  });
});
