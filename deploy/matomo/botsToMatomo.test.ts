import { describe, expect, it, vi } from 'vitest';
import {
  addDays,
  aggregateReports,
  buildBackfill,
  buildRequests,
  dayEventBase,
  dayEvents,
  mskDay,
  parseJournal,
  planDays,
  reportsFromCaddyLines,
  sendBulk,
  statusKey,
  surfaceOfPath,
} from './botsToMatomo.mjs';

const report = (startedAt: string, buckets: object[], overflowResponses = 0) =>
  JSON.stringify({ event: 'seo_reported_bot_responses', startedAt, overflowResponses, buckets });
const b = (bot: string, surface: string, status: string, count: number, verified?: string) => ({ bot, surface, status, count, ...(verified ? { verified } : {}) });
const NOW = new Date('2026-12-21T21:20:00Z'); // 00:20 МСК 22.12

describe('journal parsing and aggregation', () => {
  it('ignores foreign and broken lines', () => {
    const text = ['not json seo_reported_bot_responses', '{"event":"other"}', report('2026-12-21T10:00:00Z', [b('ClaudeBot', 'vacancy_job', '200', 3)])].join('\n');
    expect(parseJournal(text)).toHaveLength(1);
  });
  it('sums two slots and restarts, maps labels, groups sections and answers, splits unverified', () => {
    const reports = parseJournal([
      report('2026-12-21T10:00:00Z', [b('ClaudeBot', 'vacancy_job', '200', 5), b('Googlebot', 'faq', '200', 2, 'yes')]),
      report('2026-12-21T10:01:00Z', [b('ClaudeBot', 'vacancy_job', '2xx', 4), b('Googlebot', 'faq', '404', 1, 'no'), b('ClaudeBot', 'blog_post', '410', 2)]),
    ].join('\n'));
    const day = aggregateReports(reports).get('2026-12-21')!;
    const events = dayEvents(day);
    expect(events).toContainEqual({ category: 'Claude (сбор)', action: 'Карточки вакансий', name: 'открылась', value: 9 });
    expect(events).toContainEqual({ category: 'Google', action: 'Прочие страницы', name: 'открылась', value: 2 });
    expect(events).toContainEqual({ category: 'Google, не подтверждён по адресу', action: 'Прочие страницы', name: 'нет такой', value: 1 });
    expect(events).toContainEqual({ category: 'Claude (сбор)', action: 'Блог', name: 'удалена', value: 2 });
  });
  it('old reports without the verified field still count', () => {
    const day = aggregateReports(parseJournal(report('2026-12-21T10:00:00Z', [b('YandexBot', 'home', '3xx', 7)]))).get('2026-12-21')!;
    expect(dayEvents(day)).toEqual([{ category: 'Яндекс', action: 'Главная', name: 'переадресация', value: 7 }]);
  });
  it('assigns a window to its Moscow day and reports overflow', () => {
    const days = aggregateReports(parseJournal(report('2026-12-21T21:30:00Z', [b('Bingbot', 'robots', '200', 1)], 4)));
    expect([...days.keys()]).toEqual(['2026-12-22']);
    expect(dayEvents(days.get('2026-12-22')!).at(-1)).toMatchObject({ category: 'Служебное', value: 4 });
  });
});

describe('Matomo requests', () => {
  it('carry no address, one visitor per robot, timestamps inside the day and no token', () => {
    const events = [{ category: 'Google', action: 'Главная', name: 'открылась', value: 3 }, { category: 'Claude (сбор)', action: 'Блог', name: 'открылась', value: 8 }];
    const requests = buildRequests({ idSite: 7, day: '2026-12-21', events });
    expect(requests[0]).toMatchObject({ idsite: '7', rec: '1', e_c: 'Google', e_v: '3', cdt: String(dayEventBase('2026-12-21')) });
    expect(requests[1].cdt).toBe(String(dayEventBase('2026-12-21') + 1));
    expect(requests[0]._id).not.toBe(requests[1]._id);
    const keys = Object.keys(requests[0]);
    for (const forbidden of ['token_auth', 'cip', 'cid']) expect(keys).not.toContain(forbidden);
    expect(requests[0].ua).toContain('Chrome');
  });
});

describe('day planning', () => {
  const firstDay = '2026-12-19';
  it('sends closed unsent days inside the 24 h window, never today', () => {
    const plan = planDays({ state: { version: 1, firstDay, days: {} }, now: NOW, firstDay });
    expect(plan.send).toEqual(['2026-12-21']);
    expect(plan.warnings.length).toBeGreaterThan(0); // 19 и 20 декабря: окно закрыто
    expect(plan.missed).toEqual(['2026-12-19', '2026-12-20']);
  });
  it('does not repeat sent days, and warns about an interrupted send instead of repeating it', () => {
    const state = { version: 1, firstDay, days: { '2026-12-19': { status: 'sent' }, '2026-12-20': { status: 'missed' }, '2026-12-21': { status: 'sending' } } };
    const plan = planDays({ state, now: NOW, firstDay });
    expect(plan.send).toEqual([]);
    expect(plan.warnings).toHaveLength(1);
    expect(plan.warnings[0]).toContain('--retry-day=2026-12-21');
  });
  it('a later six-hour run still sends the day until the window closes, then warns', () => {
    const state = { version: 1, firstDay: '2026-12-21', days: {} };
    expect(planDays({ state, now: new Date('2026-12-22T18:20:00Z'), firstDay: '2026-12-21' }).send).toEqual(['2026-12-21']); // 21:20 МСК
    const late = planDays({ state, now: new Date('2026-12-22T20:30:00Z'), firstDay: '2026-12-21' }); // 23:30 МСК
    expect(late.send).toEqual([]);
    expect(late.warnings[0]).toContain('2026-12-21');
  });
  it('ignores days before the first day', () => {
    const plan = planDays({ state: { version: 1, firstDay: '2026-12-21', days: {} }, now: NOW, firstDay: '2026-12-21' });
    expect(plan.missed).toEqual([]);
  });
});

