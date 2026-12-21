/**
 * B569: body of a catalog list page, laid out like mockup 08: crumbs, head
 * with facts and search, the vacancy table with the side column, three link
 * cards and the questions. Every number is counted from the list itself; a
 * figure the data cannot support (median with too few ranges, a city form not
 * in the tables) is left out instead of invented.
 */
import { CATALOG_ROOT, listingPath } from '../../shared/vacancyCatalogRoutes';
import { interviewProfession, interviewProfessionPath } from '../../shared/interviewQuestions';
import { salaryRolePath } from '../../shared/salaryMarketPublic';
import { salaryCountryPathForPlace } from '../../shared/salaryPublicPages';
import { t } from '../../shared/i18n/t';
import { countLabel } from './catalogCopy';
import { escapeHtml } from './catalogHtml';
import { ARROW, jobsTable } from './catalogListingJobs';
import { figuresBlock } from './catalogListingFigures';
import { searchForm, type SearchState } from './catalogListingSearch';
import type { NearbyListing } from './catalogNearbyListings';
import type { SalaryStats } from './catalogSalaryStats';
import type { SectionFacts } from './catalogSectionFacts';
import type { CatalogFilterGroup } from './vacancyCatalogFilters';
import type { CatalogEntry, CatalogPage } from './vacancyCatalogPage';
import { listingFaq } from './catalogListingFaq';
import { listingIntroBlock, listingIntroFor } from './catalogListingIntro';
import { namesOf, type Names } from './catalogListingNames';

export interface ListingExtras {
  readonly stats?: SalaryStats;
  readonly now?: Date;
  /** B889: median, top employers and format shares of the list, written by maintenance. */
  readonly figures?: SectionFacts;
  /** B889: `?salary=` and `?format=` of the request, shown in the search card. */
  readonly search?: SearchState;
  /** B889: fresh vacancies shown under an empty list. */
  readonly fresh?: readonly CatalogEntry[];
  /** Set below the publication threshold: the page says so and links nearby lists. */
  readonly nearby?: readonly NearbyListing[];
}

function fewCard(page: CatalogPage, nearby?: readonly NearbyListing[]): string {
  if (!nearby) return '';
  const items = nearby
    .map(
      (link) =>
        `<li><a href="${escapeHtml(link.path)}">${escapeHtml(link.label)}<span>${link.count.toLocaleString('ru-RU')}</span></a></li>`,
    )
    .join('');
  return (
    '<div class="lv-card lv-side-like"><h2>Здесь пока мало вакансий</h2>' +
    `<p>Сейчас в этом списке ${countLabel(page.total)}. Он пополняется, когда площадки публикуют новые; ` +
    'ниже — списки рядом, где выбор больше.</p>' +
    (items ? `<ul class="lv-facet">${items}</ul>` : '') +
    '</div>'
  );
}

function heading(page: CatalogPage, names: Names): string {
  const { roleGen, placePrep } = names;
  if (page.listing?.role && roleGen && placePrep) return `Вакансии ${roleGen} в ${placePrep}`;
  return page.heading;
}

function crumbs(page: CatalogPage, names: Names): string {
  const link = (href: string, label: string) =>
    `<a href="${escapeHtml(href)}">${escapeHtml(label)}</a>`;
  const sep = '<span aria-hidden="true">/</span>';
  const listing = page.listing;
  const trail = [link('/', 'Главная')];
  if (!listing) {
    trail.push(`<span>Вакансии</span>`);
  } else {
    trail.push(link(CATALOG_ROOT, 'Вакансии'));
    const placePath = listingPath(listing.place) ?? CATALOG_ROOT;
    trail.push(
      listing.role
        ? link(placePath, listing.placeLabel)
        : `<span>${escapeHtml(listing.placeLabel)}</span>`,
    );
    if (listing.role) trail.push(`<span>${escapeHtml(names.roleName ?? listing.role)}</span>`);
  }
  return `<nav class="ps-wrap lv-crumbs" aria-label="Хлебные крошки">${trail.join(sep)}</nav>`;
}

