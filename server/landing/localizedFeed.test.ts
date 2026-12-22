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
