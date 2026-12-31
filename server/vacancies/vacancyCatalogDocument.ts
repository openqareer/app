/**
 * HTML публичного каталога вакансий (B209, срез 2).
 *
 * ПОЧЕМУ ОТДЕЛЬНЫЙ ДОКУМЕНТ, А НЕ ЭКРАН ПРИЛОЖЕНИЯ. Пул меняется каждый час —
 * предрендерить тысячи страниц на сборке нельзя. А если на такую страницу
 * смонтируется бандл, React заменит серверную разметку тем, что роутер отдаёт
 * на незнакомый путь: краулер увидел бы вакансию, человек — главную. Поэтому
 * каталог — документ: своя разметка, общая таблица стилей, никакого бандла.
 *
 * ПОЧЕМУ ЭКРАНИРОВАНИЕ ЗДЕСЬ ГЛАВНОЕ. Названия, работодатели и описания
 * приходят с чужих площадок и никем не проверены. Незакрытая кавычка в
 * названии вакансии — чужой скрипт на нашем домене, поэтому весь внешний текст
 * идёт только через `escapeHtml`, а микроразметка — ещё и через экранирование
 * закрывающего тега.
 */
import { humanVacancyUrl } from '../../shared/humanVacancyUrl';
import { vacancySourceDisplayName } from '../../shared/vacancySourceLabel';
import { SITE_ORIGIN } from '../../shared/siteOrigin';
import { CATALOG_ROOT } from '../../shared/vacancyCatalogRoutes';
import { t } from '../../shared/i18n/t';
import { UNKNOWN_PUBLISHED_AT } from './jsonVacancyRecord';
import type {
  CatalogEntry,
  CatalogPage,
  StructuredGraph,
  VacancyDetail,
} from './vacancyCatalogPage';
import type { CatalogFilterGroup } from './vacancyCatalogFilters';
import { escapeHtml } from './catalogHtml';
import { ruSummaryBlock } from './catalogRuSummaryHtml';
import { ogImageUrl } from '../../shared/seoHead';
import { CATALOG_STYLE } from './catalogStyle';
import { catalogChromeFooter, catalogChromeHeader } from './catalogChrome';
import { CATALOG_LANGUAGE_STYLESHEET_PATH } from './catalogLanguageStyle';
import { catalogLanguage, siteHref } from './catalogSiteLinks';
import { siteLanguage } from '../../shared/siteLanguages';
import { cardHasText } from './catalogTextHidden';
import { meaningfulText, plainSummary, renderDescriptionHtml } from './catalogMarkdown';
import { renderListingMain, type ListingExtras } from './catalogListingHtml';
import { formatCatalogDate } from './catalogCopy';
import { shownEmployer, shownPlace } from './catalogLabels';
import { matchBlock } from './catalogListingJobs';
import { jobPostingMetadata } from './jobPostingMicrodata';

/**
 * ПОЧЕМУ ФАЙЛ, А НЕ ИНЛАЙН. Боевая политика безопасности — `style-src 'self'`
 * (`deploy/Caddyfile.openqareer`): инлайновый `<style>` браузер просто не
 * применит, и каталог приехал бы к читателю без вёрстки. Имя файла несёт хеш
 * содержимого, поэтому его можно отдавать неизменяемым и не бояться, что
 * следующий релиз оставит читателю старый стиль.
 *
 * Собственный стиль документа. Таблица приложения выходит пятнадцатью частями —
 * тянуть её на страницу-документ значит платить пятнадцатью запросами за
 * вёрстку, которой здесь нет. Значения токенов взяты из `src/App.css`, чтобы
 * каталог читался как тот же продукт.
 */

export { escapeHtml };

/**
 * JSON внутри `<script>` закрывается не кавычкой, а строкой `</script>` в
 * данных, поэтому экранируется именно она.
 */
function jsonLdScript(graph: StructuredGraph): string {
  const json = JSON.stringify(graph).replace(/</gu, '\\u003c');
  return `<script type="application/ld+json">${json}</script>`;
}