/** Под заголовком: число вакансий, с зарплатой и с вилкой, медиана. Чего нет в данных — не пишем. */
function factsLine(page: CatalogPage, stats?: SalaryStats, figures?: SectionFacts): string {
  const count = `<span><b>${page.total.toLocaleString('ru-RU')}</b> ${countLabel(page.total).split(/\s/u).pop()}</span>`;
  const salaried =
    page.listing && stats && stats.withSalary > 0
      ? `<span><b>${stats.withSalary.toLocaleString('ru-RU')}</b> ${escapeHtml(t('с зарплатой'))}` +
        (stats.withRange > 0
          ? `, ${escapeHtml(t('из них {count} с вилкой «от — до»', { count: stats.withRange.toLocaleString('ru-RU') }))}`
          : '') +
        '</span>'
      : '';
  const median =
    page.listing && figures?.median
      ? `<span>${escapeHtml(t('медиана вилок'))} <b>${figures.median.rubPerMonth.toLocaleString('ru-RU')}\u00a0₽ ${escapeHtml(t('в месяц'))}</b></span>`
      : '';
  return `<div class="lv-facts">${count}${salaried}${median}</div>`;
}

/** Полоса под списком: подписка на новые вакансии раздела. */
function alertStrip(page: CatalogPage, names: Names): string {
  const role = page.listing?.role;
  const lead = names.roleGen
    ? t('OpenQareer соберёт свежие вакансии {role} и подготовит резюме под каждую.', {
        role: names.roleGen,
      })
    : t('OpenQareer соберёт свежие вакансии и подготовит резюме под каждую.');
  return (
    `<aside class="al" aria-label="${escapeHtml(t('Подписка на вакансии'))}"><div><b>${escapeHtml(t('Новые вакансии каждый день'))}</b>` +
    `<p>${escapeHtml(lead)}</p></div><a class="ps-btn" href="/signup?from=catalog&amp;alert=${role ? encodeURIComponent(role) : '1'}">${escapeHtml(t('Получать новые вакансии'))}</a></aside>`
  );
}

const FACET_LIMIT = 6;

function facetTitle(group: CatalogFilterGroup, names: Names): string {
  if (group.kind === 'same-role') return `${names.roleName ?? 'Эта роль'} в других городах`;
  if (group.kind === 'roles' && names.roleName && names.placePrep) {
    return `Другие вакансии в ${names.placePrep}`;
  }
  return group.title;
}

function facetCards(groups: readonly CatalogFilterGroup[], names: Names): string {
  return groups
    .filter((group) => group.links.length > 0)
    .map((group) => {
      const items = group.links
        .slice(0, FACET_LIMIT)
        .map(
          (link) =>
            `<li><a href="${escapeHtml(link.path)}">${escapeHtml(link.label)}<span>${link.count.toLocaleString('ru-RU')}</span></a></li>`,
        )
        .join('');
      return (
        `<div class="lv-card lv-side-like"><h2>${escapeHtml(facetTitle(group, names))}</h2>` +
        `<ul class="lv-facet" data-fold-m="4" data-fold-label="Все">${items}</ul></div>`
      );
    })
    .join('');
}

function prepCard(page: CatalogPage, names: Names, stats?: SalaryStats): string {
  const role = page.listing?.role;
  const link = (href: string, text: string) =>
    `<a class="lv-link" href="${escapeHtml(href)}">${escapeHtml(text)} ${ARROW}</a>`;
  const profession = role ? interviewProfession(role) : undefined;
  const genitive = names.roleGen;
  const country = salaryCountryPathForPlace(page.listing?.place);
  const links = [
    link('/tools/resume', genitive ? `Резюме ${genitive} по шаблону` : 'Резюме по шаблону'),
    link(
      profession ? interviewProfessionPath(profession.slug) : '/tools/interview-questions',
      genitive ? `Вопросы на собеседовании ${genitive}` : 'Вопросы на собеседовании',
    ),
    link(
      (role && stats?.salaryPage ? salaryRolePath(role) : undefined) ?? '/salaries',
      genitive && stats?.salaryPage ? `Зарплаты ${genitive} по городам` : 'Зарплаты по профессиям',
    ),
    ...(country ? [link(country.path, country.name)] : []),
  ];
  return `<div class="lv-card lv-side-like lv-hm"><h2>Подготовьтесь к отклику</h2><div class="lv-prep">${links.join('')}</div></div>`;
}

