import { describe, expect, it } from 'vitest';
import { renderCatalogDocument } from './vacancyCatalogDocument';
import { buildListingPageFromEntries, type CatalogEntry } from './vacancyCatalogPage';
import { catalogFilterGroupsFromListings } from './vacancyCatalogFilters';
import { salaryStats } from './catalogSalaryStats';

const now = new Date('2026-10-26T12:00:00Z');

function entry(i: number, over: Partial<CatalogEntry> = {}): CatalogEntry {
  return {
    key: `k${i}`,
    path: `/vacancies/job/${i}`,
    title: 'Бухгалтер',
    company: `Компания ${i}`,
    isRemote: false,
    salaryLabel: '120 000 — 140 000 ₽',
    summary: '',
    skills: [],
    sourceUrl: 'https://example.test',
    publishedAt: '2026-10-26T08:00:00Z',
    lastSeenAt: '2026-10-26T09:00:00Z',
    sourceCount: 1,
    sourceName: 'hh.ru',
    ...over,
  };
}

const summary = {
  place: 'moscow',
  placeLabel: 'Москва',
  role: 'accountant',
  roleLabel: 'Бухгалтер',
  path: '/vacancies/moscow/accountant',
  count: 438,
};
const listings = [
  summary,
  {
    ...summary,
    place: 'almaty',
    placeLabel: 'Алматы',
    path: '/vacancies/almaty/accountant',
    count: 219,
  },
  { ...summary, role: 'lawyer', roleLabel: 'Юрист', path: '/vacancies/moscow/lawyer', count: 257 },
];
const ranges = Array.from({ length: 6 }, (_, i) => ({
  from: 100000 + i * 10000,
  to: 120000 + i * 10000,
  currency: 'RUB',
  period: 'month' as const,
}));

const figures = {
  companies: [
    { name: 'Ростелеком', count: 214 },
    { name: 'Kaspersky', count: 136 },
    { name: 'Черкизово, Группа предприятий', count: 98 },
  ],
  formats: { remote: 152, hybrid: 108, office: 140, sample: 400 },
  median: { rubPerMonth: 150_000, sample: 40, lower: 110_000, upper: 210_000 },
  open: 438,
  computedOn: '2026-12-20',
};

function render(
  total = 438,
  stats = salaryStats(ranges.length, ranges),
  facts: Omit<typeof figures, 'median' | 'formats'> & {
    median: typeof figures.median | null;
    formats: typeof figures.formats | null;
  } = figures,
) {
  const entries = Array.from({ length: 24 }, (_, i) =>
    entry(i + 1, i === 9 ? { salaryLabel: undefined, isRemote: true } : {}),
  );
  const page = buildListingPageFromEntries(entries, summary, 1, total);
  const withNext = { ...page, nextPath: '/vacancies/moscow/accountant?after=x' };
  return renderCatalogDocument(
    withNext,
    catalogFilterGroupsFromListings(listings, { place: 'moscow', role: 'accountant' }),
    { stats, now, figures: facts },
  );
}

