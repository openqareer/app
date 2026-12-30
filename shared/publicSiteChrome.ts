/**
 * B569: one source of truth for the public site's header, footer and plan
 * strip, from the approved mockup (`build.py`: NAV, header(), FOOTER, PLANBAR).
 * React (`PublicSiteChrome.tsx`) and the server-rendered pages (catalog,
 * salaries, interview questions) both render from these lists, and
 * `publicSiteChrome.test.ts` holds the two renderings to the same links.
 *
 * B874: подписи читаются при отрисовке через `t()`, поэтому списки одни на все языки. Ссылка
 * на чужом языке есть только тогда, когда там уже есть такая страница: `chromeHref`.
 */
import { authHrefFor } from './authLanguagePath';
import { interfaceLanguage, t } from './i18n/t';
import { LEGAL_DOCS, legalPath, type LegalDocSlug } from './legalRegistry';
import { SITE_ORIGIN } from './siteOrigin';
import {
  localizedPath,
  openSiteLanguages,
  siteCodeForHtmlLang,
  switchTarget,
  SITE_LANGUAGES,
  splitSitePath,
  siteLanguage,
  type SiteLanguage,
  type SiteLanguageCode,
} from './siteLanguages';

export type PublicSection = 'vacancies' | 'tools' | 'tariffs' | 'faq';

export interface ChromeLink {
  readonly label: string;
  readonly href: string;
  readonly external?: boolean;
}

export interface ChromeColumn {
  readonly title: string;
  readonly links: readonly ChromeLink[];
}

/** Lists a nav item can open beside its link (B888). */
export type PublicDisclosure = 'tools' | 'download';

export interface PublicNavItem extends ChromeLink {
  /** Section that gets `aria-current` while its own page is open. */
  readonly id?: PublicSection;
  /** The word leads to the block, a separate arrow beside it opens this list. */
  readonly list?: PublicDisclosure;
}

/** На сайте «Тарифы» и «Документы» названы иначе, чем в кабинете, поэтому у них свои ключи. */
const pricingLabel = (): string => t({ id: 'site.pricing', message: 'Тарифы' });
const legalColumnLabel = (): string => t({ id: 'site.legal', message: 'Документы' });

/** Подпись читается при обращении: на каком языке тогда отвечает `t()`, на том и она. */
function labelled<T extends object>(label: () => string, rest: T): T & { readonly label: string } {
  return {
    ...rest,
    get label() {
      return label();
    },
  };
}

/** Язык страницы, которая сейчас рисуется. */
export function pageSiteCode(): SiteLanguageCode {
  return siteCodeForHtmlLang(interfaceLanguage());
}

/** B921: при выключателе сервер помечает страницу; клиент не возвращает убранные ссылки. */
function foreignSwitchedOff(href: string, code: SiteLanguageCode): boolean {
  const removed = href === '/reports' || (href === '/salaries' && (code === 'es' || code === 'fr'));
  return (
    removed &&
    typeof document !== 'undefined' &&
    document.querySelector('meta[name="oq-foreign-off"]') !== null
  );
}

/**
 * Адрес ссылки шапки и подвала на языке страницы; `null` — на этом языке такой страницы или блока
 * ещё нет, и пункта не будет. Перевели страницу (`translatedPaths`, `homeBlocks`) — пункт появился.
 */
export function chromeHref(
  href: string,
  code: SiteLanguageCode = pageSiteCode(),
  languages: readonly SiteLanguage[] = SITE_LANGUAGES,
): string | null {
  if (code === 'ru') return href;
  if (foreignSwitchedOff(href, code)) return null;
  const language = siteLanguage(code, languages);
  if (href.startsWith('/#')) {
    const block = href.slice(2);
    // Блока на главной ещё нет, а страница есть (тарифы, вопросы): ведём на страницу.
    return language.homeBlocks.includes(block)
      ? `/${code}#${block}`
      : chromeHref(`/${block}`, code, languages);
  }
  // Установщики и кабинет на всех языках одни.
  if (href.startsWith('/downloads/') || href === '/app' || href === '/admin') return href;
  if (href === '/login' || href === '/signup') return authHrefFor(href, code);
  if (language.translatedPaths.includes(href) || language.articleSections.includes(href))
    return localizedPath(href, code);
  // Документы переведены только на английский.
  const english = siteLanguage('en', languages).translatedPaths.includes(href);
  return href.startsWith('/legal/') && english ? localizedPath(href, 'en') : null;
}

