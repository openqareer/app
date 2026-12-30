/**
 * Модель публичного каталога вакансий (B209, срез 2).
 *
 * Чистый слой между пулом и HTML: он решает, какая вакансия вообще получает
 * публичный адрес, и собирает микроразметку. Здесь же держится главное
 * обещание продукта — **не выдумывать**: поле, которого площадка не назвала, в
 * `JobPosting` не появляется. Пустое `hiringOrganization` — это ложь в машинно
 * читаемом виде, которую поисковик растиражирует. `validThrough` — не поле
 * площадки, а наш собственный срок: дата снятия, если площадка её назвала,
 * иначе публикация + 30 дней; снятую раньше вакансию закрывает ответ `410`.
 * `JobPosting` получает каждая живая карточка с полным текстом, если известны
 * обязательные поля Google (`canMarkPosting`, B904).
 */
import { agreedWorkFormat, type StatedWorkFormat } from '../../shared/workFormat';
import { shownRoleLabel } from './catalogRoleNamesRu';
import { catalogSummarySourceText, type CatalogRuSummary } from '../seo/catalogRuSummary';
import type { CatalogRuSummaryRead } from '../seo/catalogRuSummaryReader';
import { publishedDateUnknown } from './expiredPurgeCards';
import { RELOCATION_PLACE } from './catalogChips';
import { SITE_ORIGIN } from '../../shared/siteOrigin';
import { PRIVATE_EMPLOYER, publicEmployerName } from '../../shared/privateEmployer';
import { isCountryName, latinCityName } from '../../shared/placeNames';
import { normalizeCityLabel } from '../../shared/cityLabel';
import {
  CATALOG_ROOT,
  catalogPagePath,
  listingPath,
  vacancyKey,
  vacancyPath,
} from '../../shared/vacancyCatalogRoutes';
import type { UnifiedVacancy, VacancyCluster, VacancySalary } from '../domain/unifiedVacancy';
import { textLanguage, type ProfileLanguage } from '../domain/profileLanguage';
import { positiveSalary, salaryLabelOf } from './salaryLabel';
import type { VacancySalaryPeriod } from '../../shared/vacancySalaryPeriod';
import { renderUnifiedVacancyView } from './renderVacancyTemplate';
import { renderDescriptionHtml } from './catalogMarkdown';
import { countryCodeOf } from '../domain/geoCoordinates';
import { placeCountry } from '../domain/placeCountry';
import { placeCountryEnabled } from '../domain/placeCountrySwitch';
import { countLabel } from './catalogCopy';
import { t } from '../../shared/i18n/t';
import { applicantCountries } from './applicantLocations';
import {
  INDEXED_CARD_SUMMARY_MIN,
  isIndexableCard,
  isIndexableListing,
  isLiveCard,
  validThroughOf,
  withConfirmedSeen,
} from '../seo/catalogIndexing';
import { hasSearchRestrictedSource } from '../seo/searchRestrictedSources';

/** Сколько карточек на странице каталога. */
export const CATALOG_PAGE_SIZE = 24;

export interface CatalogEntry {
  readonly key: string;
  readonly path: string;
  readonly title: string;
  readonly company: string;
  readonly location?: string;
  readonly isRemote: boolean;
  /** B954: в таблицу карточек не пишется, только в её фасеты. */
  readonly statedWorkFormat?: StatedWorkFormat;
  readonly salaryLabel?: string;
  readonly summary: string;
  readonly skills: readonly string[];
  readonly sourceUrl: string;
  readonly publishedAt: string;
  readonly lastSeenAt: string;
  readonly sourceCount: number;
  /** Площадка, с которой ведёт ссылка, — по имени из реестра (B217). */
  readonly sourceName?: string;
}

export interface StructuredNode {
  readonly '@type': string;
  readonly [key: string]: unknown;
}

export interface StructuredGraph {
  readonly '@context': 'https://schema.org';
  readonly '@graph': readonly StructuredNode[];
}

