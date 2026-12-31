// B918: каталог и карточка на пяти языках — та же разметка, что на русском, без русских букв.
import Fastify from 'fastify';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { inLanguage, registerRequestLanguage } from '../i18n/requestLanguage';
import { CABINET_LANGUAGES, type CabinetLanguage } from '../../shared/i18n/language';
import {
  buildCatalogPageFromEntries,
  buildListingPageFromEntries,
  type CatalogEntry,
} from './vacancyCatalogPage';
import {
  renderArchivedVacancyDocument,
  renderCatalogDocument,
  renderGoneDocument,
} from './vacancyCatalogDocument';
import { catalogFilterGroupsFromListings } from './vacancyCatalogFilters';

// Все цели ссылок считаются переведёнными: сравнивается только перевод. Ссылки на непереведённые
// страницы прячутся (правило B874), это проверяет vacancyCatalogLanguageRoute.test.ts.
vi.mock('./catalogSiteLinks', async (original) => ({
  ...(await original<typeof import('./catalogSiteLinks')>()),
  siteHref: (path: string) => path,
}));

const FOREIGN = CABINET_LANGUAGES.filter((language) => language !== 'ru');
const CYRILLIC = /[А-Яа-яЁё]/u;

const entry = (i: number, over: Partial<CatalogEntry> = {}): CatalogEntry => ({
  key: `k${i}`,
  path: `/vacancies/job/${i}`,
  title: 'Zoologist',
  company: `Acme ${i}`,
  location: 'Berlin, Germany',
  isRemote: false,
  summary: 'Look after the animals and keep the records up to date.',
  skills: ['Biology'],
  sourceUrl: 'https://example.test/v',
  publishedAt: '2026-10-26T08:00:00Z',
  lastSeenAt: '2026-10-27T09:00:00Z',
  sourceCount: 2,
  sourceName: 'Adzuna',
  ...over,
});

const entries = [
  entry(1),
  entry(2, { company: '', location: undefined, isRemote: true }),
  entry(3, { title: 'Zoologist (hybrid)', location: 'Berlin; Munich; Hamburg' }),
];

const summary = {
  place: 'remote',
  placeLabel: 'Remote',
  role: 'zoologist',
  roleLabel: 'Zoologist',
  path: '/vacancies/remote/zoologist',
  count: 41,
};

const listings = [
  summary,
  { ...summary, role: 'biologist', roleLabel: 'Biologist', path: '/vacancies/remote/biologist' },
  { place: 'berlin', placeLabel: 'Berlin', path: '/vacancies/berlin', count: 90 },
];

const figures = {
  companies: [{ name: 'Siemens', count: 12 }],
  formats: { remote: 38, hybrid: 27, office: 35, sample: 100 },
  median: null,
  open: 41,
  computedOn: '2026-12-20',
};

/** Как в маршрутах: на русском медиана в рублях, на другом языке — в валюте страны. */
function salaryData(language: CabinetLanguage) {
  if (language === 'ru') {
    const median = { rubPerMonth: 150_000, sample: 40, lower: 110_000, upper: 210_000 };
    return { figures: { ...figures, median } };
  }
  const localMedian = {
    value: '€65,000',
    low: '€52,000',
    high: '€81,000',
    period: 'per year',
    sample: 40,
  };
  return { figures, localMedian };
}

const archived = {
  entry: entries[0]!,
  closedAt: '2026-12-01T00:00:00Z',
  similar: entries.slice(1),
  similarSameRole: true,
  listingPath: '/vacancies/remote/zoologist',
};

/** Всё, что пишет каталог: содержимое `<main>` и `<head>`; шапка и подвал — общие с сайтом. */
function ownText(html: string): string {
  const head = html.slice(0, html.indexOf('<body'));
  return head + html.slice(html.indexOf('<main'), html.indexOf('</main>'));
}

/** Порядок блоков, кнопок и полей: теги и классы без текста. */
function skeleton(html: string): string[] {
  const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
  return (main.match(/<[a-z][a-z0-9]*(?: class="[^"]*")?/gu) ?? []).map((tag) => tag);
}

const documents = (language: CabinetLanguage): Record<string, string> => ({
  list: renderCatalogDocument(
    buildListingPageFromEntries(entries, summary, 1, 41),
    catalogFilterGroupsFromListings(listings, summary),
    { ...salaryData(language), stats: { withSalary: 3, withRange: 0 }, search: {} },
  ),
  empty: renderCatalogDocument(buildListingPageFromEntries([], summary, 1, 0), [], {
    fresh: entries,
  }),
  root: renderCatalogDocument(
    buildCatalogPageFromEntries(entries, 1, 2_568_284),
    catalogFilterGroupsFromListings(listings),
    salaryData(language),
  ),
  archived: renderArchivedVacancyDocument(archived),
  archivedAlone: renderArchivedVacancyDocument({ ...archived, similar: [] }),
  gone: renderGoneDocument(buildCatalogPageFromEntries(entries, 1, 3)),
});

const render = (language: CabinetLanguage) => inLanguage(language, () => documents(language));

describe('B918: каталог на других языках', () => {
  beforeAll(() => {
    registerRequestLanguage(Fastify());
  });

  it.each(FOREIGN)('%s: ни одной русской буквы', (language) => {
    for (const [name, html] of Object.entries(render(language))) {
      const russian = ownText(html).match(/[^<>"]*[А-Яа-яЁё][^<>"]*/gu);
      expect(russian, `${language} ${name}`).toBeNull();
    }
  });

  it.each(FOREIGN)('%s: блоки, кнопки и фильтры те же, что на русском', (language) => {
    const russian = render('ru');
    for (const [name, html] of Object.entries(render(language))) {
      expect(skeleton(html), `${language} ${name}`).toEqual(skeleton(russian[name]!));
    }
  });

  it('без медианы в валюте страны нет ни строки, ни вопроса о зарплате', () => {
    const list = () =>
      renderCatalogDocument(
        buildListingPageFromEntries(entries, summary, 1, 41),
        catalogFilterGroupsFromListings(listings, summary),
        { figures, stats: { withSalary: 3, withRange: 0 }, search: {} },
      );
    const questions = (html: string) => html.match(/<details class="lv-q"/gu)?.length;
    const german = inLanguage('de', list);
    expect(questions(german)).toBe(2);
    expect(german).not.toContain('₽');
    // Русский список без медианы, как прежде, говорит, сколько вакансий называют зарплату.
    expect(questions(inLanguage('ru', list))).toBe(3);
  });

  it('пишет числа и даты на языке страницы', () => {
    expect(render('de').root).toContain('2.568.284');
    expect(render('en').root).toContain('2,568,284');
    expect(render('en').archived).toContain('December 1, 2026');
    expect(render('ru').archived).toContain('1 декабря 2026');
    expect(CYRILLIC.test(render('ru').list!)).toBe(true);
  });
});

it('B911: у архивной вакансии без даты строки «Опубликована» нет, а не 1970 год', () => {
  const entry = { ...archived.entry, publishedAt: '1970-01-01T00:00:00.000Z' };
  const html = renderArchivedVacancyDocument({ ...archived, entry, similar: [] });
  expect(html).toContain('В архиве с');
  expect(html).not.toContain('Опубликована');
});