/** Ссылки списка, которые есть на языке страницы, с адресами этого языка. */
export function visibleLinks<T extends ChromeLink>(links: readonly T[]): T[] {
  return links.flatMap((link) => {
    // Внешняя ссылка (бот в Telegram) есть на любом языке.
    const href = link.external ? link.href : chromeHref(link.href);
    if (!href) return [];
    return href === link.href ? [link] : [{ ...link, label: link.label, href }];
  });
}

/** Главная на языке страницы: знак и название в шапке и подвале. */
export function chromeHomeHref(): string {
  return localizedPath('/', pageSiteCode());
}

/**
 * B888: header order is the order of the landing blocks. Block links are
 * absolute (`/#how`) so they work from every public page;
 */
export const PUBLIC_NAV: readonly PublicNavItem[] = [
  labelled(() => t('Как это работает'), { href: '/#how' }),
  labelled(() => t('Вакансии'), { id: 'vacancies' as const, href: '/#vacancies' }),
  labelled(() => t('Инструменты'), {
    id: 'tools' as const,
    href: '/#tools',
    list: 'tools' as const,
  }),
  labelled(pricingLabel, { id: 'tariffs' as const, href: '/#tariffs' }),
  // Свой ключ: на страницах вакансий «Вопросы» — подпись раздела и переводится иначе.
  labelled(() => t({ id: 'site.faq', message: 'Вопросы' }), { id: 'faq' as const, href: '/#faq' }),
  labelled(() => t('Скачать'), { href: '/#download', list: 'download' as const }),
];

export const menuLabel = (): string => t('Меню разделов');
export const MENU_ID = 'ps-menu';
export const brandLabel = (): string => t('OpenQareer — на главную');
export const sectionsLabel = (): string => t('Разделы');
export const cookieSettingsLabel = (): string => t('Настройки cookie');
export const planBarLabel = pricingLabel;
export const headerActionLabels = {
  get signIn() {
    return t('Войти');
  },
  get workspace() {
    return t('Открыть кабинет');
  },
  get admin() {
    return t('Администрирование');
  },
};

/**
 * B574, B888: the arrow beside «Инструменты» opens this list; without JS the
 * word stays a link to /#tools. The list is drawn on opening (React) or by `oq-chrome-4.js`, which
 * repeats it — `publicSiteChrome.test.ts` keeps the two equal.
 */
export const PUBLIC_TOOLS: readonly ChromeLink[] = [
  labelled(() => t('Каталог вакансий'), { href: '/vacancies' }),
  labelled(() => t('Калькулятор зарплаты на руки'), { href: '/tools/salary-calculator' }),
  labelled(() => t('Зарплаты по профессиям'), { href: '/salaries' }),
  labelled(() => t('Конструктор резюме'), { href: '/tools/resume' }),
  labelled(() => t('Вопросы на собеседовании'), { href: '/tools/interview-questions' }),
  labelled(() => t('В какую страну переехать'), { href: '/tools/relocation' }),
];
/** Desktop dropdown and the phone menu group each get their own list id. */
export const TOOLS_MENU_IDS = { nav: 'ps-tooldrop-menu', menu: 'ps-menu-tools' } as const;
export const DOWNLOAD_MENU_IDS = { nav: 'ps-download-menu', menu: 'ps-menu-download' } as const;
export const DISCLOSURE_IDS = { tools: TOOLS_MENU_IDS, download: DOWNLOAD_MENU_IDS } as const;

export const DISCLOSURE_LABELS: Readonly<Record<PublicDisclosure, string>> = {
  get tools() {
    return t('Список инструментов');
  },
  get download() {
    return t('Ссылки для скачивания');
  },
};

/** B888: «Скачать» opens only links to the installers, no pages. */
export const PUBLIC_DOWNLOADS: readonly (ChromeLink & { readonly icon: 'windows' | 'apple' })[] = [
  labelled(() => t('Для Windows'), {
    href: '/downloads/openqareer-windows.exe',
    icon: 'windows' as const,
  }),
  labelled(() => t('Для Mac'), {
    href: '/downloads/openqareer-macos.dmg',
    icon: 'apple' as const,
  }),
];

