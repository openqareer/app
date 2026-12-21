import { describe, expect, it } from 'vitest';
import { aggregateHits, hitEvents, parseHitLines } from './botsPeople.mjs';

const line = (at: string, extra: object) => JSON.stringify({
  event: 'site_hits_summary', at, partial: false, views: {}, sources: {}, domains: {}, utm: {}, countries: {}, devices: {}, dropped: 0, ...extra,
});

describe('people sums', () => {
  const text = [
    line('2026-12-21T10:00:00Z', { views: { blog: 5, home: 2 }, sources: { google: 3, direct: 2 }, countries: { DE: 4, RU: 3 }, devices: { phone: 4, desktop: 3 } }),
    line('2026-12-21T10:05:00Z', { views: { blog: 1 }, sources: { site_other: 1 }, domains: { 'example.com': 1 }, utm: { telegram: 1 }, countries: { unknown: 1 }, dropped: 7 }),
    'garbage site_hits_summary',
  ].join('\n');
  const events = hitEvents(aggregateHits(parseHitLines(text)).get('2026-12-21'));
  const value = (category: string, action: string) => events.find((e) => e.category === category && e.action === action)?.value;

  it('sums every dimension on its own, without crossing them', () => {
    expect(value('Люди: открытия страниц по разделам', 'Блог')).toBe(6);
    expect(value('Люди: заходы по источникам', 'Google')).toBe(3);
    expect(value('Люди: заходы с других сайтов (домен)', 'example.com')).toBe(1);
    expect(value('Люди: заходы по метке utm_source', 'telegram')).toBe(1);
    expect(value('Люди: открытия по устройствам', 'Телефон')).toBe(4);
    expect(value('Люди: открытия по странам', 'Страна не определена')).toBe(1);
    expect(events.every((e) => e.name === '-')).toBe(true);
  });
  it('names countries in Russian and keeps the ceiling drop visible', () => {
    expect(value('Люди: открытия по странам', 'Германия')).toBe(4);
    expect(value('Служебное', 'не учтено: потолок частоты сигналов')).toBe(7);
  });
  it('puts a window on the Moscow day of its end', () => {
    const days = aggregateHits(parseHitLines(line('2026-12-21T21:00:00Z', { views: { home: 1 } })));
    expect([...days.keys()]).toEqual(['2026-12-21']);
    const next = aggregateHits(parseHitLines(line('2026-12-21T21:00:01Z', { views: { home: 1 } })));
    expect([...next.keys()]).toEqual(['2026-12-22']);
  });
  it('never uses the words «посетители» or «уникальные»', () => {
    expect(JSON.stringify(events).toLowerCase()).not.toMatch(/посетител|уникальн/);
  });
});