describe('catalog list page (mockup 08)', () => {
  const html = render().replace(/[\u00a0\u202f]/gu, ' ');
  const main = html.slice(html.indexOf('<main'));

  it('names role and city in the heading, crumbs and questions', () => {
    expect(html).toContain('<h1>Вакансии бухгалтера в Москве</h1>');
    expect(html).toContain(
      '<a href="/">Главная</a><span aria-hidden="true">/</span><a href="/vacancies">Вакансии</a>',
    );
    expect(html).toContain('<span>Бухгалтер</span></nav>');
    expect(html).toContain('О вакансиях бухгалтера в Москве');
    expect(html).toContain('Сколько платят бухгалтеру в Москве?');
  });

  it('prints facts counted from the list', () => {
    expect(html).toContain('<b>6</b> с зарплатой, из них 6 с вилкой «от — до»');
    expect(html).toContain('медиана вилок <b>150 000 ₽ в месяц</b>');
  });

  it('renders one continuous table: six columns, no groups by day, no chips, no old cards', () => {
    for (const column of [
      'Вакансия',
      'Компания',
      'Регион',
      'Формат работы',
      'Зарплата',
      'Совпадение',
    ]) {
      expect(main).toContain(`>${column}</th>`);
    }
    expect(main.match(/<tr data-job=/gu)?.length).toBe(24);
    expect(main).toContain('<span class="nb">120 000</span>–<span class="nb">140 000 ₽</span>');
    expect(main).toContain('<span class="no">Не указана</span>');
    expect(main).toContain('Узнать совпадение');
    expect(main).not.toContain('Сначала новые');
    expect(main).not.toContain('сегодня');
    expect(main).not.toContain('lv-chip');
    expect(main).not.toContain('Какие из');
    expect(main).not.toContain('Присылать новые вакансии');
  });

  it('«Показать ещё» is a plain link to the next page', () => {
    expect(main).toContain(
      '<a class="ps-btn" rel="next" data-more href="/vacancies/moscow/accountant?after=x">Показать ещё</a>',
    );
    expect(main).not.toContain('Страница 1 из');
  });

  it('prints the block «в цифрах» from the section facts and the strip under the list', () => {
    expect(main).toContain('Вакансии Москвы в цифрах');
    expect(main).toContain('Медиана зарплат');
    expect(main).toContain('150 000 ₽ <small>в месяц</small>');
    expect(main).toContain('У половины вакансий');
    expect(main).toContain('110 000–210 000 ₽');
    expect(main).toContain('?company=%D0%A0%D0%BE%D1%81%D1%82%D0%B5%D0%BB%D0%B5%D0%BA%D0%BE%D0%BC');
    expect(main).toContain('<progress value="38" max="100"');
    expect(main).toContain('Новые вакансии каждый день');
    expect(main.indexOf('в цифрах')).toBeGreaterThan(main.indexOf('</table>'));
    expect(main.indexOf('Новые вакансии каждый день')).toBeGreaterThan(main.indexOf('в цифрах'));
  });

  it('counts shares from the base of the section, the vacancies with a stated format', () => {
    const counted = render(438, salaryStats(ranges.length, ranges), {
      ...figures,
      formats: { remote: 1090, hybrid: 775, office: 1005, sample: 2870 },
    }).replace(/[\u00a0\u202f]/gu, ' ');
    expect(counted).toContain('<progress value="38" max="100"');
    expect(counted).toContain('<progress value="27" max="100"');
    expect(counted).toContain('<progress value="35" max="100"');
    expect(counted).toContain('<b>38 %</b>');
    expect(counted).toContain('2 870 вакансий, <span class="nb">20.12.2026</span>');
  });

  it('searches by role, city, salary and format', () => {
    expect(main).toContain('Зарплата от');
    expect(main).toContain('data-cat-pay');
    expect(main).toContain('Формат работы');
    expect(main).toContain('<li role="option" data-value="hybrid"');
  });

  it('links other cities and other roles with counts', () => {
    expect(html).toContain('Бухгалтер в других городах');
    expect(html).toContain('Алматы<span>219</span>');
    expect(html).toContain('Другие вакансии в Москве');
    expect(html).toContain('Юрист<span>257</span>');
  });

  it('leaves out the median and the shares when the data does not carry them', () => {
    const thin = render(438, salaryStats(2, ranges.slice(0, 2)), {
      ...figures,
      median: null,
      formats: null,
    }).replace(/[\u00a0\u202f]/gu, ' ');
    expect(thin).not.toContain('медиана вилок');
    expect(thin).not.toContain('Медиана зарплат');
    expect(thin).not.toContain('Как работают');
    expect(thin).toContain('Кто больше нанимает');
    expect(thin).toContain('Зарплата указана в 2 вакансиях.');
  });

  it('has no inline script or style and no filter chips it cannot serve', () => {
    expect(html).not.toMatch(/<script(?![^>]*src=)(?![^>]*ld\+json)[^>]*>/u);
    expect(html).not.toContain(' style=');
    expect(html).not.toContain('Удалённо или гибрид');
  });
});
