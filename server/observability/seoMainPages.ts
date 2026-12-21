import { interviewSitemapUrls, staticSitemapUrls } from '../seo/sitemapXml';

/**
 * B906: основные страницы для счёта обхода. Тот же источник, что у карты сайта (static-1.xml: реестр постоянных
 * страниц с блогом, гайдами и инструментами, плюс вопросы интервью, включая каталог `/vacancies` и
 * `/vacancies/relocation`); города, карточки вакансий и страницы зарплат — отдельные карты и в счёт не входят. Новая страница в реестре увеличивает список сама.
 */
export function mainPagePaths(): string[] {
  const paths = [...staticSitemapUrls(), ...interviewSitemapUrls()].map((url) => url.path);
  return [...new Set(paths)]
    .filter((path) => !/^\/salaries\//u.test(path) && !/^\/vacancies\/(?!relocation$)/u.test(path))
    .sort();
}
