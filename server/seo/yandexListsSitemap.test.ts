import { describe, expect, it } from 'vitest';
import { renderSitemapIndex } from './sitemapXml';
import { keepUnlessShrunk, yandexListUrls, YANDEX_LISTS_SITEMAP } from './yandexListsSitemap';

const list = (place: string, count: number, role?: string) => ({
  place,
  ...(role ? { role } : {}),
  count,
  freshest: '2026-12-20T10:00:00.000Z',
});

const paths = (counts: Parameters<typeof yandexListUrls>[0], shown = {}, main: string[] = []) =>
  yandexListUrls(counts, shown, new Set(main)).map((url) => url.path);

describe('B912: lists offered to Yandex alone', () => {
  it('takes busy role lists of CIS places and remote work, and CIS cities beside the main set', () => {
    expect(
      paths(
        [
          list('moscow', 50, 'lawyer'),
          list('remote', 60, 'data-scientist'),
          list('berlin', 500, 'lawyer'),
          list('moscow', 49, 'accountant'),
          list('tyumen', 2766),
          list('moscow', 70000),
          list('berlin', 9000),
        ],
        {},
        ['/vacancies/moscow'],
      ),
    ).toEqual([
      '/vacancies/moscow/lawyer',
      '/vacancies/remote/data-scientist',
      '/vacancies/tyumen',
    ]);
  });

  it('takes a list Yandex has shown from ten vacancies, and no other small list', () => {
    const shown = { '/vacancies/exton': '2026-12-12', '/vacancies/lancaster': '2026-12-12' };
    expect(paths([list('exton', 10), list('lancaster', 9), list('aspen', 40)], shown)).toEqual([
      '/vacancies/exton',
    ]);
  });

  it('leaves out a postal-code place, whose address redirects to the city', () => {
    const shown = { '/vacancies/75001-paris': '2026-12-12' };
    expect(paths([list('75001-paris', 30)], shown)).toEqual([]);
  });

  it('keeps the previous file when the new one is empty or under half its size', () => {
    const previous = { name: YANDEX_LISTS_SITEMAP, xml: '<old/>', urlCount: 100 };
    const built = (urlCount: number) => ({ name: YANDEX_LISTS_SITEMAP, xml: '<new/>', urlCount });
    expect(keepUnlessShrunk(built(0), previous)).toBe(previous);
    expect(keepUnlessShrunk(built(49), previous)).toBe(previous);
    expect(keepUnlessShrunk(built(50), previous).xml).toBe('<new/>');
    expect(keepUnlessShrunk(built(3), undefined).xml).toBe('<new/>');
  });

  it('is served but not named in the sitemap index', () => {
    const index = renderSitemapIndex([{ name: 'listings-1.xml' }, { name: YANDEX_LISTS_SITEMAP }]);
    expect(index).toContain('listings-1.xml');
    expect(index).not.toContain(YANDEX_LISTS_SITEMAP);
  });
});