export interface CatalogPage {
  /** Заголовок `h1`. У корня каталога — просто «Вакансии». */
  readonly heading: string;
  /** Заголовок документа и `og:title`. */
  readonly documentTitle: string;
  readonly description: string;
  /** false — страница отдаётся с `noindex, follow` (тонкий список, см. catalogIndexing). */
  readonly indexable?: boolean;
  readonly page: number;
  readonly pageCount: number;
  readonly total: number;
  readonly entries: readonly CatalogEntry[];
  readonly canonicalPath: string;
  readonly previousPath?: string;
  readonly nextPath?: string;
  readonly jsonLd: StructuredGraph;
  /** B928: `total` counts one chunk of a filtered list, so it is not shown as a count. */
  readonly partial?: boolean;
  /** B928: the page was reached by a cursor, so it never says «the section is empty». */
  readonly continuation?: boolean;
  /** Place and role of a list page; absent on the catalog root. */
  readonly listing?: PageListing;
}

export interface PageListing {
  readonly place: string;
  readonly placeLabel: string;
  readonly role?: string;
  readonly roleLabel?: string;
}

export interface VacancyDetail {
  readonly entry: CatalogEntry;
  /**
   * Текст вакансии для страницы и для разметки — одно и то же значение.
   * Поисковик требует, чтобы разметка совпадала с видимым текстом, поэтому
   * два источника здесь были бы нарушением, а не удобством.
   */
  readonly description: string;
  readonly jsonLd: StructuredGraph;
  readonly vacancy?: UnifiedVacancy;
  /** B891: площадка даты не дала, и страница не называет время чтения «Опубликована». */
  readonly publishedUnknown?: boolean;
  /** Whether the card may enter the sitemap; `JobPosting` does not depend on it (B904). */
  readonly indexable: boolean;
  /** Language of the employer's own text when its letters are clear; the page chrome stays ru. */
  readonly language?: ProfileLanguage;
  /** Our Russian summary, shown while it matches the text on the page (03.11). */
  readonly ruSummary?: CatalogRuSummary;
}

/** Reads the card's stored Russian summary for the text the page shows. */
export type RuSummaryReader = (card: {
  readonly clusterId: string;
  readonly title: string;
  readonly description: string;
}) => CatalogRuSummaryRead;

function isoDate(value: string): string {
  return value.slice(0, 10);
}

/**
 * Площадка режет длинные названия посередине скобки: «… Systems (Chemical».
 * Незакрытая скобка в title, h1 и разметке выглядит как сломанная страница,
 * поэтому её закрываем, не выдумывая обрезанный хвост.
 */
export function closeDanglingParentheses(title: string): string {
  const opened = (title.match(/\(/gu) ?? []).length;
  const closed = (title.match(/\)/gu) ?? []).length;
  return opened > closed ? `${title.trimEnd()}${')'.repeat(opened - closed)}` : title;
}

/** Ярлыки площадки приходят слагами «Senior-Backend-Engineer»; в разметке нужны слова. */
export function readableSkill(skill: string): string {
  return skill.replace(/(?<=\p{L})-(?=\p{Lu})/gu, ' ').trim();
}

/** Карточка каталога, или `null`, если правило адресов не даёт вакансии адрес. */
function placeForPath(cluster: VacancyCluster): { place?: string } {
  const city = normalizeCityLabel(cluster.canonicalLocation?.split(',')[0]);
  const slug = city ? latinCityName(city) : undefined;
  if (slug) return { place: slug };
  return cluster.isRemote ? { place: 'remote' } : {};
}

export interface CatalogEntryOptions {
  /** B752: разбиение даёт адрес только по слагу роли (см. `VacancyPathInput.roleAddressOnly`). */
  readonly roleAddressOnly?: boolean;
}

export function toCatalogEntry(
  cluster: VacancyCluster,
  options: CatalogEntryOptions = {},
): CatalogEntry | null {
  const company = publicEmployerName(cluster.canonicalCompany, cluster.employerIsPerson);
  const path = vacancyPath({
    id: cluster.id,
    title: cluster.canonicalTitle,
    // Имя частного лица не ложится и в адрес (INC-023).
    company: company === PRIVATE_EMPLOYER ? '' : company,
    // B897: нейтральный адрес вакансии без английского слага роли называет место.
    ...placeForPath(cluster),
    ...(options.roleAddressOnly ? { roleAddressOnly: true } : {}),
  });
  if (!path) return null;
  const statedWorkFormat = agreedWorkFormat(cluster.sources);

  return {
    key: vacancyKey(cluster.id),
    path,
    title: closeDanglingParentheses(cluster.canonicalTitle),
    company,
    ...(cluster.canonicalLocation ? { location: cluster.canonicalLocation } : {}),
    isRemote: cluster.isRemote,
    ...(statedWorkFormat ? { statedWorkFormat } : {}),
    ...(salaryLabelOf(cluster.salary, sourceKinds(cluster))
      ? { salaryLabel: salaryLabelOf(cluster.salary, sourceKinds(cluster)) }
      : {}),
    summary: cluster.descriptionSummary,
    skills: cluster.skills,
    sourceUrl: cluster.primaryUrl,
    publishedAt: publishedAtOf(cluster),
    lastSeenAt: cluster.lastSeenAt,
    sourceCount: cluster.sources.length,
    ...(primarySourceName(cluster) ? { sourceName: primarySourceName(cluster) } : {}),
  };
}