// Phosphor «WindowsLogo» and «AppleLogo» (fill), the same glyphs the React header draws.
export const DOWNLOAD_ICON_PATHS = {
  windows:
    'M104,144v51.64a8,8,0,0,1-8,8,8.54,8.54,0,0,1-1.43-.13l-64-11.64A8,8,0,0,1,24,184V144a8,8,0,0,1,8-8H96A8,8,0,0,1,104,144Zm-2.87-89.78a8,8,0,0,0-6.56-1.73l-64,11.64A8,8,0,0,0,24,72v40a8,8,0,0,0,8,8H96a8,8,0,0,0,8-8V60.36A8,8,0,0,0,101.13,54.22ZM208,136H128a8,8,0,0,0-8,8v57.45a8,8,0,0,0,6.57,7.88l80,14.54A7.61,7.61,0,0,0,208,224a8,8,0,0,0,8-8V144A8,8,0,0,0,208,136Zm5.13-102.14a8,8,0,0,0-6.56-1.73l-80,14.55A8,8,0,0,0,120,54.55V112a8,8,0,0,0,8,8h80a8,8,0,0,0,8-8V40A8,8,0,0,0,213.13,33.86Z',
  apple:
    'M128.23,30A40,40,0,0,1,167,0h1a8,8,0,0,1,0,16h-1a24,24,0,0,0-23.24,18,8,8,0,1,1-15.5-4ZM223.3,169.59a8.07,8.07,0,0,0-2.8-3.4C203.53,154.53,200,134.64,200,120c0-17.67,13.47-33.06,21.5-40.67a8,8,0,0,0,0-11.62C208.82,55.74,187.82,48,168,48a72.23,72.23,0,0,0-40,12.13,71.56,71.56,0,0,0-90.71,9.09A74.63,74.63,0,0,0,16,123.4a127,127,0,0,0,40.14,89.73A39.8,39.8,0,0,0,83.59,224h87.68a39.84,39.84,0,0,0,29.12-12.57,125,125,0,0,0,17.82-24.6C225.23,174,224.33,172,223.3,169.59Z',
} as const;

export const footerAbout = (): string =>
  t(
    'Вакансии с прямых досок компаний без дублей, резюме под каждую вакансию по вашим фактам, отклики и подготовка к офферу.',
  );

const LEGAL_LABELS: Readonly<Record<LegalDocSlug, () => string>> = {
  terms: () => t('Соглашение'),
  privacy: () => t('Персональные данные'),
  consent: () => t('Согласие'),
  disclaimer: () => t('Дисклеймер'),
};

function column(title: () => string, links: readonly ChromeLink[]): ChromeColumn {
  return {
    links,
    get title() {
      return title();
    },
  };
}

/** Footer columns of mockup `FOOTER`; balanced links without dead or duplicate items. */
export const PUBLIC_FOOTER_COLUMNS: readonly ChromeColumn[] = [
  column(
    () => t('Вакансии'),
    [
      labelled(() => t('Все вакансии'), { href: '/vacancies' }),
      labelled(() => t('Удалённая работа'), { href: '/vacancies/remote' }),
      labelled(() => t('Вакансии с релокацией'), { href: '/vacancies/relocation' }),
      labelled(() => t('Отчёты о рынке'), { href: '/reports' }),
    ],
  ),
  column(
    () => t('Инструменты'),
    [
      labelled(() => t('Конструктор резюме'), { href: '/tools/resume' }),
      labelled(() => t('Вопросы на собеседовании'), { href: '/tools/interview-questions' }),
      labelled(() => t('Калькулятор зарплаты на руки'), { href: '/tools/salary-calculator' }),
      labelled(() => t('Зарплаты по профессиям'), { href: '/salaries' }),
      labelled(() => t('В какую страну переехать'), { href: '/tools/relocation' }),
    ],
  ),
  column(
    () => t('Помощь'),
    [
      labelled(() => t('Блог'), { href: '/blog' }),
      labelled(() => t('Материалы для кандидата'), { href: '/guides' }),
      labelled(pricingLabel, { href: '/tariffs' }),
      labelled(() => t('Вопросы и ответы'), { href: '/faq' }),
      labelled(() => t('Поддержка'), { href: '/support' }),
      labelled(() => t('О проекте'), { href: '/about' }),
      labelled(() => t('Telegram-бот'), {
        href: 'https://t.me/openqareer_bot',
        external: true,
      }),
      labelled(() => t('Приложение для Mac'), { href: '/downloads/openqareer-macos.dmg' }),
      labelled(() => t('Приложение для Windows'), {
        href: '/downloads/openqareer-windows.exe',
      }),
    ],
  ),
  column(
    legalColumnLabel,
    LEGAL_DOCS.map((doc) => labelled(LEGAL_LABELS[doc.slug], { href: legalPath(doc.slug) })),
  ),
];

