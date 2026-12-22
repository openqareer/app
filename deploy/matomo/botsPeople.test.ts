import { describe, expect, it } from 'vitest';
import { aggregateHits, hitEvents, parseHitLines } from './botsPeople.mjs';

// Под «людьми» идут и скрытые роботы с заголовками браузера (22.12), поэтому категории так и названы.
const all = 'Браузеры (люди и скрытые роботы): ';
const referrals = 'Переходы из поиска, ИИ, соцсетей и других сайтов';

const line = (at: string, extra: object) => JSON.stringify({
  event: 'site_hits_summary', at, partial: false, views: {}, sources: {}, domains: {}, utm: {}, countries: {}, devices: {}, undetermined: 0, ...extra,
});

describe('browser sums', () => {
  const text = [
    line('2026-12-21T10:00:00Z', { views: { blog: 5, home: 2 }, sources: { google: 3, direct: 2 }, countries: { DE: 4, RU: 3 }, devices: { phone: 4, desktop: 3 } }),
    line('2026-12-21T10:05:00Z', { views: { blog: 1 }, sources: { site_other: 5 }, domains: { 'example.com': 3, 'rare.org': 1, 'rare2.org': 1 }, utm: { telegram: 1 }, countries: { unknown: 1, FR: 1 }, undetermined: 7 }),
    'garbage site_hits_summary',
  ].join('\n');
  const events = hitEvents(aggregateHits(parseHitLines(text)).get('2026-12-21'));
  const value = (category: string, action: string) => events.find((e) => e.category === category && e.action === action)?.value;

  it('sums every dimension on its own, without crossing them', () => {
    expect(value(`${all}открытия страниц по разделам`, 'Блог')).toBe(6);
    expect(value(`${all}заходы по источникам`, 'Google')).toBe(3);
    expect(value(`${all}заходы с других сайтов (домен)`, 'example.com')).toBe(3);
    expect(value(`${all}заходы по метке utm_source`, 'telegram')).toBe(1);
    expect(value(`${all}открытия по устройствам`, 'Телефон')).toBe(4);
    expect(value(`${all}открытия по странам`, 'Страна не определена')).toBe(1);
    expect(events.every((e) => e.name === '-')).toBe(true);
  });
  it('names countries in Russian, merges domains and countries under 3 into «other», keeps «undetermined» apart', () => {
    expect(value(`${all}открытия по странам`, 'Германия')).toBe(4);
    expect(value(`${all}открытия по странам`, 'Франция')).toBeUndefined();
    expect(value(`${all}открытия по странам`, 'Прочие страны')).toBe(1);
    expect(value(`${all}заходы с других сайтов (домен)`, 'rare.org')).toBeUndefined();
    expect(value(`${all}заходы с других сайтов (домен)`, 'Прочие сайты')).toBe(2);
    expect(value(`${all}открытия без признаков браузера (не определено)`, 'Открытия без Sec-Fetch (старые браузеры, прокси)')).toBe(7);
  });
  it('adds referrals from a known source as their own category, without direct visits', () => {
    const got = events.filter((e) => e.category === referrals).map((e) => [e.action, e.value]);
    expect(got).toEqual([['Другие сайты', 5], ['Google', 3]]);
  });
  it('never calls these sums people', () => {
    expect(events.filter((e) => e.category.startsWith('Люди'))).toEqual([]);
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
