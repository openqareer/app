import { describe, expect, it } from 'vitest';
import {
  LANDING_STATS_SNAPSHOT,
  LOCALIZED_FEED_SLOT,
  type LandingStats,
} from '../../shared/landingStats';
import { fillLocalizedFeed, localizeFeed } from './localizedFeed';

const rates = { date: '2026-12-22', rubPerUnit: { USD: 80, EUR: 100 } };

const stats: LandingStats = {
  ...LANDING_STATS_SNAPSHOT,
  activeCount: 100,
  reach: { companies: 5, sources: 7, newToday: 1_234 },
  feed: [
    {
      title: 'Аналитик',
      salary: '100 000 $ в год',
      meta: 'Удалённо · Сбер',
      href: '/vacancies/job/a',
    },
  ],
  feedIntl: [
    {
      title: 'Data <Analyst>',
      salary: '100 000 — 120 000 $ в год',
      company: 'GitLab',
      remote: true,
      area: 'US',
      href: '/vacancies/job/b',
    },
  ],
};

const slot = `<main>${LOCALIZED_FEED_SLOT}</main>`;

describe('B926: feed of the translated home page', () => {
  it('speaks the page language, escapes the title and marks the conversion', () => {
    const html = fillLocalizedFeed(slot, 'de', stats, { currency: 'EUR', rates });
    expect(html).toContain('Data &lt;Analyst&gt;');
    expect(html).toContain('Remote · Vereinigte Staaten · GitLab');
    expect(html).toContain('≈');
    expect(html).toContain('€');
    expect(html).toContain('pro Jahr');
    expect(html).toContain('href="/vacancies/job/b"');
    expect(html).not.toMatch(/hh\.ru|[а-яё]/iu);
  });

  it('shows the employer sum as is when it is already in that currency', () => {
    const html = fillLocalizedFeed(slot, 'en', stats, { currency: 'USD', rates });
    expect(html).not.toContain('≈');
    expect(html).toMatch(/\$100.{0,4}120K/u);
  });

  it('drops the whole card while there is no reading yet', () => {
    const html = fillLocalizedFeed(slot, 'fr', LANDING_STATS_SNAPSHOT, { currency: 'EUR', rates });
    expect(html).toBe('<main></main>');
  });

  it('converts the Russian rows and keeps their other fields', () => {
    const local = localizeFeed(stats, { currency: 'RUB', rates });
    expect(local.feed?.[0]).toMatchObject({ title: 'Аналитик', meta: 'Удалённо · Сбер' });
    expect(local.feed?.[0]?.salary.replace(/\s/gu, ' ')).toBe('≈ 8 000 000 ₽ в год');
    expect(local).not.toHaveProperty('feedIntl');
  });
});

/** Замечание к проду 23.12: песо без курса стояло первой строкой немецкой главной. */
describe('B926: the feed keeps only sums it can show in the visitor currency', () => {
  const salaries = [
    '30 000 — 50 000 PHP в месяц',
    '120 000 в год',
    '90 000 $ в год',
    '91 000 $ в год',
    '92 000 $ в год',
    '93 000 $ в год',
    '94 000 $ в год',
    '95 000 $ в год',
  ];
  const mixed: LandingStats = {
    ...stats,
    feed: salaries.map((salary, index) => ({
      title: `Аналитик ${index}`,
      salary,
      meta: 'Удалённо · Сбер',
      href: `/vacancies/job/r${index}`,
    })),
    feedIntl: salaries.map((salary, index) => ({
      ...stats.feedIntl![0]!,
      salary,
      href: `/vacancies/job/i${index}`,
    })),
  };
  const links = (html: string) => [...html.matchAll(/jobs?\/(i\d)"/gu)].map((match) => match[1]);

  it.each(['en', 'de', 'es', 'fr', 'pt-br'] as const)(
    '%s: skips them and takes the next ones',
    (code) => {
      const html = fillLocalizedFeed(slot, code, mixed, { currency: 'EUR', rates });
      expect(links(html)).toEqual(['i2', 'i3', 'i4', 'i5', 'i6']);
      expect(html).not.toContain('PHP');
      expect(html).not.toContain('<span class="s"></span>');
    },
  );

  it('does the same on the Russian page', () => {
    const local = localizeFeed(mixed, { currency: 'RUB', rates });
    expect(local.feed?.map((row) => row.href.slice(-2))).toEqual([
      'r2',
      'r3',
      'r4',
      'r5',
      'r6',
      'r7',
    ]);
  });

  it('is not left empty when there are no rates at all', () => {
    const en = fillLocalizedFeed(slot, 'en', mixed, { currency: 'AED', rates: undefined });
    expect(links(en).length).toBeGreaterThan(0);
    expect(localizeFeed(mixed, { currency: 'AED', rates: undefined }).feed?.length).toBe(7);
  });

  it('sends the page no more rows than it paints and turns', () => {
    const many: LandingStats = {
      ...stats,
      feed: Array.from({ length: 30 }, (_, index) => ({
        title: `Аналитик ${index}`,
        salary: '90 000 $ в год',
        meta: '',
        href: `/vacancies/job/r${index}`,
      })),
    };
    expect(localizeFeed(many, { currency: 'USD', rates }).feed?.length).toBe(12);
  });
});