export const PLAN_BAR = {
  get strong() {
    return t('Free навсегда');
  },
  get rest() {
    return ` · ${t('резюме, должности и вакансии со всего рынка')}`;
  },
  get label() {
    return t('Тарифы и что в них входит →');
  },
  href: '/tariffs',
};

export const SUPPORT_CONTACT = 'support@openqareer.com';

/** Page prefix each nav section owns, for `aria-current`. */
const SECTION_PAGES: Readonly<Record<PublicSection, RegExp>> = {
  vacancies: /^\/vacancies(\/|$)/u,
  tools: /^\/(tools|salaries)(\/|$)/u,
  tariffs: /^\/tariffs(\/|$)/u,
  faq: /^\/faq(\/|$)/u,
};

/** The nav section a public path belongs to, for `aria-current`. */
export function sectionForPath(path: string): PublicSection | undefined {
  const clean = path.split(/[?#]/u)[0] ?? '';
  return (Object.keys(SECTION_PAGES) as PublicSection[]).find((id) =>
    SECTION_PAGES[id].test(clean),
  );
}

/** The «Free навсегда» strip sits above the footer on tool, salary and vacancy pages. */
export function showsPlanBar(path: string): boolean {
  return /^\/(tools|salaries|vacancies)(\/|$)/u.test(path.split(/[?#]/u)[0] ?? '');
}

// Phosphor «List» (regular), the same glyph the React header draws.
const MENU_ICON =
  '<svg width="22" height="22" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">' +
  '<path d="M224 128a8 8 0 0 1-8 8H40a8 8 0 0 1 0-16h176a8 8 0 0 1 8 8ZM40 72h176a8 8 0 0 0 0-16H40a8 8 0 0 0 0 16Zm176 112H40a8 8 0 0 0 0 16h176a8 8 0 0 0 0-16Z"/></svg>';

function attrs(link: ChromeLink, current: boolean): string {
  return `href="${link.href}"${link.external ? ' rel="noopener"' : ''}${current ? ' aria-current="page"' : ''}`;
}

const escapeHtml = (text: string): string =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

const plainLink = (link: ChromeLink, current = false): string =>
  `<a ${attrs(link, current)}>${escapeHtml(link.label)}</a>`;

/** Ссылки списка рядом со словом меню: инструменты, которые есть на языке, или установщики. */
function listLinksHtml(list: PublicDisclosure): string {
  if (list === 'tools')
    return visibleLinks(PUBLIC_TOOLS)
      .map((link) => plainLink(link))
      .join('');
  return PUBLIC_DOWNLOADS.map(
    (item) =>
      `<a href="${item.href}"><svg width="18" height="18" viewBox="0 0 256 256" fill="currentColor"` +
      ` aria-hidden="true"><path d="${DOWNLOAD_ICON_PATHS[item.icon]}"/></svg>${escapeHtml(item.label)}</a>`,
  ).join('');
}

/**
 * Стрелка и список на других языках печатаются сервером: `oq-chrome-4.js` собирает их сам только
 * с русскими подписями и готовые не трогает.
 */
function printedSplitHtml(item: PublicNavItem, current: boolean, where: 'nav' | 'menu'): string {
  const list = item.list!;
  const links = listLinksHtml(list);
  if (!links) return plainLink(item, current);
  const id = DISCLOSURE_IDS[list][where];
  return (
    `<div class="ps-sl">${plainLink(item, current)}<button type="button" class="ps-sl-caret"` +
    ` aria-expanded="false" aria-label="${escapeHtml(DISCLOSURE_LABELS[list])}" aria-controls="${id}"` +
    ` data-ps-disclosure=""></button><div class="ps-sl-list${list === 'download' ? ' is-short' : ''}"` +
    ` id="${id}" hidden>${links}</div></div>`
  );
}

function navLinksHtml(current: PublicSection | undefined, where: 'nav' | 'menu'): string {
  const russian = pageSiteCode() === 'ru';
  return visibleLinks(PUBLIC_NAV)
    .map((item) => {
      const isCurrent = item.id !== undefined && item.id === current;
      if (!item.list) return plainLink(item, isCurrent);
      // The arrow and the list are built by oq-chrome-4.js (it also copies the nav into the
      // phone menu): a Russian page prints only the word, a link to its block, to keep HTML light.
      return russian
        ? `<div class="ps-sl">${plainLink(item, isCurrent)}</div>`
        : printedSplitHtml(item, isCurrent, where);
    })
    .join('');
}

/**
 * Both pairs of header actions are printed; `oq-auth-2.js` marks a signed-in
 * visitor on `<html>` before the first paint and CSS shows one pair (B574);
 * an administrator sees «Администрирование» in place of «Открыть кабинет» (B575, B576).
 */
function headerActionsHtml(): string {
  return (
    `<a class="ps-btn is-cta ps-guest" href="${chromeHref('/login')}">${escapeHtml(headerActionLabels.signIn)}</a>` +
    `<a class="ps-btn is-cta ps-member" href="/app">${escapeHtml(headerActionLabels.workspace)}</a>` +
    `<a class="ps-btn is-cta ps-admin" href="/admin">${escapeHtml(headerActionLabels.admin)}</a>`
  );
}

/** Пары самой страницы по `html lang`: куда переключатель уводит с неё. */
export type LanguagePairs = Readonly<Partial<Record<string, string>>>;

/**
 * Phosphor «Globe» из своего файла: тот же значок на всех страницах, а документы вакансий держат
 * бюджет веса HTML, поэтому контур в них не печатается.
 */
export const GLOBE_ICON_HREF = '/assets/oq-globe-1.svg#globe';
const GLOBE_ICON = `<svg width="18" height="18" aria-hidden="true"><use href="${GLOBE_ICON_HREF}"/></svg>`;

/** Код на кнопке телефона: «EN», «PT». */
export function languageButtonCode(language: SiteLanguage): string {
  return language.code.slice(0, 2).toUpperCase();
}

/**
 * B874: переключатель на серверных страницах. Пока открыт один язык, его нет. Кнопка стоит в шапке
 * на любой ширине: с названием языка, на телефоне — с кодом (`siteLanguage.css`). Выбор запоминает
 * и закрывает список по Escape `oq-lang-3.js`.
 */
export function renderLanguageSwitcherHtml(
  languages: readonly SiteLanguage[] = SITE_LANGUAGES,
  path = '/vacancies',
  pairs: LanguagePairs = {},
): string {
  const open = openSiteLanguages(languages);
  if (open.length < 2) return '';
  const prefix = splitSitePath(path).code;
  const current = siteLanguage(prefix === 'ru' ? pageSiteCode() : prefix, languages);
  const links = open
    .map(
      (language) =>
        // Пустой адрес — «эта же страница»: серверный слой не знает, где напечатана его шапка.
        `<a href="${
          language === current
            ? ''
            : (pairs[language.htmlLang] ?? switchTarget(path, language.code, languages))
        }"` +
        ` lang="${language.htmlLang}"` +
        `${language === current ? ' aria-current="true"' : ''}>${language.name}</a>`,
    )
    .join('');
  return (
    '<details class="ps-lang is-bar">' +
    `<summary aria-label="${current.switcherLabel}: ${current.name}">${GLOBE_ICON}` +
    `<span class="ps-lang-name">${current.name}</span>` +
    // `hidden` держит код скрытым, пока не загрузились стили переключателя.
    `<span class="ps-lang-code" hidden>${languageButtonCode(current)}</span>` +
    `</summary><div class="ps-lang-list">${links}</div></details>` +
    '<script src="/assets/oq-lang-3.js" defer></script>'
  );
}

/**
 * B874: меню языков серверной страницы ведёт на пару самой страницы. Адреса берутся
 * из `hreflang` документа; у языка без пары остаётся его главная.
 */
export function pointSwitcherAtPairs(document: string): string {
  const pairs = new Map(
    [...document.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/gu)].map(
      (match) => [match[1]!, match[2]!.replace(SITE_ORIGIN, '') || '/'],
    ),
  );
  return document.replace(/<div class="ps-lang-list">.*?<\/div>/gu, (list) =>
    list.replace(/<a href="[^"]*" lang="([^"]+)"/gu, (link, lang: string) => {
      const path = pairs.get(lang);
      return path ? `<a href="${path}" lang="${lang}"` : link;
    }),
  );
}

/**
 * Server-side header; `brand` is the page's own logo anchor. `page` — русский или языковой адрес
 * страницы и её пары: по ним переключатель ведёт на эту же страницу.
 */
export function renderChromeHeaderHtml(
  brand: string,
  current?: PublicSection,
  page: { readonly path?: string; readonly pairs?: LanguagePairs } = {},
): string {
  const sections = escapeHtml(sectionsLabel());
  // Меню телефона копирует ссылки шапки скриптом; со списками на другом языке копия повторила бы
  // их id, поэтому такое меню печатается целиком.
  const menuCopy = pageSiteCode() === 'ru' ? '' : navLinksHtml(current, 'menu');
  const printedMenu = menuCopy.includes('class="ps-sl"') ? menuCopy : '';
  return (
    '<header class="ps-top"><div class="ps-wrap ps-top-row">' +
    brand +
    `<nav class="ps-nav is-sections" aria-label="${sections}">${navLinksHtml(current, 'nav')}</nav>` +
    `<div class="ps-top-actions">${renderLanguageSwitcherHtml(SITE_LANGUAGES, page.path, page.pairs)}${headerActionsHtml()}` +
    `<button class="ps-menu-btn" type="button" aria-label="${escapeHtml(menuLabel())}" aria-expanded="false" aria-controls="${MENU_ID}" data-ps-menu>${MENU_ICON}</button></div></div>` +
    // The phone menu opens only with oq-chrome-4.js, which copies the nav into
    // it: the links are printed once (vacancy pages keep to a 20 KB budget).
    `<nav class="ps-menu" id="${MENU_ID}" aria-label="${sections}" hidden>` +
    printedMenu +
    `<a class="ps-menu-login ps-guest" href="${chromeHref('/login')}">${escapeHtml(headerActionLabels.signIn)}</a></nav></header>`
  );
}

export function renderPlanBarHtml(): string {
  const href = chromeHref(PLAN_BAR.href);
  return (
    `<aside class="ps-plan" aria-label="${escapeHtml(pricingLabel())}"><div class="ps-wrap">` +
    `<span><b>${escapeHtml(PLAN_BAR.strong)}</b>${escapeHtml(PLAN_BAR.rest)}</span>` +
    (href ? `<a class="ps-plan-link" href="${href}">${escapeHtml(PLAN_BAR.label)}</a>` : '') +
    '</div></aside>'
  );
}

export function renderChromeFooterHtml(brand: string, year: number): string {
  const columns = PUBLIC_FOOTER_COLUMNS.map((column) => ({
    title: column.title,
    links: visibleLinks(column.links),
  }))
    .filter((column) => column.links.length > 0)
    .map(
      (column) =>
        `<div class="ps-footer-group"><b>${escapeHtml(column.title)}</b>` +
        column.links.map((link) => plainLink(link)).join('') +
        '</div>',
    )
    .join('');
  return (
    '<footer class="ps-footer"><div class="ps-wrap ps-footer-grid">' +
    `<div>${brand}<p class="ps-footer-about">${escapeHtml(footerAbout())}</p></div>${columns}` +
    `<div class="ps-footer-legal"><span>© ${year} OpenQareer</span>` +
    `<span>${SUPPORT_CONTACT}</span>` +
    `<button type="button" class="ps-footer-cookie" data-oq-consent-open="">${escapeHtml(cookieSettingsLabel())}</button></div>` +
    '</div></footer>'
  );
}