/**
 * B889: дата публикации в каталоге. Дата позже последнего наблюдения — не публикация
 * (площадка отдала срок снятия): тогда берётся самое раннее наблюдение источника, то есть
 * момент, когда мы вакансию впервые увидели. Такая вакансия не встаёт в списке выше свежих.
 */
function publishedAtOf(cluster: VacancyCluster): string {
  const lastSeen = Date.parse(cluster.lastSeenAt);
  if (!(Date.parse(cluster.firstObservedAt) > lastSeen)) return cluster.firstObservedAt;
  const seen = cluster.sources
    .map((source) => source.observedAt)
    .filter((at) => Date.parse(at) <= lastSeen)
    .sort();
  return seen[0] ?? cluster.lastSeenAt;
}

/**
 * Имя площадки, на которую ведёт ссылка карточки. Remotive отдаёт свой API
 * при условии ссылки на себя и упоминания источника словами (B217); читателю
 * это тоже честнее, чем безымянное «у работодателя».
 */
function primarySourceName(cluster: VacancyCluster): string | undefined {
  const primary = cluster.sources.find((source) => source.sourceUrl === cluster.primaryUrl);
  return (primary ?? cluster.sources[0])?.sourceName || undefined;
}

/** Каждая вакансия, у которой есть публичный адрес. Порядок — свежие первыми. */
export function catalogEntries(clusters: readonly VacancyCluster[]): CatalogEntry[] {
  return clusters
    .map((cluster) => toCatalogEntry(cluster))
    .filter((entry): entry is CatalogEntry => entry !== null)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.title.localeCompare(b.title));
}

/**
 * Сводка списка, из которой строится его страница. Приходит из
 * `vacancyCatalogFacets` — там же решается, публикуется список вообще или нет.
 */
export interface ListingSummary {
  readonly place: string;
  readonly placeLabel: string;
  readonly role?: string;
  readonly roleLabel?: string;
  readonly path: string;
  readonly count: number;
}

function breadcrumbs(extra?: { name: string; path: string }): StructuredNode {
  const items = [
    { '@type': 'ListItem', position: 1, name: 'OpenQareer', item: `${SITE_ORIGIN}/` },
    {
      '@type': 'ListItem',
      position: 2,
      name: t('Вакансии'),
      item: `${SITE_ORIGIN}${CATALOG_ROOT}`,
    },
    ...(extra
      ? [
          {
            '@type': 'ListItem',
            position: 3,
            name: extra.name,
            item: `${SITE_ORIGIN}${extra.path}`,
          },
        ]
      : []),
  ];
  return { '@type': 'BreadcrumbList', itemListElement: items };
}

export function buildCatalogPage(
  clusters: readonly VacancyCluster[],
  requestedPage: number,
  pageSize: number = CATALOG_PAGE_SIZE,
): CatalogPage {
  const entries = catalogEntries(clusters);
  const pageCount = Math.max(1, Math.ceil(entries.length / pageSize));
  // Страница за пределами каталога — не пустой экран: читателя и краулера
  // возвращает первая страница, а канонический адрес называет её честно.
  const page = requestedPage >= 1 && requestedPage <= pageCount ? Math.trunc(requestedPage) : 1;
  const slice = entries.slice((page - 1) * pageSize, page * pageSize);

  return buildCatalogPageFromEntries(slice, page, entries.length, pageSize);
}

