import Fastify from 'fastify';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { registerReportedSeoBotObservability } from './reportedSeoBots';
import { createCrawlCoverage } from './seoCrawlCoverage';
import { createReverseDnsVerifier, type DnsClient } from './seoReverseDns';

afterEach(() => vi.useRealTimers());
const MAIN = ['/', '/faq', '/blog/post-one', '/interview-questions'];

const dns = (map: Record<string, { host: string; forward: string[] }>, fail = new Set<string>()): DnsClient => ({
  reverse: async (address) => {
    if (fail.has(address)) throw Object.assign(new Error('timeout'), { code: 'ETIMEOUT' });
    const entry = map[address];
    if (!entry) throw Object.assign(new Error('nx'), { code: 'ENOTFOUND' });
    return [entry.host];
  },
  lookup: async (host) => {
    const entry = Object.values(map).find((value) => value.host === host);
    if (!entry) throw Object.assign(new Error('nx'), { code: 'ENOTFOUND' });
    return entry.forward.map((address) => ({ address }));
  },
});
const flush = () => new Promise((resolve) => setImmediate(resolve));

describe('reverse DNS verifier', () => {
  const real = { '5.255.253.1': { host: 'spider.yandex.com', forward: ['5.255.253.1'] } };
  it('confirms a name that resolves back and ends in a vendor suffix, and caches it', async () => {
    const client = dns(real);
    const reverse = vi.spyOn(client, 'reverse');
    const verifier = createReverseDnsVerifier({ dns: client });
    expect(await verifier.verify('5.255.253.1', ['.yandex.com'])).toBe('yes');
    expect(await verifier.verify('5.255.253.1', ['.yandex.com'])).toBe('yes');
    expect(reverse).toHaveBeenCalledTimes(1);
  });
  it('rejects a forged name: wrong suffix, or a name that does not resolve back', async () => {
    const verifier = createReverseDnsVerifier({ dns: dns({
      '203.0.113.5': { host: 'evil.example.com', forward: ['203.0.113.5'] },
      '203.0.113.6': { host: 'fake.yandex.ru', forward: ['198.51.100.1'] },
    }) });
    expect(await verifier.verify('203.0.113.5', ['.yandex.ru'])).toBe('no');
    expect(await verifier.verify('203.0.113.6', ['.yandex.ru'])).toBe('no');
    expect(await verifier.verify('203.0.113.7', ['.yandex.ru'])).toBe('no');
  });
  it('a failure is «unknown», not a forgery; it is remembered for a minute only, so a dead resolver is not hammered', async () => {
    const failing = new Set(['5.255.253.1']);
    let clock = 0;
    const client = dns(real, failing);
    const reverse = vi.spyOn(client, 'reverse');
    const verifier = createReverseDnsVerifier({ dns: client, now: () => clock });
    expect(await verifier.verify('5.255.253.1', ['.yandex.com'])).toBe('unknown');
    expect(await verifier.verify('5.255.253.1', ['.yandex.com'])).toBe('unknown');
    expect(reverse).toHaveBeenCalledTimes(1);
    failing.clear();
    clock += 61_000;
    expect(await verifier.verify('5.255.253.1', ['.yandex.com'])).toBe('yes');
  });
  it('gives up after the time limit', async () => {
    const slow: DnsClient = { reverse: () => new Promise(() => undefined), lookup: async () => [] };
    const verifier = createReverseDnsVerifier({ dns: slow, timeoutMs: 20 });
    expect(await verifier.verify('1.2.3.4', ['.yandex.com'])).toBe('unknown');
  });
  it('limits concurrent lookups', async () => {
    let active = 0; let peak = 0;
    const client: DnsClient = {
      reverse: async () => { active += 1; peak = Math.max(peak, active); await new Promise((r) => setTimeout(r, 10)); active -= 1; return []; },
      lookup: async () => [],
    };
    const verifier = createReverseDnsVerifier({ dns: client, concurrency: 2 });
    await Promise.all(['1.1.1.1', '1.1.1.2', '1.1.1.3', '1.1.1.4', '1.1.1.5'].map((ip) => verifier.verify(ip, ['.x'])));
    expect(peak).toBeLessThanOrEqual(2);
  });
});

