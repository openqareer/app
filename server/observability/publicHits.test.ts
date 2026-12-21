import Fastify from 'fastify';
import rateLimit from '@fastify/rate-limit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { installIpCountryResolver } from '../auth/userRegion/ipCountrySchedule';
import { classifyReferrerHost, deviceOf, registrableDomain } from './publicHitClassify';
import { registerPublicHitCounter } from './publicHits';

afterEach(() => { vi.useRealTimers(); installIpCountryResolver(null); });
const PHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1';
const DESKTOP = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/130.0 Safari/537.36';

async function fixture() {
  const app = Fastify();
  const log = vi.spyOn(app.log, 'info');
  await app.register(rateLimit, { global: false, keyGenerator: (request) => request.ip });
  registerPublicHitCounter(app);
  await app.ready();
  return { app, log };
}
const summaries = (log: { mock: { calls: unknown[][] } }) =>
  log.mock.calls.map(([v]) => v as Record<string, Record<string, number>>).filter((v) => (v as unknown as { event?: string })?.event === 'site_hits_summary');
const hit = (app: Awaited<ReturnType<typeof fixture>>['app'], payload: unknown, headers: Record<string, string> = {}, remoteAddress = '203.0.113.7') =>
  app.inject({ method: 'POST', url: '/api/v1/public/hit', payload: payload as object, headers: { 'user-agent': DESKTOP, host: 'openqareer.com', ...headers }, remoteAddress });

describe('referrer classification', () => {
  it('groups search, AI, social, other sites; keeps only the bare domain for other sites', () => {
    expect(classifyReferrerHost(undefined)).toEqual({ group: 'direct' });
    expect(classifyReferrerHost('www.google.de')?.group).toBe('google');
    expect(classifyReferrerHost('gemini.google.com')?.group).toBe('ai_other');
    expect(classifyReferrerHost('yandex.ru')?.group).toBe('yandex');
    expect(classifyReferrerHost('duckduckgo.com')?.group).toBe('search_other');
    expect(classifyReferrerHost('chatgpt.com')?.group).toBe('ai_chatgpt');
    expect(classifyReferrerHost('claude.ai')?.group).toBe('ai_claude');
    expect(classifyReferrerHost('www.perplexity.ai')?.group).toBe('ai_perplexity');
    expect(classifyReferrerHost('t.me')?.group).toBe('social');
    expect(classifyReferrerHost('blog.example.co.uk')).toEqual({ group: 'site_other', domain: 'example.co.uk' });
    expect(registrableDomain('a.b.example.com')).toBe('example.com');
  });
  it('rejects the own site and unreadable names', () => {
    for (const bad of ['openqareer.com', 'www.openqareer.com', 'localhost', 'a b.com', 'x'.repeat(200) + '.com', 'http://evil.com/path', '<script>.com']) {
      expect(classifyReferrerHost(bad)).toBeNull();
    }
  });
  it('tells phones, tablets and desktops apart', () => {
    expect([deviceOf(PHONE), deviceOf(DESKTOP), deviceOf('Mozilla/5.0 (iPad; CPU OS 17_0)')]).toEqual(['phone', 'desktop', 'tablet']);
  });
});

describe('page opening signal', () => {
  it('adds only list values to the sums and writes no address, path or cookie', async () => {
    installIpCountryResolver(() => 'DE');
    const { app, log } = await fixture();
    const first = await hit(app, { s: 'blog', e: true, r: 'www.google.com', u: 'telegram' }, { 'user-agent': PHONE });
    expect(first.statusCode).toBe(204);
    expect(first.headers['set-cookie']).toBeUndefined();
    await hit(app, { s: 'home', e: true });
    await hit(app, { s: 'guides', e: false });
    await hit(app, { s: 'blog', e: true, r: 'news.example.com' });
    await app.close();
    const [summary] = summaries(log);
    expect(summary.views).toEqual({ blog: 2, home: 1, guides: 1 });
    expect(summary.sources).toEqual({ google: 1, direct: 1, site_other: 1 });
    expect(summary.domains).toEqual({ 'example.com': 1 });
    expect(summary.utm).toEqual({ telegram: 1 });
    expect(summary.countries).toEqual({ DE: 4 });
    expect(summary.devices).toEqual({ phone: 1, desktop: 3 });
    const json = JSON.stringify(summaries(log));
    for (const secret of ['203.0.113', 'www.google.com', 'news.example']) expect(json).not.toContain(secret);
  });
  it('ignores arbitrary text, extra fields, wrong types and foreign values', async () => {
    const { app, log } = await fixture();
    for (const payload of [
      { s: 'https://evil.example/x', e: true }, { s: 'blog', e: true, extra: 'x' }, { s: 'blog', e: 'yes' },
      ['blog'], 'blog', { s: 'blog', e: true, r: 'http://evil.com/a?b=c' }, { e: true },
    ]) expect([204, 415]).toContain((await hit(app, payload)).statusCode);
    await hit(app, { s: 'blog', e: true, u: 'free-text-campaign' });
    await app.close();
    const [summary] = summaries(log);
    expect(summary.views).toEqual({ blog: 1 });
    expect(summary.utm).toEqual({});
  });
  it('does not count robots, Global Privacy Control, Do Not Track or cross-site requests', async () => {
    const { app, log } = await fixture();
    await hit(app, { s: 'home', e: true }, { 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1)' });
    await hit(app, { s: 'home', e: true }, { 'user-agent': 'SomeCrawler/1.0 bot' });
    await hit(app, { s: 'home', e: true }, { 'sec-gpc': '1' });
    await hit(app, { s: 'home', e: true }, { dnt: '1' });
    await hit(app, { s: 'home', e: true }, { 'sec-fetch-site': 'cross-site' });
    await hit(app, { s: 'home', e: true }, { origin: 'https://evil.example' });
    await app.close();
    expect(summaries(log)).toHaveLength(0);
  });
  it('limits the rate per address and bounds the body', async () => {
    const { app, log } = await fixture();
    const codes = [];
    for (let i = 0; i < 35; i += 1) codes.push((await hit(app, { s: 'home', e: true })).statusCode);
    expect(codes.filter((c) => c === 429).length).toBeGreaterThan(0);
    expect((await hit(app, { s: 'home', e: true, r: 'a'.repeat(600) }, {}, '203.0.113.99')).statusCode).toBe(413);
    await app.close();
    expect(summaries(log)[0].views).toEqual({ home: 30 });
  });
  it('keeps at most 100 other-site domains in a window', async () => {
    const { app, log } = await fixture();
    for (let i = 0; i < 105; i += 1) await hit(app, { s: 'home', e: true, r: `site${i}.org` }, {}, `198.51.100.${(i % 250) + 1}`);
    await app.close();
    const domains = summaries(log)[0].domains;
    expect(Object.keys(domains).length).toBeLessThanOrEqual(101);
    expect(domains.other).toBeGreaterThan(0);
  });
});
