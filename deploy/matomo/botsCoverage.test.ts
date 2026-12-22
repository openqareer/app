import { describe, expect, it } from 'vitest';
import {
  coverageEvents,
  emptyCoverage,
  googleFromCaddyLines,
  mergeCoverage,
  parseCoverageLines,
  seedGoogle,
} from './botsCoverage.mjs';

const MAIN = ['/', '/faq', '/blog/a', '/blog/b', '/tools/resume'];
const full = (at: string, pairs: object[], mainPages = MAIN) => JSON.stringify({ event: 'seo_crawl_coverage_full', at, mainPages, pairs });
const delta = (endedAt: string, crawled: object[]) => JSON.stringify({ event: 'seo_reported_bot_responses', startedAt: endedAt, endedAt, buckets: [], crawled });
const T = (day: string) => `${day}T09:00:00Z`;
const merged = (lines: string[], base = emptyCoverage('2026-12-21')) => mergeCoverage(base, parseCoverageLines(lines.join('\n')), '2026-12-21');

describe('coverage merge', () => {
  it('unions new pairs and full lists, keeping the earliest day', () => {
    const c = merged([
      full(T('2026-12-20'), [{ bot: 'ClaudeBot', path: '/', kind: 'header' }]),
      delta(T('2026-12-21'), [{ bot: 'Googlebot', path: '/faq', kind: 'verified' }, { bot: 'ClaudeBot', path: '/', kind: 'header' }]),
      full(T('2026-12-22'), [{ bot: 'Googlebot', path: '/faq', kind: 'verified' }]),
    ]);
    expect(c.robots['ClaudeBot|header'].pages).toEqual({ '/': '2026-12-20' });
    expect(c.robots['Googlebot|verified'].pages).toEqual({ '/faq': '2026-12-21' });
  });
  it('drops paths outside the main page list, so no other path is stored', () => {
    const c = merged([full(T('2026-12-21'), [{ bot: 'Googlebot', path: '/vacancies/job/secret-1', kind: 'verified' }])]);
    expect(JSON.stringify(c)).not.toContain('secret');
  });
  it('always has Google, Yandex and Bing lines, even at zero', () => {
    const c = merged([full(T('2026-12-21'), [])]);
    expect(Object.keys(c.robots).sort()).toEqual(['Bingbot|verified', 'Googlebot|verified', 'YandexBot|verified']);
  });
  it('a restart does not zero the state: an empty later list adds nothing and removes nothing', () => {
    const before = merged([full(T('2026-12-21'), []), delta(T('2026-12-21'), [{ bot: 'Googlebot', path: '/', kind: 'verified' }])]);
    const after = mergeCoverage(before, parseCoverageLines(full(T('2026-12-22'), [])), '2026-12-22');
    expect(after.robots['Googlebot|verified'].pages).toEqual({ '/': '2026-12-21' });
  });
  it('ignores broken and foreign lines', () => {
    expect(parseCoverageLines('garbage seo_crawl_coverage_full\n{"event":"x"}').pairs).toEqual([]);
  });
});

describe('coverage events', () => {
  const c = merged([
    full(T('2026-12-20'), [{ bot: 'Googlebot', path: '/', kind: 'verified' }]),
    delta(T('2026-12-21'), [{ bot: 'Googlebot', path: '/faq', kind: 'verified' }, { bot: 'OAI-SearchBot', path: '/', kind: 'header' }]),
  ]);
  it('is cumulative by day and never falls while the list is the same', () => {
    const n = (day: string) => coverageEvents(c, day).find((e) => e.category === 'Обход: Google' && e.action === 'Обойдено основных страниц')!.value;
    expect([n('2026-12-19'), n('2026-12-20'), n('2026-12-21'), n('2026-12-22')]).toEqual([0, 1, 2, 2]);
  });
  it('lists total M and the uncrawled pages for Google, Yandex and Bing only', () => {
    const events = coverageEvents(c, '2026-12-21');
    expect(events.find((e) => e.category === 'Обход: Google' && e.action === 'Всего основных страниц')!.value).toBe(5);
    const missing = events.filter((e) => e.category === 'Не обойдено: Google').map((e) => e.action);
    expect(missing).toEqual(['/blog/a', '/blog/b', '/tools/resume']);
    expect(events.filter((e) => e.category === 'Не обойдено: Яндекс')).toHaveLength(5);
    expect(events.some((e) => e.category.startsWith('Не обойдено: ChatGPT'))).toBe(false);
  });
  it('puts unchecked robots on their own labelled line, after the verified ones', () => {
    const cats = [...new Set(coverageEvents(c, '2026-12-21').map((e) => e.category))].filter((x) => x.startsWith('Обход'));
    expect(cats).toEqual(['Обход: Google', 'Обход: Яндекс', 'Обход: Bing', 'Обход: ChatGPT (поиск), адрес не проверен']);
  });
  it('a new article raises M, a removed page leaves both N and M', () => {
    const grown = merged([full(T('2026-12-22'), [], [...MAIN, '/blog/new'])], c);
    expect(coverageEvents(grown, '2026-12-22').find((e) => e.category === 'Обход: Google' && e.action === 'Всего основных страниц')!.value).toBe(6);
    const shrunk = merged([full(T('2026-12-23'), [], MAIN.filter((p) => p !== '/faq'))], c);
    const events = coverageEvents(shrunk, '2026-12-23');
    expect(events.find((e) => e.category === 'Обход: Google' && e.action === 'Обойдено основных страниц')!.value).toBe(1);
    expect(events.find((e) => e.category === 'Обход: Google' && e.action === 'Всего основных страниц')!.value).toBe(4);
  });
  it('sends nothing before the page list is known', () => {
    expect(coverageEvents(emptyCoverage('2026-12-21'), '2026-12-21')).toEqual([]);
  });
});

describe('Google start from the Caddy log', () => {
  const line = (day: string, uri: string, status: number) => JSON.stringify({ ts: Date.parse(`${day}T10:00:00Z`) / 1000, status, request: { method: 'GET', remote_ip: '66.249.66.1', uri } });
  it('counts only 200 on main pages and starts at the first log day', () => {
    const seed = googleFromCaddyLines([
      line('2026-11-05', '/robots.txt', 200),
      line('2026-11-05', '/', 200),
      line('2026-11-06', '/faq?x=1', 200),
      line('2026-11-06', '/blog/a', 304),
      line('2026-11-07', '/blog/b', 404),
      line('2026-11-08', '/vacancies', 200),
      'garbage',
    ], MAIN);
    expect(seed).toEqual({ since: '2026-11-05', pages: { '/': '2026-11-05', '/faq': '2026-11-06' } });
    expect(JSON.stringify(seed)).not.toContain('66.249');
  });
  it('is merged into the state without lowering later data', () => {
    const base = merged([full(T('2026-12-21'), []), delta(T('2026-12-21'), [{ bot: 'Googlebot', path: '/', kind: 'verified' }])]);
    const seeded = seedGoogle(base, { since: '2026-11-05', pages: { '/': '2026-11-05', '/faq': '2026-11-06' } });
    expect(seeded.robots['Googlebot|verified']).toEqual({ since: '2026-11-05', pages: { '/': '2026-11-05', '/faq': '2026-11-06' } });
  });
});