/** Устойчивое имя файла стиля: меняется вместе с содержимым. */
function styleFingerprint(): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < CATALOG_STYLE.length; index += 1) {
    hash ^= CATALOG_STYLE.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(36);
}

export const CATALOG_STYLESHEET_PATH = `/assets/catalog-${styleFingerprint()}.css`;

export { CATALOG_STYLE };

/** og/twitter title without the site suffix: og:site_name already names it. */
function shareTitle(title: string): string {
  return title.replace(/\s+[·|]\s+OpenQareer$/u, '');
}

function canonicalLink(path: string): string {
  return `<link rel="canonical" href="${SITE_ORIGIN}${escapeHtml(path)}">`;
}

/** B615: without our Russian summary the employer's own text is the page's content. */
function contentLanguageOf(detail: VacancyDetail): string | undefined {
  return !detail.ruSummary && detail.language && detail.language !== 'ru'
    ? detail.language
    : undefined;
}

const SEARCH_SCRIPT = '<script src="/assets/oq-vacancy-search-12.js" defer></script>';
/** Подсказки поиска на других языках берут тексты из формы. */
const LANGUAGE_SEARCH_SCRIPT = '<script src="/assets/oq-vacancy-search-13.js" defer></script>';
const LIST_SCRIPT = '<script src="/assets/oq-vacancy-list-5.js" defer></script>';

function pageScripts(): string {
  const base =
    '<script src="/assets/oq-analytics-9.js" defer></script>' +
    '<script src="/assets/oq-chrome-4.js" defer></script>' +
    (catalogLanguage() ? LANGUAGE_SEARCH_SCRIPT : SEARCH_SCRIPT);
  return base + LIST_SCRIPT;
}

function head(options: {
  title: string;
  description: string;
  canonicalPath: string;
  jsonLd: StructuredGraph;
  noindex?: boolean;
  /** B615: a cursor page is noindex; a canonical to page 1 beside it mixes signals. */
  omitCanonical?: boolean;
  /** B615: og:locale follows the vacancy text when no Russian summary leads the page. */
  ogLocale?: string;
  previousPath?: string;
  nextPath?: string;
  ogType?: 'website' | 'article';
}): string {
  return [
    '<meta charset="UTF-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
    '<meta name="theme-color" content="#f9fafc">',
    `<title>${escapeHtml(options.title)}</title>`,
    `<meta name="description" content="${escapeHtml(options.description)}">`,
    options.omitCanonical ? '' : canonicalLink(options.canonicalPath),
    options.noindex ? '<meta name="robots" content="noindex, follow">' : '',
    options.previousPath
      ? `<link rel="prev" href="${SITE_ORIGIN}${escapeHtml(options.previousPath)}">`
      : '',
    options.nextPath
      ? `<link rel="next" href="${SITE_ORIGIN}${escapeHtml(options.nextPath)}">`
      : '',
    '<link rel="icon" href="/favicon.svg" type="image/svg+xml">',
    // B574: before the header paints; marks a signed-in visitor on <html>.
    '<script src="/assets/oq-auth-2.js"></script>',
    `<meta property="og:type" content="${options.ogType ?? 'website'}">`,
    `<meta property="og:image" content="${ogImageUrl('vacancies')}">`,
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    `<meta property="og:locale" content="${options.ogLocale ?? pageOgLocale()}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${escapeHtml(shareTitle(options.title))}">`,
    `<meta name="twitter:description" content="${escapeHtml(options.description)}">`,
    `<meta name="twitter:image" content="${ogImageUrl('vacancies')}">`,
    '<meta property="og:site_name" content="OpenQareer">',
    `<meta property="og:title" content="${escapeHtml(shareTitle(options.title))}">`,
    `<meta property="og:description" content="${escapeHtml(options.description)}">`,
    `<meta property="og:url" content="${SITE_ORIGIN}${escapeHtml(options.canonicalPath)}">`,
    `<link rel="stylesheet" href="${CATALOG_STYLESHEET_PATH}">`,
    catalogLanguage() ? `<link rel="stylesheet" href="${CATALOG_LANGUAGE_STYLESHEET_PATH}">` : '',
    jsonLdScript(options.jsonLd),
    pageScripts(),
  ]
    .filter(Boolean)
    .join('');
}

