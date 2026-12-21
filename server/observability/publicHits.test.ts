import Fastify from 'fastify';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { installIpCountryResolver } from '../auth/userRegion/ipCountrySchedule';
import { classifyReferrerHost, deviceOf, refererHost, registrableDomain, sectionOfPath } from './publicHitClassify';
import { registerPublicHitCounter } from './publicHits';

afterEach(() => installIpCountryResolver(null));
const PHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1';
const DESKTOP = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/130.0 Safari/537.36';
const NAV = { 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document' };

async function fixture() {
  const app = Fastify();
  const log = vi.spyOn(app.log, 'info');
  registerPublicHitCounter(app);
  app.get('/*', async (request, reply) => {
    const status = request.headers['x-test-status'] ? Number(request.headers['x-test-status']) : 200;
    return reply.code(status).type(request.headers['x-test-type'] ? String(request.headers['x-test-type']) : 'text/html; charset=utf-8').send('<html></html>');
  });
  await app.ready();
  return { app, log };
}
type App = Awaited<ReturnType<typeof fixture>>['app'];
const open = (app: App, url: string, headers: Record<string, string> = {}, remoteAddress = '203.0.113.7') =>
  app.inject({ url, headers: { 'user-agent': DESKTOP, ...NAV, ...headers }, remoteAddress });
const summary = (log: { mock: { calls: unknown[][] } }) =>
  log.mock.calls.map(([v]) => v as Record<string, unknown>).filter((v) => v?.event === 'site_hits_summary')[0] as
    | { views: Record<string, number>; sources: Record<string, number>; domains: Record<string, number>; utm: Record<string, number>; countries: Record<string, number>; devices: Record<string, number>; undetermined: number }
    | undefined;

describe('classification', () => {
  it('maps public paths to sections and ignores the cabinet and files', () => {
    expect(sectionOfPath('/')).toBe('home');
    expect(sectionOfPath('/en/blog/x')).toBe('blog');
    expect(sectionOfPath('/de/vacancies/job/abc')).toBe('vacancy_card');
    expect(sectionOfPath('/vacancies/berlin')).toBe('vacancies_list');
    expect(sectionOfPath('/tools/resume')).toBe('tools');
    for (const bad of ['/app', '/app/today', '/login', '/signup', '/api/v1/x', '/robots.txt', '/assets/x.js', '/unknown']) expect(sectionOfPath(bad)).toBeNull();
  });
  it('groups referrers; keeps only the bare domain for other sites; the own site is not an entry', () => {
    expect(classifyReferrerHost(undefined)).toEqual({ group: 'direct' });
    expect(classifyReferrerHost('www.google.de')?.group).toBe('google');
    expect(classifyReferrerHost('gemini.google.com')?.group).toBe('ai_other');
    expect(classifyReferrerHost('chatgpt.com')?.group).toBe('ai_chatgpt');
    expect(classifyReferrerHost('claude.ai')?.group).toBe('ai_claude');
    expect(classifyReferrerHost('t.me')?.group).toBe('social');
    expect(classifyReferrerHost('blog.example.co.uk')).toEqual({ group: 'site_other', domain: 'example.co.uk' });
    expect(registrableDomain('a.b.example.com')).toBe('example.com');
    for (const bad of ['openqareer.com', 'www.openqareer.com', 'localhost', '<script>.com']) expect(classifyReferrerHost(bad)).toBeNull();
    expect(refererHost('https://www.google.com/search?q=secret')).toBe('www.google.com');
    expect(refererHost('garbage')).toBeUndefined();
  });
  it('tells phones, tablets and desktops apart', () => {
    expect([deviceOf(PHONE), deviceOf(DESKTOP), deviceOf('Mozilla/5.0 (iPad; CPU OS 17_0)')]).toEqual(['phone', 'desktop', 'tablet']);
  });
});

describe('counting page openings on the server', () => {
  it('counts entries by source, keeps dimensions apart and logs only sums', async () => {
    installIpCountryResolver(() => 'DE');
    const { app, log } = await fixture();
    await open(app, '/blog/post?utm_source=Telegram&secret=1', { referer: 'https://www.google.com/search?q=private', 'user-agent': PHONE });
    await open(app, '/');
    await open(app, '/guides/x', { referer: 'https://openqareer.com/blog' });
    await open(app, '/vacancies/job/abc', { referer: 'https://news.example.com/article/1?id=7' });
    await app.close();
    const s = summary(log)!;
    expect(s.views).toEqual({ blog: 1, home: 1, guides: 1, vacancy_card: 1 });
    expect(s.sources).toEqual({ google: 1, direct: 1, site_other: 1 });
    expect(s.domains).toEqual({ 'example.com': 1 });
    expect(s.utm).toEqual({ telegram: 1 });
    expect(s.countries).toEqual({ DE: 4 });
    expect(s.devices).toEqual({ phone: 1, desktop: 3 });
    const json = JSON.stringify(s);
    for (const secret of ['203.0.113', 'private', 'secret', 'article', 'news.example']) expect(json).not.toContain(secret);
  });
  it('counts only a 200 HTML answer on a public page', async () => {
    const { app, log } = await fixture();
    await open(app, '/faq', { 'x-test-status': '404' });
    await open(app, '/faq', { 'x-test-status': '301' });
    await open(app, '/faq', { 'x-test-type': 'application/json' });
    await open(app, '/app/today');
    await open(app, '/login');
    await app.inject({ method: 'HEAD', url: '/faq', headers: { 'user-agent': DESKTOP, ...NAV } });
    await app.close();
    expect(summary(log)).toBeUndefined();
  });
  it('puts requests without browser navigation headers into «undetermined», not into people', async () => {
    const { app, log } = await fixture();
    await app.inject({ url: '/faq', headers: { 'user-agent': DESKTOP } });
    await app.inject({ url: '/faq', headers: { 'user-agent': DESKTOP, 'sec-fetch-mode': 'cors', 'sec-fetch-dest': 'empty' } });
    await app.close();
    const s = summary(log)!;
    expect(s.undetermined).toBe(2);
    expect(s.views).toEqual({});
  });
  it('does not count robots, prefetch, Global Privacy Control or Do Not Track', async () => {
    const { app, log } = await fixture();
    await open(app, '/', { 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1)' });
    await open(app, '/', { 'user-agent': 'Foo-crawler/1.0' });
    await open(app, '/', { 'sec-purpose': 'prefetch' });
    await open(app, '/', { purpose: 'prefetch' });
    await open(app, '/', { 'sec-gpc': '1' });
    await open(app, '/', { dnt: '1' });
    await app.close();
    expect(summary(log)).toBeUndefined();
  });
  it('keeps at most 100 other-site domains in a window', async () => {
    const { app, log } = await fixture();
    for (let i = 0; i < 105; i += 1) await open(app, '/', { referer: `https://site${i}.org/x` });
    await app.close();
    const domains = summary(log)!.domains;
    expect(Object.keys(domains).length).toBeLessThanOrEqual(101);
    expect(domains.other).toBeGreaterThan(0);
  });
});
