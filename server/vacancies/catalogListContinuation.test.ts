import { describe, expect, it } from 'vitest';
import { renderCatalogDocument } from './vacancyCatalogDocument';
import { buildCatalogPageFromEntries, type CatalogPage } from './vacancyCatalogPage';

/** B928: список не обрывается там, где кусок выдачи под фильтром пуст. */
const STRANGER = {
  key: 'k1',
  path: '/vacancies/job/1',
  title: 'Чужая вакансия',
  company: 'Компания',
  isRemote: false,
  summary: '',
  skills: [],
  sourceUrl: 'https://example.test',
  publishedAt: '2026-12-22T08:00:00Z',
  lastSeenAt: '2026-12-22T09:00:00Z',
  sourceCount: 1,
  sourceName: 'example',
};
const empty = (over: Partial<CatalogPage> = {}): CatalogPage => ({
  ...buildCatalogPageFromEntries([], 1, 0),
  ...over,
});
const main = (page: CatalogPage): string => {
  const html = renderCatalogDocument(page, [], {
    search: { format: 'office' },
    fresh: [{ ...STRANGER }],
  });
  return html.slice(html.indexOf('<main'), html.indexOf('</main>'));
};

describe('B928: пустой кусок выдачи', () => {
  it('с продолжением — таблица и «Показать ещё», а не «вакансий нет»', () => {
    const html = main(empty({ partial: true, nextPath: '/vacancies?format=office&after=x' }));
    expect(html).toContain('data-jobs');
    expect(html).toContain('data-more href="/vacancies?format=office&amp;after=x"');
    expect(html).not.toContain('В этом разделе сейчас нет вакансий');
  });

  it('последний кусок за курсором не подмешивает чужие вакансии', () => {
    const html = main(empty({ continuation: true }));
    expect(html).toContain('data-jobs');
    expect(html).not.toContain('В этом разделе сейчас нет вакансий');
    expect(html).not.toContain('Чужая вакансия');
  });

  it('фраза пустого конца списка уходит скрипту только под названием', () => {
    const at = (nextPath: string) => main(empty({ partial: true, nextPath }));
    expect(at('/vacancies?title=chef&after=x')).toContain('data-t-empty="В этом разделе');
    expect(at('/vacancies?title=chef&after=x')).toContain('data-t-none="Среди свежих');
    expect(at('/vacancies?format=office&after=x')).not.toContain('data-t-empty');
  });

  it('неполный счёт под фильтром не выдаётся за число всех вакансий', () => {
    const html = main(empty({ total: 24, partial: true, nextPath: '/vacancies?after=x' }));
    expect(html).not.toContain('<b>24</b>');
    expect(html).not.toContain('24 вакансии');
  });

  it('первая пустая страница без продолжения по-прежнему говорит, что вакансий нет', () => {
    expect(main(empty())).toContain('В этом разделе сейчас нет вакансий');
    expect(main(empty())).toContain('Чужая вакансия');
  });
});