function shell(headHtml: string, bodyHtml: string): string {
  const code = catalogLanguage();
  const htmlLang = code ? siteLanguage(code).htmlLang : 'ru';
  return `<!doctype html><html lang="${htmlLang}"><head>${headHtml}</head><body><div class="ps"><a class="ps-skip" href="#main">${escapeHtml(t('К содержимому'))}</a>${bodyHtml}</div></body></html>`;
}

function pageOgLocale(): string {
  const code = catalogLanguage();
  if (!code) return 'ru_RU';
  return code === 'en' ? 'en_US' : siteLanguage(code).htmlLang.replace('-', '_');
}

function siteHeader(): string {
  return catalogChromeHeader();
}

function siteFooter(): string {
  return catalogChromeFooter();
}

function ctaBox(): string {
  const lead = t(
    'Все вакансии открыты бесплатно. После регистрации OpenQareer покажет процент совпадения с вашим резюме, проверит резюме на ATS и подготовит отклик, который вы одобрите.',
  );
  return (
    `<div class="cat-box"><h2>${escapeHtml(t('Вакансии с процентом совпадения'))}</h2>` +
    `<p>${escapeHtml(lead)}</p>` +
    `<a class="ps-btn is-primary" href="${siteHref('/signup')}">${escapeHtml(t('Загрузить резюме бесплатно'))}</a></div>`
  );
}

const formatDate = formatCatalogDate;

function descriptionBlock(
  markdown: string,
  summary: string,
  structured = false,
  language?: string,
): string {
  const html = renderDescriptionHtml(markdown) || renderDescriptionHtml(summary);
  // The page chrome is Russian (`<html lang="ru">`); the employer's text keeps its own language.
  const property =
    (structured ? ' itemprop="description"' : '') + (language ? ` lang="${language}"` : '');
  // Microdata text values must keep word boundaries between paragraphs/list items.
  const content = structured ? html.replace(/<\/(p|h2|li)>/gu, '</$1>\n') : html;
  if (html) return `<div class="cat-body"${property}>${content}</div>`;
  const missing = t(
    'Источник не передал полный текст. Условия и требования — на сайте работодателя, кнопка «Открыть у работодателя».',
  );
  return `<div class="cat-body"><p>${escapeHtml(missing)}</p></div>`;
}

function crumbs(trail: readonly { readonly label: string; readonly path: string }[]): string {
  if (trail.length === 0) return '';
  const links = [{ label: 'OpenQareer', path: siteHref('/') ?? '/' }, ...trail]
    .map((item) => `<a href="${escapeHtml(item.path)}">${escapeHtml(item.label)}</a>`)
    .join(' / ');
  return `<nav class="ps-crumbs" aria-label="${escapeHtml(t('Навигационная цепочка'))}">${links}</nav>`;
}

function metaLine(entry: CatalogEntry): string {
  return (
    '<p class="cat-meta">' +
    (entry.salaryLabel ? `<span class="cat-salary">${escapeHtml(entry.salaryLabel)}</span>` : '') +
    `<span>${escapeHtml(shownEmployer(entry.company))}</span>` +
    `<span>${escapeHtml(shownPlace(entry))}</span>` +
    '</p>'
  );
}

function summaryLine(entry: CatalogEntry): string {
  const text = meaningfulText(entry.summary, entry.title);
  return text ? `<p class="cat-summary">${escapeHtml(plainSummary(text, 220))}</p>` : '';
}