/** Build a page from a SQL/keyset slice without sorting or hydrating clusters. */
export function buildCatalogPageFromEntries(
  entries: readonly CatalogEntry[],
  requestedPage: number,
  total: number,
  pageSize: number = CATALOG_PAGE_SIZE,
): CatalogPage {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = requestedPage >= 1 && requestedPage <= pageCount ? Math.trunc(requestedPage) : 1;
  return {
    heading: t('Свежие вакансии'),
    documentTitle:
      page > 1
        ? t('Вакансии — страница {page} · OpenQareer', { page })
        : t('Свежие вакансии и удалённая работа · OpenQareer'),
    description:
      total === 0
        ? t('Каталог вакансий OpenQareer: сейчас в нём нет ни одной записи с публичным адресом.')
        : t(
            'Свежие вакансии и удалённая работа. {count} с сайтов работодателей и открытых площадок, у каждой источник, дата и ссылка на отклик.',
            { count: countLabel(total) },
          ),
    page,
    pageCount,
    total,
    entries,
    canonicalPath: catalogPagePath(page),
    ...(page > 1 ? { previousPath: catalogPagePath(page - 1) } : {}),
    ...(page < pageCount ? { nextPath: catalogPagePath(page + 1) } : {}),
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'ItemList',
          name: t('Вакансии в OpenQareer'),
          numberOfItems: entries.length,
          itemListElement: entries.map((entry, index) => ({
            '@type': 'ListItem',
            position: (page - 1) * pageSize + index + 1,
            url: `${SITE_ORIGIN}${entry.path}`,
            name: entry.title,
          })),
        },
        breadcrumbs(),
      ],
    },
  };
}

/**
 * Google for Jobs `employmentType` enum from what the source passed: hh.ru ids
 * (`FULL`, `PART`, `PROJECT`) or ATS free text («Full-time», «Contract»).
 * Anything else is left out rather than guessed.
 */
const EMPLOYMENT_TYPES: ReadonlyArray<readonly [RegExp, string]> = [
  [/^(?:full|full[\s_-]?time|полная занятость)$/iu, 'FULL_TIME'],
  [/^(?:part|part[\s_-]?time|частичная занятость)$/iu, 'PART_TIME'],
  [/^(?:project|contract|contractor|проектная работа)$/iu, 'CONTRACTOR'],
  [/^(?:temporary|temp)$/iu, 'TEMPORARY'],
  [/^(?:intern|internship|probation|стажировка)$/iu, 'INTERN'],
  [/^(?:volunteer)$/iu, 'VOLUNTEER'],
];

export function googleEmploymentType(value?: string): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;
  return EMPLOYMENT_TYPES.find(([pattern]) => pattern.test(trimmed))?.[1];
}

function applicantRequirements(countries: readonly string[]): unknown {
  const nodes = countries.map((name) => ({ '@type': 'Country', name }));
  return nodes.length === 1 ? nodes[0] : nodes;
}

/**
 * Where the job is, with the ISO country Google asks for (B535). A remote job
 * with no applicant country gets `undefined`: Google needs at least one
 * Country with TELECOMMUTE, and without TELECOMMUTE a postal address (03.11).
 */
/**
 * Whether the card has a place to build `JobPosting` from. The card rollout reads it too, so it
 * does not require a country; `postingLocation` does (B991).
 */
export function hasPostingLocation(
  entry: Pick<CatalogEntry, 'location' | 'title'>,
  isRemote: boolean,
): boolean {
  if (isRemote) return applicantCountries(entry.location, entry.title).length > 0;
  return Boolean(entry.location?.trim());
}

function postingLocation(
  entry: CatalogEntry,
  isRemote: boolean,
): Record<string, unknown> | undefined {
  const applicants = isRemote ? applicantCountries(entry.location, entry.title) : [];
  if (isRemote && applicants.length === 0) return undefined;
  const enabled = placeCountryEnabled();
  const country = enabled ? placeCountry(entry.location) : countryCodeOf(entry.location);
  // Google requires `addressCountry` in every `jobLocation`: no country, no office markup.
  if (enabled && !isRemote && !country) return undefined;
  // A remote country restriction is not a physical city or office.
  const countryOnly =
    isCountryName(entry.location) ||
    (country !== undefined && entry.location?.trim().toUpperCase() === country);
  return {
    ...(entry.location && !(isRemote && countryOnly) && (country || !enabled)
      ? {
          jobLocation: {
            '@type': 'Place',
            address: {
              '@type': 'PostalAddress',
              addressLocality: entry.location,
              ...(country ? { addressCountry: country } : {}),
            },
          },
        }
      : {}),
    ...(isRemote ? { jobLocationType: 'TELECOMMUTE' } : {}),
    // Google requires the allowed applicant countries for remote postings.
    ...(isRemote ? { applicantLocationRequirements: applicantRequirements(applicants) } : {}),
  };
}