describe('crawl coverage', () => {
  const verifier = createReverseDnsVerifier({ dns: dns({ '5.255.253.1': { host: 'spider.yandex.com', forward: ['5.255.253.1'] } }) });
  const make = () => createCrawlCoverage({ mainPages: MAIN, reverseDns: verifier });
  it('counts only a 200 answer for a main page', () => {
    const c = make();
    for (const status of [304, 301, 404, 410, 500]) c.observe({ bot: 'Googlebot', path: '/', status, verdict: 'yes', address: '66.249.66.1' });
    c.observe({ bot: 'Googlebot', path: '/vacancies/job/x', status: 200, verdict: 'yes', address: '66.249.66.1' });
    expect(c.all()).toEqual([]);
    c.observe({ bot: 'Googlebot', path: '/', status: 200, verdict: 'yes', address: '66.249.66.1' });
    expect(c.all()).toEqual([{ bot: 'Googlebot', path: '/', kind: 'verified' }]);
  });
  it('does not count a forged range-checked robot and leaves unnamed robots out', () => {
    const c = make();
    c.observe({ bot: 'other', path: '/', status: 200, verdict: 'na', address: '1.1.1.1' });
    c.observe({ bot: 'ambiguous', path: '/', status: 200, verdict: 'na', address: '1.1.1.1' });
    expect(c.all()).toEqual([]);
  });
  it('robots with no address check at all go in as «header»', () => {
    const c = make();
    c.observe({ bot: 'ClaudeBot', path: '/faq', status: 200, verdict: 'na', address: '203.0.113.1' });
    expect(c.all()).toEqual([{ bot: 'ClaudeBot', path: '/faq', kind: 'header' }]);
  });
  it('Yandex is verified through reverse DNS outside the response; a forgery is not counted', async () => {
    const c = make();
    c.observe({ bot: 'YandexBot', path: '/', status: 200, verdict: 'na', address: '5.255.253.1' });
    c.observe({ bot: 'YandexBot', path: '/faq', status: 200, verdict: 'na', address: '203.0.113.9' });
    expect(c.all()).toEqual([]); // ответ не ждёт проверки
    await flush(); await flush();
    expect(c.all()).toEqual([{ bot: 'YandexBot', path: '/', kind: 'verified' }]);
  });
  it('a failed check is retried later instead of being counted as a forgery', async () => {
    const failing = new Set(['5.255.253.1']);
    let clock = 0;
    const flaky = createReverseDnsVerifier({ dns: dns({ '5.255.253.1': { host: 'spider.yandex.com', forward: ['5.255.253.1'] } }, failing), now: () => clock });
    const c = createCrawlCoverage({ mainPages: MAIN, reverseDns: flaky });
    c.observe({ bot: 'YandexBot', path: '/', status: 200, verdict: 'na', address: '5.255.253.1' });
    await flush(); await flush();
    expect(c.all()).toEqual([]);
    expect(c.pendingCount()).toBe(1);
    failing.clear();
    clock += 61_000;
    await c.retryPending();
    expect(c.all()).toHaveLength(1);
  });
  it('reports a pair as new once, and header never downgrades verified', () => {
    const c = make();
    c.observe({ bot: 'Googlebot', path: '/', status: 200, verdict: 'yes', address: '66.249.66.1' });
    c.observe({ bot: 'Googlebot', path: '/', status: 200, verdict: 'yes', address: '66.249.66.1' });
    expect(c.takeNew()).toHaveLength(1);
    expect(c.takeNew()).toHaveLength(0);
    expect(c.all()).toHaveLength(1);
  });
});

describe('journal records', () => {
  async function fixture() {
    const app = Fastify();
    const log = vi.spyOn(app.log, 'info');
    registerReportedSeoBotObservability(app, { mainPages: MAIN });
    app.get('/*', async (request, reply) => reply.code(request.headers['x-test-status'] ? Number(request.headers['x-test-status']) : 200).send('ok'));
    await app.ready();
    return { app, log };
  }
  const events = (log: { mock: { calls: unknown[][] } }, name: string) =>
    log.mock.calls.map(([value]) => value as Record<string, unknown>).filter((value) => value?.event === name);

  it('writes the page list when the slot is ready, new pairs with the five-minute summary, the full list on stop', async () => {
    vi.useFakeTimers();
    const { app, log } = await fixture();
    expect(events(log, 'seo_crawl_coverage_full')[0]).toMatchObject({ mainPages: MAIN, pairs: [] });
    await app.inject({ url: '/blog/post-one?utm=1', headers: { 'user-agent': 'ClaudeBot' } });
    await app.inject({ url: '/blog/post-one', headers: { 'user-agent': 'ClaudeBot', 'x-test-status': '404' } });
    await app.inject({ url: '/vacancies/job/x', headers: { 'user-agent': 'ClaudeBot' } });
    vi.advanceTimersByTime(300_000);
    const [report] = events(log, 'seo_reported_bot_responses');
    expect(report.crawled).toEqual([{ bot: 'ClaudeBot', path: '/blog/post-one', kind: 'header' }]);
    await app.inject({ url: '/faq', headers: { 'user-agent': 'ClaudeBot' } });
    await app.close();
    const full = events(log, 'seo_crawl_coverage_full').at(-1) as { pairs: unknown[] };
    expect(full.pairs).toHaveLength(2);
    expect(JSON.stringify(events(log, 'seo_crawl_coverage_full'))).not.toContain('utm');
  });
  it('a HEAD request is not a crawl', async () => {
    const { app, log } = await fixture();
    await app.inject({ method: 'HEAD', url: '/faq', headers: { 'user-agent': 'ClaudeBot' } });
    await app.close();
    expect((events(log, 'seo_crawl_coverage_full').at(-1) as { pairs: unknown[] }).pairs).toEqual([]);
  });
});