function entryCard(entry: CatalogEntry): string {
  return (
    '<li class="cat-card">' +
    `<h2><a href="${escapeHtml(entry.path)}">${escapeHtml(entry.title)}</a></h2>` +
    metaLine(entry) +
    summaryLine(entry) +
    '</li>'
  );
}

/**
 * Ответ на адрес вакансии, которой в пуле больше нет.
 *
 * Читатель пришёл по ссылке и должен узнать, что произошло, а не гадать, почему
 * вместо вакансии список. Поисковику этот адрес индексировать нечего — отсюда
 * `noindex` поверх кода `410`.
 */
function goneCopy(kind: 'vacancy' | 'listing') {
  if (kind === 'vacancy') {
    return {
      heading: t('Этой вакансии больше нет'),
      lead: t(
        'Площадка сняла вакансию, а карточку без подтверждения источником мы не показываем. Откройте актуальные вакансии из каталога ниже или загрузите резюме: подберём похожие.',
      ),
      title: t('Вакансия снята · OpenQareer'),
      description: t(
        'Эту вакансию сняли с площадки, и в каталоге её больше нет. Откройте актуальные вакансии и откликайтесь на сайте работодателя.',
      ),
    };
  }
  return {
    heading: t('В этом разделе сейчас нет вакансий'),
    lead: t(
      'Вакансии по этому городу или роли закрылись или ещё не появились. Откройте вакансии из каталога ниже или загрузите резюме: подберём похожие.',
    ),
    title: t('Раздел каталога пуст · OpenQareer'),
    description: t(
      'Вакансий по этому городу или роли сейчас нет. Откройте актуальные вакансии каталога и откликайтесь на сайте работодателя.',
    ),
  };
}

export function renderGoneDocument(
  page: CatalogPage,
  kind: 'vacancy' | 'listing' = 'vacancy',
): string {
  const copy = goneCopy(kind);
  const body =
    siteHeader() +
    '<main id="main" class="ps-wrap ps-page">' +
    crumbs([]) +
    `<div class="cat-head"><h1>${escapeHtml(copy.heading)}</h1><p class="cat-lead">${escapeHtml(copy.lead)}</p></div>` +
    '<div class="cat-layout"><div>' +
    (page.entries.length > 0
      ? `<ul class="cat-list">${page.entries.map(entryCard).join('')}</ul>`
      : '') +
    '</div><aside class="cat-side">' +
    ctaBox() +
    '</aside></div></main>' +
    siteFooter();

  return shell(
    head({
      title: copy.title,
      description: copy.description,
      canonicalPath: CATALOG_ROOT,
      jsonLd: page.jsonLd,
      noindex: true,
    }),
    body,
  );
}

/**
 * Одна страница-список на все случаи: корень каталога и списки по месту и роли
 * отличаются только заголовком и адресом, а вёрстка, разметка и постраничная
 * навигация у них общие (B209, срез 2b). Вёрстка — макет 08 (B569).
 */
export function renderCatalogDocument(
  page: CatalogPage,
  filters: readonly CatalogFilterGroup[] = [],
  extras: ListingExtras = {},
): string {
  // B889: пустая выдача фильтра или пустой раздел рисуются тем же видом; пуст только весь каталог.
  const empty = page.total === 0 && !page.listing && !extras.search;
  const body =
    siteHeader() +
    '<main id="main" class="lv-main">' +
    (empty
      ? '<div class="ps-wrap ps-page">' +
        `<div class="cat-head"><h1>${escapeHtml(page.heading)}</h1>` +
        `<p class="cat-empty">${escapeHtml(
          t(
            'Каталог пока пуст: ни одной вакансии с публичным адресом в пуле сейчас нет. Это состояние данных, а не ошибка страницы.',
          ),
        )}</p></div></div>`
      : renderListingMain(page, filters, extras)) +
    '</main>' +
    siteFooter();

  return shell(
    head({
      title: page.documentTitle,
      description: page.description,
      canonicalPath: page.canonicalPath,
      jsonLd: page.jsonLd,
      // 11.11 (решение владельца): на живой странице нет noindex. Что не нужно
      // в поиске, просто не попадает в sitemap; курсор и чип ведут canonical на список.
      // B918: выдача поиска по названию в индекс не идёт, адресов у неё без счёта.
      ...(extras.search?.title ? { noindex: true, omitCanonical: true } : {}),
      ...(page.previousPath ? { previousPath: page.previousPath } : {}),
      ...(page.nextPath ? { nextPath: page.nextPath } : {}),
    }),
    body,
  );
}