function sourceKinds(cluster: VacancyCluster): string[] {
  return cluster.sources.map((source) => source.sourceType);
}

/** B866: период из слов текста вакансии в `baseSalary` не идёт — только названный источником. */
function statedBySource(
  salary: VacancySalary,
): salary is VacancySalary & { period: VacancySalaryPeriod } {
  return salary.period !== 'unknown' && !salary.periodFromText;
}

const SALARY_UNIT: Readonly<Record<VacancySalaryPeriod, string>> = {
  hour: 'HOUR',
  month: 'MONTH',
  year: 'YEAR',
};

/** ISO 4217 for the codes sources write their own way. */
const ISO_CURRENCY: Readonly<Record<string, string>> = { RUR: 'RUB' };

/**
 * Google `baseSalary`, only from what the source stated: a positive amount, a
 * currency and a pay period (`unitText`). Currency and magnitude cannot
 * establish the period, so a salary without one stays in the visible card only.
 */
function baseSalaryOf(raw: VacancySalary | undefined): Record<string, unknown> {
  const salary = positiveSalary(raw);
  const code = salary?.currency?.trim().toUpperCase();
  if (!salary?.period || !statedBySource(salary) || !code || !/^[A-Z]{3}$/u.test(code)) return {};
  const { from, to } = salary;
  // Google describes a range only with both bounds and says nothing of «от X»: text only.
  if (from === undefined || to === undefined) return {};
  return {
    baseSalary: {
      '@type': 'MonetaryAmount',
      currency: ISO_CURRENCY[code] ?? code,
      value: {
        '@type': 'QuantitativeValue',
        ...(from !== to ? { minValue: from, maxValue: to } : { value: from }),
        unitText: SALARY_UNIT[salary.period],
      },
    },
  };
}

function jobPosting(
  cluster: VacancyCluster,
  entry: CatalogEntry,
  description: string,
  vacancy?: UnifiedVacancy,
  inLanguage?: ProfileLanguage,
): StructuredNode | undefined {
  const location = postingLocation(entry, cluster.isRemote);
  if (!location) return undefined;
  const withdrawnAt = vacancy?.archivedAt;
  const employmentType = googleEmploymentType(vacancy?.employmentType);
  // Частное лицо — не организация, и его имени в разметке не место (INC-023).
  const company = entry.company === PRIVATE_EMPLOYER ? '' : entry.company.trim();
  const validThrough = validThroughOf(entry.publishedAt, withdrawnAt, entry.lastSeenAt);

  return {
    '@type': 'JobPosting',
    title: entry.title,
    // Google reads HTML here; the raw template would leak markdown and emoji.
    description:
      renderDescriptionHtml(description) || renderDescriptionHtml(entry.summary) || entry.title,
    datePosted: isoDate(entry.publishedAt),
    ...(validThrough ? { validThrough } : {}),
    identifier: { '@type': 'PropertyValue', name: 'OpenQareer', value: entry.key },
    url: `${SITE_ORIGIN}${entry.path}`,
    // Язык — по буквам самого текста работодателя, а не по интерфейсу: прежде
    // разметка объявляла `ru-RU` над английским описанием. Смешанный текст
    // остаётся без поля.
    ...(inLanguage ? { inLanguage } : {}),
    // Отклик подаётся на площадке работодателя, а не здесь. Сказать обратное —
    // обещать кандидату действие, которого продукт не делает.
    directApply: false,
    ...(company ? { hiringOrganization: { '@type': 'Organization', name: company } } : {}),
    ...location,
    ...(employmentType ? { employmentType } : {}),
    ...(entry.skills.length > 0 ? { skills: entry.skills.map(readableSkill).join(', ') } : {}),
    ...baseSalaryOf(cluster.salary),
  };
}

function cardSourceText(
  entry: CatalogEntry,
  vacancy: UnifiedVacancy | undefined,
  fullDescription: string | undefined,
): string {
  return catalogSummarySourceText(
    vacancy?.fullDescription,
    vacancy?.description,
    fullDescription,
    entry.summary,
  );
}