describe('sending outcomes', () => {
  const requests = [{ a: '1' }, { a: '2' }];
  it('accepts only a complete success', async () => {
    const ok = vi.fn().mockResolvedValue(new Response(JSON.stringify({ status: 'success', tracked: 2, invalid: 0 })));
    expect((await sendBulk({ baseUrl: 'https://x', requests, fetchImpl: ok })).outcome).toBe('sent');
    const part = vi.fn().mockResolvedValue(new Response(JSON.stringify({ status: 'success', tracked: 1, invalid: 1 })));
    expect((await sendBulk({ baseUrl: 'https://x', requests, fetchImpl: part })).outcome).toBe('unknown');
    const http = vi.fn().mockResolvedValue(new Response('boom', { status: 500 }));
    expect((await sendBulk({ baseUrl: 'https://x', requests, fetchImpl: http })).outcome).toBe('unknown');
  });
  it('allows a repeat only when the request never reached the server', async () => {
    const refused = vi.fn().mockRejectedValue(Object.assign(new TypeError('fetch failed'), { cause: { code: 'ECONNREFUSED' } }));
    expect((await sendBulk({ baseUrl: 'https://x', requests, fetchImpl: refused })).outcome).toBe('unsent');
    const reset = vi.fn().mockRejectedValue(Object.assign(new TypeError('fetch failed'), { cause: { code: 'ECONNRESET' } }));
    expect((await sendBulk({ baseUrl: 'https://x', requests, fetchImpl: reset })).outcome).toBe('unknown');
  });
  it('posts a JSON bulk without a token', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(JSON.stringify({ status: 'success', tracked: 1, invalid: 0 })));
    await sendBulk({ baseUrl: 'https://s', requests: [{ idsite: '2' }], fetchImpl });
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe('https://s/matomo.php');
    expect(String(init.body)).toContain('"requests":["?idsite=2"]');
    expect(String(init.body)).not.toContain('token');
  });
});

describe('Googlebot history from the Caddy log', () => {
  const line = (ts: number, uri: string, status: number, ip = '66.249.66.1') => JSON.stringify({ ts, request: { remote_ip: ip, method: 'GET', uri }, status });
  it('classifies paths and answers like the application and drops addresses', () => {
    expect(surfaceOfPath('/vacancies/job/abc-1?x=1')).toBe('vacancy_job');
    expect(surfaceOfPath('/api/x')).toBeNull();
    expect(statusKey(410)).toBe('410');
    expect(statusKey(301)).toBe('3xx');
    const ts = Date.parse('2026-11-05T10:00:00Z') / 1000;
    const reports = reportsFromCaddyLines([line(ts, '/robots.txt', 200), line(ts, '/vacancies/job/x', 410), line(ts, '/api/z', 200), 'garbage'], { before: '2026-12-20' });
    expect(JSON.stringify(reports)).not.toContain('66.249');
    expect(dayEvents(aggregateReports(reports).get('2026-11-05')!)).toEqual([
      { category: 'Google', action: 'Карточки вакансий', name: 'удалена', value: 1 },
      { category: 'Google', action: 'robots.txt', name: 'открылась', value: 1 },
    ]);
  });
  it('cuts at the first day and prefers the application journal where it exists', () => {
    const ts = (d: string) => Date.parse(`${d}T10:00:00Z`) / 1000;
    const caddy = reportsFromCaddyLines([line(ts('2026-12-19'), '/', 200), line(ts('2026-12-18'), '/', 200), line(ts('2026-12-21'), '/', 200)], { before: '2026-12-20' });
    const journal = parseJournal(report('2026-12-19T09:00:00Z', [b('ClaudeBot', 'home', '200', 9)]));
    const plan = buildBackfill({ idSite: 3, journalReports: journal, caddyReports: caddy, before: '2026-12-20' });
    expect(plan.map((d) => d.day)).toEqual(['2026-12-18', '2026-12-19']);
    expect(plan[1].requests.map((r) => r.e_c)).toEqual(['Claude (сбор)']);
  });
});

describe('Moscow day helpers', () => {
  it('cut days at 00:00 МСК', () => {
    expect(mskDay(Date.parse('2026-12-21T20:59:59Z'))).toBe('2026-12-21');
    expect(mskDay(Date.parse('2026-12-21T21:00:00Z'))).toBe('2026-12-22');
    expect(addDays('2026-12-01', -1)).toBe('2026-11-30');
  });
});
