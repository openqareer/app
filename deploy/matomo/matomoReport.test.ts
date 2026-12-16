import { describe, expect, it } from 'vitest';
import {
  buildMessage,
  envValue,
  fetchBulk,
  formatDelta,
  parseWindow,
  reportMode,
  reportWindows,
  scrub,
  windowRequests,
} from './matomoReport.mjs';

// Выдуманные данные: токен и числа не настоящие.
const TOKEN = 'tok-1234567890abcdef1234567890abcdef';
const MONDAY = new Date('2026-12-21T06:30:00Z'); // 09:30 МСК, понедельник
const TUESDAY = new Date('2026-12-22T06:30:00Z');

const goal = (n: number) => ({ nb_conversions: n });
const okWindow = (visits: number, visitors: number | undefined, goals = [1, 2, 3, 4]) => [
  visitors === undefined
    ? { nb_visits: visits }
    : { nb_visits: visits, nb_uniq_visitors: visitors },
  [
    { label: 'Search Engines', nb_visits: Math.round(visits * 0.5) },
    { label: 'Direct Entry', nb_visits: Math.round(visits * 0.3) },
    { label: 'Websites', nb_visits: Math.round(visits * 0.15) },
    { label: 'Social Networks', nb_visits: 1 },
  ],
  ...goals.map(goal),
];
const response =
  (data: unknown, status = 200) =>
  async () =>
    new Response(JSON.stringify(data), { status });

describe('B864: сводка Matomo в Telegram', () => {
  it('понедельник — неделя, остальные дни — день; можно задать явно', () => {
    expect(reportMode(MONDAY)).toBe('week');
    expect(reportMode(TUESDAY)).toBe('day');
    expect(reportMode(TUESDAY, 'week')).toBe('week');
  });

  it('день: вчера и тот же день неделей раньше (по Москве)', () => {
    const w = reportWindows(TUESDAY, 'day');
    expect(w.current.date).toBe('2026-12-21');
    expect(w.previous.date).toBe('2026-12-14');
  });

  it('неделя: прошлые пн–вс и предыдущая', () => {
    const w = reportWindows(MONDAY, 'week');
    expect(w.current.date).toBe('2026-12-14,2026-12-20');
    expect(w.previous.date).toBe('2026-12-07,2026-12-13');
  });

  it('запросы окна: сводка, источники, четыре цели воронки', () => {
    const urls = windowRequests(reportWindows(TUESDAY, 'day').current);
    expect(urls).toHaveLength(6);
    expect(
      urls.filter((u) => u.includes('Goals.get')).map((u) => u.match(/idGoal=(\d+)/)![1]),
    ).toEqual(['3', '4', '7', '9']);
  });

  it('токен уходит в теле POST, не в адресе', async () => {
    let seen: { url: string; body: string } | null = null;
    await fetchBulk('https://stats.example', TOKEN, ['method=A'], async (url, init) => {
      seen = { url: String(url), body: String(init?.body) };
      return new Response('[]');
    });
    expect(seen!.url).not.toContain(TOKEN);
    expect(seen!.body).toContain(`token_auth=${TOKEN}`);
  });

  it('сводка: числа, сравнение, топ-3 источника, шаги, ссылка; без персональных данных', async () => {
    // getBulkRequest возвращает по одному ответу на запрос: 6 текущих + 6 прежних
    const bulk = [...okWindow(120, 90), ...okWindow(100, 80, [1, 1, 1, 1])];
    const result = await buildMessage({
      now: TUESDAY,
      baseUrl: 'https://s',
      token: TOKEN,
      fetchImpl: response(bulk),
    });
    expect(result.ok).toBe(true);
    expect(result.text).toContain('Matomo: 21.12');
    expect(result.text).toContain('Посетители: 90 (+13% против того же дня неделей раньше)');
    expect(result.text).toContain('Визиты: 120 (+20%)');
    expect(result.text).toContain(
      'Откуда: поисковые системы 60, прямые заходы 36, другие сайты 18',
    );
    expect(result.text).not.toContain('Соцсети');
    expect(result.text).toContain('регистрация 1 (1), резюме 2 (1), отклик 3 (1), оплата 4 (1)');
    expect(result.text).toContain('stats.openqareer.com');
    expect(result.text).not.toContain(TOKEN);
  });

  it('понедельник: заголовок недели', async () => {
    const bulk = [...okWindow(700, undefined), ...okWindow(650, undefined)];
    const result = await buildMessage({
      now: MONDAY,
      baseUrl: 'https://s',
      token: TOKEN,
      fetchImpl: response(bulk),
    });
    expect(result.text).toContain('неделя 14.12–20.12');
    expect(result.text).toContain('Matomo за неделю их не считает');
    expect(result.text).toContain('против прошлой недели');
  });

  it('ноль визитов — так и сказано, это не сбой', async () => {
    const empty = [{ nb_visits: 0 }, [], goal(0), goal(0), goal(0), goal(0)];
    const result = await buildMessage({
      now: TUESDAY,
      baseUrl: 'https://s',
      token: TOKEN,
      fetchImpl: response([...empty, ...empty]),
    });
    expect(result.ok).toBe(true);
    expect(result.text).toContain('За период визитов нет.');
    expect(result.text).toContain('Откуда: данных нет');
  });

  it.each([
    [
      'Matomo не ответил (сеть)',
      async () => {
        throw new TypeError('fetch failed');
      },
    ],
    ['код 500', response({}, 500)],
    ['не список', response({ result: 'error', message: 'bad token' })],
    [
      'ошибка в отчёте',
      response([{ result: 'error' }, ...okWindow(1, 1).slice(1), ...okWindow(1, 1)]),
    ],
    ['неполный набор', response([...okWindow(1, 1)])],
  ])('сбой чтения (%s) — сообщение о сбое, не нули', async (_name, fetchImpl) => {
    const result = await buildMessage({
      now: TUESDAY,
      baseUrl: 'https://s',
      token: TOKEN,
      fetchImpl: fetchImpl as typeof fetch,
    });
    expect(result.ok).toBe(false);
    expect(result.text).toContain('Сводку получить не удалось');
    expect(result.text).toContain('не нулевая посещаемость');
    expect(result.text).not.toContain('Посетители: 0');
    expect(result.text).not.toContain(TOKEN);
  });

  it('разбор окна: ошибка отчёта — исключение', () => {
    expect(() => parseWindow([null, [], goal(0), goal(0), goal(0), goal(0)])).toThrow();
  });

  it('дельта и чтение env', () => {
    expect(formatDelta(5, 0)).toBe('раньше 0');
    expect(formatDelta(0, 0)).toBe('без изменений');
    expect(formatDelta(8, 10)).toBe('-20%');
    expect(
      envValue('A=1\nOPENQAREER_MATOMO_REPORT_TOKEN="x y"\n', 'OPENQAREER_MATOMO_REPORT_TOKEN'),
    ).toBe('x y');
    expect(scrub(`err ${TOKEN}`, [TOKEN])).toBe('err <скрыто>');
  });
});