/** The cluster snippet is a cut of the text (`vacancyDeduplicator`): at this length it is not whole. */
const CLUSTER_SUMMARY_CUT = 300;

/**
 * B904 (21.12): `JobPosting` used to follow the sitemap set, which also asks for a
 * known role; on prod 5 of 45 cards had it while about half had their text. Google
 * needs none of that: the whole text, an employer, a place and a live posting. A
 * field nobody named is not invented, so a card without one stays unmarked.
 */
function canMarkPosting(
  cluster: VacancyCluster,
  entry: CatalogEntry,
  sourceText: string,
  withdrawnAt: string | undefined,
  now: Date,
): boolean {
  const employer = entry.company.trim();
  const onlyCutSnippet =
    sourceText === entry.summary.trim() && entry.summary.length >= CLUSTER_SUMMARY_CUT;
  return (
    sourceText.length >= INDEXED_CARD_SUMMARY_MIN &&
    !onlyCutSnippet &&
    employer !== '' &&
    employer !== PRIVATE_EMPLOYER &&
    hasPostingLocation(entry, cluster.isRemote) &&
    isLiveCard({ ...entry, ...(withdrawnAt ? { withdrawnAt } : {}) }, now) &&
    !hasSearchRestrictedSource(cluster.sources)
  );
}

/**
 * Карточка вакансии с микроразметкой, или `null`, если адреса у неё нет.
 *
 * `fullDescription` — полный текст исходной вакансии: кластер несёт только
 * первые 300 знаков, и без него в разметку уходил обрывок на полуслове.
 */
export function buildVacancyDetail(
  cluster: VacancyCluster,
  fullDescription?: string,
  vacancy?: UnifiedVacancy,
  now: Date = new Date(),
  readRuSummary?: RuSummaryReader,
  isInRollout?: (clusterId: string) => boolean,
  readConfirmedMs?: (cluster: VacancyCluster) => number | undefined,
): VacancyDetail | null {
  const stored = toCatalogEntry(cluster);
  if (!stored) return null;
  // B962: от этой даты зависят JobPosting и `validThrough`; robots от неё не зависит.
  const entry = withConfirmedSeen(stored, () => readConfirmedMs?.(cluster), now);
  // The same text, in the same order, the summary job hashed (`CatalogRuSummaryStore.sourceText`).
  const sourceText = cardSourceText(entry, vacancy, fullDescription);
  const ru = readRuSummary?.({
    clusterId: cluster.id,
    title: entry.title,
    description: sourceText,
  });
  const description = vacancy
    ? renderUnifiedVacancyView(vacancy)
    : fullDescription?.trim() || entry.summary;
  const indexable = isIndexableCard(
    {
      ...entry,
      ...(vacancy?.archivedAt ? { withdrawnAt: vacancy.archivedAt } : {}),
      hasRuSummary: ru?.described === true,
      rolloutAdmitted:
        sourceText.length >= INDEXED_CARD_SUMMARY_MIN && isInRollout?.(cluster.id) === true,
    },
    now,
  );
  const crumbs = breadcrumbs({ name: entry.title, path: entry.path });
  // The rendered template carries Russian section headings; the employer's
  // own text decides the language.
  const language = textLanguage(
    vacancy?.fullDescription || vacancy?.description || fullDescription || entry.summary,
  );
  const markable = canMarkPosting(cluster, entry, sourceText, vacancy?.archivedAt, now);
  const posting = markable ? jobPosting(cluster, entry, description, vacancy, language) : undefined;

  return {
    entry,
    description,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [posting, crumbs].filter((node): node is StructuredNode => node !== undefined),
    },
    ...(vacancy ? { vacancy, publishedUnknown: publishedDateUnknown(vacancy) } : {}),
    indexable,
    ...(language ? { language } : {}),
    ...(ru?.summary ? { ruSummary: ru.summary } : {}),
  };
}

/**
 * Заголовок списка. Место названо через тире, а не предлогом: «в Москве» и «в
 * Берлине» требуют склонения, а склонять чужие названия по правилу — тот же
 * сорт выдумки, что и транслит. Тире читается одинаково для любого города.
 */
