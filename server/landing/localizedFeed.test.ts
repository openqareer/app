import Fastify from 'fastify';
import { beforeAll, describe, expect, it } from 'vitest';
import { registerRequestLanguage } from '../i18n/requestLanguage';
import {
  LANDING_FEED_SHOWN,
  LANDING_STATS_SNAPSHOT,
  LANDING_TOKENS,
  type LandingStats,
} from '../../shared/landingStats';
import { applyLocalizedLandingStats, localizeFeed } from './localizedFeed';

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

/** Та же разметка строки, что у пререндера, на метках. */
const rows = Array.from({ length: LANDING_FEED_SHOWN }, (_, index) => {
  const href = LANDING_TOKENS.feed(index, 'href');
  return (
    `<li><a class="v" href="${href}">${LANDING_TOKENS.feed(index, 'title')}` +
    `<span class="m">${LANDING_TOKENS.feed(index, 'meta')}</span></a><span class="s">` +
    `${LANDING_TOKENS.feedAmount(index)}<small>${LANDING_TOKENS.feedPeriod(index)}</small></span></li>`
  );
}).join('');
const slot =
  `<main><p>${LANDING_TOKENS.active} ${LANDING_TOKENS.activeWord}</p>` +
  `<div class="feed"><div class="card"><ul>${rows}</ul></div></div></main>`;

/** Как на сервере: `t()` отвечает на языке, заданном вокруг подстановки. */
beforeAll(() => registerRequestLanguage(Fastify()));

describe('B926: feed of the translated home page', () => {
  it('speaks the page language, escapes the title and marks the conversion', () => {
    const html = applyLocalizedLandingStats(slot, 'de', stats, { currency: 'EUR', rates });
    expect(html).toContain('Data &lt;Analyst&gt;');
    expect(html).toContain('Remote · Vereinigte Staaten · GitLab');
    expect(html).toContain('≈');
    expect(html).toContain('€');
    expect(html).toContain('<small>pro Jahr</small>');
    // B918: каталог на языке есть, строка ведёт на карточку этого языка, а не на русскую.
    expect(html).toContain('href="/de/vacancies/job/b"');
    expect(html).not.toMatch(/hh\.ru|[а-яё]/iu);
  });

  it('shows the employer sum as is when it is already in that currency', () => {
    const html = applyLocalizedLandingStats(slot, 'en', stats, { currency: 'USD', rates });
    expect(html).not.toContain('≈');
    expect(html).toMatch(/\$100.{0,4}120K/u);
  });

  it('keeps no empty rows and no Russian examples while there is no reading yet', () => {
    const html = applyLocalizedLandingStats(slot, 'fr', LANDING_STATS_SNAPSHOT, {
      currency: 'EUR',
      rates,
    });
    expect(html).not.toContain('<li');
    expect(html).toBe(`<main><p>Offres sur les sites des employeurs</p></main>`);
    expect(html).not.toMatch(/%%OQ|[а-яё]/iu);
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
      title: `Vaga ${index}`,
      salary,
      href: `/vacancies/job/i${index}`,
    })),
  };
  const links = (html: string) => [...html.matchAll(/Vaga (\d)/gu)].map((match) => `i${match[1]}`);

  it.each(['en', 'de', 'es', 'fr', 'pt-br'] as const)(
    '%s: skips them and takes the next ones',
    (code) => {
      const html = applyLocalizedLandingStats(slot, code, mixed, { currency: 'EUR', rates });
      expect(links(html)).toEqual(['i2', 'i3', 'i4', 'i5', 'i6']);
      expect(html).not.toContain('PHP');
      expect(html).not.toContain('<span class="s"><small>');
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
    const en = applyLocalizedLandingStats(slot, 'en', mixed, { currency: 'AED', rates: undefined });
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