function fact(label: string, value: string): string {
  return `<dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd>`;
}

function aboutBox({ entry, publishedUnknown }: VacancyDetail, employer: string): string {
  return (
    `<div class="cat-box"><h2>${escapeHtml(t('О вакансии'))}</h2><dl class="cat-facts">` +
    (entry.salaryLabel ? fact(t('Зарплата'), entry.salaryLabel) : '') +
    fact(t('Работодатель'), employer) +
    fact(t('Где'), shownPlace(entry)) +
    (publishedUnknown ? '' : fact(t('Опубликована'), formatDate(entry.publishedAt))) +
    fact(t('Проверена'), formatDate(entry.lastSeenAt)) +
    (entry.sourceName ? fact(t('Источник'), vacancySourceDisplayName(entry.sourceName)) : '') +
    (entry.sourceCount > 1 ? fact(t('Площадок с этой вакансией'), String(entry.sourceCount)) : '') +
    '</dl>' +
    `<a class="ps-btn is-primary" rel="nofollow noopener" target="_blank" href="${escapeHtml(humanVacancyUrl(entry.sourceUrl))}">${escapeHtml(t('Открыть у работодателя'))}</a>` +
    '</div>'
  );
}

/**
 * B891: у карточки есть текст, когда его даёт полное описание, выжимка кластера или наша русская
 * сводка. Одно правило для страницы (индексация) и для всех, кто считает «вакансии с текстом».
 */
export function catalogCardHasText(
  detail: Pick<VacancyDetail, 'description' | 'entry' | 'ruSummary'>,
): boolean {
  return cardHasText({
    title: detail.entry.title,
    texts: [detail.description, detail.entry.summary],
    hasRuSummary: Boolean(detail.ruSummary),
  });
}

function vacancyText(detail: VacancyDetail, structured: boolean): string {
  const summary = detail.ruSummary
    ? ruSummaryBlock(detail.ruSummary, {
        ...(detail.entry.salaryLabel ? { salaryLabel: detail.entry.salaryLabel } : {}),
        ...(detail.entry.sourceName ? { sourceName: detail.entry.sourceName } : {}),
      })
    : '';
  return (
    summary +
    descriptionBlock(
      meaningfulText(detail.description, detail.entry.title),
      meaningfulText(detail.entry.summary, detail.entry.title),
      structured,
      detail.language,
    )
  );
}

function prepNote(): string {
  const lead = t(
    'OpenQareer не кадровое агентство: вакансия из открытого источника, отклик у работодателя.',
  );
  const links = [
    ['/tools/resume', t('Проверить резюме на ATS')],
    ['/tools/interview-questions', t('вопросы интервью')],
    ['/salaries', t('зарплаты')],
  ].flatMap(([path, label]) => {
    const href = siteHref(path!);
    return href ? [`<a href="${href}">${escapeHtml(label!)}</a>`] : [];
  });
  const tail = links.length > 0 ? ` ${links.join(', ')}.` : '';
  return `<p class="cat-note">${escapeHtml(lead)}${tail}</p>`;
}

function vacancySide(detail: VacancyDetail, employer: string): string {
  const about = aboutBox(detail, employer);
  return `<aside class="cat-side">${matchBlock(detail.entry)}${ctaBox()}${about}</aside>`;
}