/** Ссылка блока «в цифрах» на зарплаты: роль — её страница, иначе страна или общий раздел. */
function salaryHref(page: CatalogPage, stats?: SalaryStats): string {
  const role = page.listing?.role;
  const country = role ? undefined : salaryCountryPathForPlace(page.listing?.place);
  return (
    (role && stats?.salaryPage ? salaryRolePath(role) : undefined) ?? country?.path ?? '/salaries'
  );
}

/** Пустой раздел или пустая выдача: слово, подписка и свежие вакансии из других разделов. */
function emptyBlock(page: CatalogPage, names: Names, fresh: readonly CatalogEntry[]): string {
  const title = t('В этом разделе сейчас нет вакансий');
  const lead = t(
    'Подпишитесь, и мы пришлём новые. А пока посмотрите свежие вакансии из других разделов.',
  );
  const list =
    fresh.length > 0
      ? `<h2 class="nx nx0 ps-wrap">${escapeHtml(t('Свежие вакансии'))}</h2>${jobsTable(fresh)}`
      : '';
  return (
    `<div class="ps-wrap em"><h1>${escapeHtml(title)}</h1><p>${escapeHtml(lead)}</p>${alertStrip(page, names)}</div>` +
    (list ? `<div class="ps-wrap lv-grid k">${list}</div>` : '')
  );
}

function heroBlock(
  page: CatalogPage,
  names: Names,
  extras: ListingExtras,
  role: string | undefined,
): string {
  return (
    '<section class="lv-phero"><div class="ps-wrap"><div class="cat-vh"><div>' +
    `<h1>${escapeHtml(heading(page, names))}</h1>${factsLine(page, extras.stats, extras.figures)}</div>` +
    `<a class="ps-btn is-primary is-lg" href="/signup?from=catalog${role ? `&amp;role=${encodeURIComponent(role)}` : ''}">${escapeHtml(t('Загрузить резюме'))}</a></div>` +
    `${searchForm(page, names, extras.search)}</div></section>`
  );
}

export function renderListingMain(
  page: CatalogPage,
  filters: readonly CatalogFilterGroup[],
  extras: ListingExtras = {},
): string {
  const names = namesOf(page);
  const role = page.listing?.role;
  const sectionPath = page.listing
    ? (listingPath(page.listing.place, page.listing.role) ?? CATALOG_ROOT)
    : CATALOG_ROOT;
  const empty = page.entries.length === 0;
  return (
    crumbs(page, names) +
    heroBlock(page, names, extras, role) +
    (empty
      ? emptyBlock(page, names, extras.fresh ?? [])
      : '<div class="ps-wrap lv-grid k">' +
        fewCard(page, extras.nearby) +
        jobsTable(page.entries, page.nextPath) +
        figuresBlock(extras.figures, names, sectionPath, salaryHref(page, extras.stats)) +
        alertStrip(page, names) +
        '</div>') +
    listingIntroBlock(
      page.listing && page.page === 1 && !extras.search?.salary && !extras.search?.format
        ? listingIntroFor(page.listing.place, role)
        : undefined,
      names.roleGen && names.placePrep
        ? `Рынок вакансий ${names.roleGen} в ${names.placePrep}`
        : 'О рынке вакансий',
    ) +
    `<section class="lv-sec"><div class="ps-wrap lv-facets">${facetCards(filters, names)}${prepCard(page, names, extras.stats)}</div></section>` +
    listingFaq(page, names, extras.stats, extras.figures)
  );
}