function listingHeading(summary: ListingSummary): string {
  // B574: the relocation list spans every place.
  if (summary.place === RELOCATION_PLACE) return t('Вакансии с релокацией');
  const remote = summary.place === 'remote';
  const role = summary.role && summary.roleLabel && shownRoleLabel(summary.role, summary.roleLabel);
  if (role) {
    return remote
      ? t('{role} — удалённые вакансии', { role })
      : t('{role} — вакансии, {place}', { role, place: summary.placeLabel });
  }
  return remote
    ? t('Удалённая работа и вакансии')
    : t('Вакансии — {place}', { place: summary.placeLabel });
}

function listingDescription(summary: ListingSummary, heading: string, total: number): string {
  const tail = t(
    'У каждой вакансии работодатель, источник и дата публикации. Отклик подаётся на сайте работодателя.',
  );
  const count = countLabel(total);
  if (summary.place === RELOCATION_PLACE) {
    const lead = t('Работа с релокацией. {count}, где работодатель пишет о помощи с переездом.', {
      count,
    });
    return `${lead} ${tail}`;
  }
  if (summary.place === 'remote' && !summary.roleLabel) {
    return t(
      'Удалённая работа: {count} на удалёнку. Отбор по должности и зарплате, отдельно вакансии без опыта. У каждой источник, дата и ссылка на отклик.',
      { count },
    );
  }
  return `${heading}: ${count}. ${tail}`;
}

/** Число вакансий в title первой страницы — сниппет отвечает «сколько» до клика. */
function listingTitle(heading: string, page: number, total: number): string {
  if (page > 1) return t('{heading} — страница {page} · OpenQareer', { heading, page });
  const withCount = `${heading}: ${countLabel(total)} · OpenQareer`;
  // Title до 60 знаков: длинный заголовок отдаёт число, а не обрезается в сниппете.
  return withCount.length <= 60 ? withCount : `${heading} · OpenQareer`;
}

/** Страница списка по месту и роли (B209, срез 2b). */
export function buildListingPage(
  clusters: readonly VacancyCluster[],
  summary: ListingSummary,
  requestedPage: number,
  pageSize: number = CATALOG_PAGE_SIZE,
): CatalogPage {
  const entries = catalogEntries(clusters);
  const pageCount = Math.max(1, Math.ceil(entries.length / pageSize));
  const page = requestedPage >= 1 && requestedPage <= pageCount ? Math.trunc(requestedPage) : 1;
  const slice = entries.slice((page - 1) * pageSize, page * pageSize);

  return buildListingPageFromEntries(slice, summary, page, entries.length, pageSize);
}

function pageListingOf(summary: ListingSummary): PageListing {
  return {
    place: summary.place,
    placeLabel: summary.placeLabel,
    ...(summary.role ? { role: summary.role } : {}),
    ...(summary.roleLabel ? { roleLabel: summary.roleLabel } : {}),
  };
}

/** Build a filtered page from the materialized catalog projection. */
export function buildListingPageFromEntries(
  entries: readonly CatalogEntry[],
  summary: ListingSummary,
  requestedPage: number,
  total: number,
  pageSize: number = CATALOG_PAGE_SIZE,
): CatalogPage {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = requestedPage >= 1 && requestedPage <= pageCount ? Math.trunc(requestedPage) : 1;
  const heading = listingHeading(summary);
  const canonicalPath = listingPath(summary.place, summary.role, page) ?? summary.path;
  return {
    heading,
    documentTitle: listingTitle(heading, page, total),
    description: listingDescription(summary, heading, total),
    indexable: isIndexableListing(total, Boolean(summary.role)),
    listing: pageListingOf(summary),
    page,
    pageCount,
    total,
    entries,
    canonicalPath,
    ...(page > 1
      ? { previousPath: listingPath(summary.place, summary.role, page - 1) ?? summary.path }
      : {}),
    ...(page < pageCount
      ? { nextPath: listingPath(summary.place, summary.role, page + 1) ?? summary.path }
      : {}),
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'ItemList',
          name: heading,
          numberOfItems: entries.length,
          itemListElement: entries.map((entry, index) => ({
            '@type': 'ListItem',
            position: (page - 1) * pageSize + index + 1,
            url: `${SITE_ORIGIN}${entry.path}`,
            name: entry.title,
          })),
        },
        breadcrumbs({ name: heading, path: summary.path }),
      ],
    },
  };
}