export function renderVacancyDocument(detail: VacancyDetail): string {
  const { entry } = detail;
  const posting = detail.jsonLd['@graph'].find((node) => node['@type'] === 'JobPosting');
  const jsonLd: StructuredGraph = {
    ...detail.jsonLd,
    '@graph': detail.jsonLd['@graph'].filter((node) => node['@type'] !== 'JobPosting'),
  };
  const employer = shownEmployer(entry.company);
  const title = `${entry.title} — ${employer} · OpenQareer`;
  // 03.11: our Russian summary is the snippet; the employer's text only when there is none.
  const description = detail.ruSummary
    ? plainSummary(detail.ruSummary.text, 160)
    : plainSummary(
        // The body goes through plainSummary on its own first: the generated
        // template preamble («Статус: Опубликовано…») is only dropped at its start.
        `${entry.title}, ${employer}, ${shownPlace(entry)}${entry.salaryLabel ? `, ${entry.salaryLabel}` : ''}. ${plainSummary(meaningfulText(detail.description, entry.title) || meaningfulText(entry.summary, entry.title), 400)}`,
        160,
      );

  const contentLanguage = contentLanguageOf(detail);
  const body =
    siteHeader() +
    '<main id="main" class="ps-wrap ps-page">' +
    crumbs([{ label: t('Вакансии'), path: CATALOG_ROOT }]) +
    `<div class="cat-detail"><article${contentLanguage ? ` lang="${contentLanguage}"` : ''}${posting ? ' itemscope itemtype="https://schema.org/JobPosting"' : ''}>` +
    (posting ? jobPostingMetadata(posting) : '') +
    `<h1${posting ? ' itemprop="title"' : ''}>${escapeHtml(entry.title)}</h1>` +
    metaLine(entry) +
    (entry.skills.length > 0
      ? `<ul class="cat-skills">${entry.skills.map((skill) => `<li>${escapeHtml(skill)}</li>`).join('')}</ul>`
      : '') +
    vacancyText(detail, Boolean(posting)) +
    prepNote() +
    // B574: the cabinet offer leads the column; «О вакансии» keeps one button.
    `</article>${vacancySide(detail, employer)}</div></main>` +
    siteFooter();

  return shell(
    head({
      title,
      description,
      canonicalPath: entry.path,
      jsonLd,
      ogType: 'article',
      ...(contentLanguage === 'en' && !catalogLanguage() ? { ogLocale: 'en_US' } : {}),
      // 11.11: outside the indexable set the card only loses its sitemap line.
      // B891 (владелец 20.12): страница без текста вакансии в индекс не идёт совсем.
      ...(catalogCardHasText(detail) ? {} : { noindex: true }),
    }),
    body,
  );
}

/** 11.11: a closed vacancy search engines already know (`seo/catalogArchive`). */
export interface ArchivedVacancyView {
  readonly entry: CatalogEntry;
  /** The last day a source still showed the vacancy. */
  readonly closedAt: string;
  /** Open vacancies of the same role and place, newest first. */
  readonly similar: readonly CatalogEntry[];
  /** False when the role had none and `similar` holds the place's vacancies. */
  readonly similarSameRole: boolean;
  /** The list of the same role and place, when it is published. */
  readonly listingPath?: string;
}

function archivedAboutBox(view: ArchivedVacancyView, employer: string): string {
  const { entry } = view;
  // B911: в архивной копии признака «дата неизвестна» нет, только сама нулевая дата.
  const dated = Date.parse(entry.publishedAt) > Date.parse(UNKNOWN_PUBLISHED_AT);
  return (
    `<div class="cat-box"><h2>${escapeHtml(t('О вакансии'))}</h2><dl class="cat-facts">` +
    (entry.salaryLabel ? fact(t('Зарплата'), entry.salaryLabel) : '') +
    fact(t('Работодатель'), employer) +
    fact(t('Где'), shownPlace(entry)) +
    (dated ? fact(t('Опубликована'), formatDate(entry.publishedAt)) : '') +
    fact(t('В архиве с'), formatDate(view.closedAt)) +
    '</dl>' +
    `<button type="button" class="ps-btn is-primary" disabled>${escapeHtml(t('Отклик закрыт'))}</button>` +
    '</div>'
  );
}

/** Ссылка внутри переведённой фразы: перевод решает, где она стоит. */
function withLink(translated: (link: string) => string, html: string): string {
  const mark = '\u0000';
  return escapeHtml(translated(mark)).replace(mark, () => html);
}

function similarBlock(view: ArchivedVacancyView): string {
  const more = view.listingPath
    ? `<p class="cat-note"><a href="${escapeHtml(view.listingPath)}">${escapeHtml(t('Все открытые вакансии этой роли и города'))}</a></p>`
    : '';
  const heading =
    view.similarSameRole || view.similar.length === 0
      ? t('Похожие открытые вакансии')
      : t('Открытые вакансии в этом городе');
  const none = () =>
    withLink(
      (link) => t('Похожих открытых вакансий сейчас нет. Откройте {link}.', { link }),
      `<a href="${CATALOG_ROOT}">${escapeHtml(t('весь каталог'))}</a>`,
    );
  return (
    `<section class="cat-similar" aria-labelledby="cat-similar-h"><h2 id="cat-similar-h">${escapeHtml(heading)}</h2>` +
    (view.similar.length > 0
      ? `<ul class="cat-list">${view.similar.map(entryCard).join('')}</ul>`
      : `<p class="cat-empty">${none()}</p>`) +
    more +
    '</section>'
  );
}

/**
 * The hh.ru model: the address keeps a page, the text hides under a cut, the
 * apply button is off. Self-canonical, no JobPosting, no noindex; the sitemap
 * never lists it, because only active cards enter the job files.
 */
export function renderArchivedVacancyDocument(view: ArchivedVacancyView): string {
  const { entry } = view;
  const employer = shownEmployer(entry.company);
  const text = meaningfulText(entry.summary, entry.title);
  const closed = t('Работодатель закрыл вакансию {date}, откликнуться на неё уже нельзя.', {
    date: formatDate(view.closedAt),
  });
  const below =
    view.similar.length === 0
      ? ''
      : ` ${view.similarSameRole ? t('Ниже открытые вакансии той же роли в том же городе.') : t('Ниже открытые вакансии в том же городе.')}`;
  const body =
    siteHeader() +
    '<main id="main" class="ps-wrap ps-page">' +
    crumbs([{ label: t('Вакансии'), path: CATALOG_ROOT }]) +
    '<div class="cat-detail"><article>' +
    `<p class="cat-archived">${escapeHtml(t('В архиве'))}</p>` +
    `<h1>${escapeHtml(entry.title)}</h1>` +
    metaLine(entry) +
    `<p class="cat-archive-lead">${escapeHtml(closed + below)}</p>` +
    (text
      ? `<details class="cat-cut"><summary>${escapeHtml(t('Описание вакансии'))}</summary>` +
        descriptionBlock('', text) +
        '</details>'
      : '') +
    similarBlock(view) +
    '</article><aside class="cat-side">' +
    archivedAboutBox(view, employer) +
    ctaBox() +
    '</aside></div></main>' +
    siteFooter();

  const snippet = `${t('Вакансия в архиве: {title}, {employer}, {place}.', {
    title: entry.title,
    employer,
    place: shownPlace(entry),
  })} ${t('Откликнуться уже нельзя, рядом открытые вакансии той же роли.')}`;
  return shell(
    head({
      title: t('{title} — {employer}, вакансия в архиве · OpenQareer', {
        title: entry.title,
        employer,
      }),
      description: plainSummary(snippet, 160),
      canonicalPath: entry.path,
      jsonLd: { '@context': 'https://schema.org', '@graph': [] },
      ogType: 'article',
    }),
    body,
  );
}
