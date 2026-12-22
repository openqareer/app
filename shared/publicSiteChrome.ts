/**
 * B569: one source of truth for the public site's header, footer and plan
 * strip, from the approved mockup (`build.py`: NAV, header(), FOOTER, PLANBAR).
 * React (`PublicSiteChrome.tsx`) and the server-rendered pages (catalog,
 * salaries, interview questions) both render from these lists, and
 * `publicSiteChrome.test.ts` holds the two renderings to the same links.
 */
import { LEGAL_DOCS, legalPath } from './legalRegistry';
import { SITE_ORIGIN } from './siteOrigin';
import {
  openSiteLanguages,
  switchTarget,
  SITE_LANGUAGES,
  splitSitePath,
  siteLanguage,
  type SiteLanguage,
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

/**
 * B888: header order is the order of the landing blocks. Block links are
 * absolute (`/#how`) so they work from every public page;
 */
export const PUBLIC_NAV: readonly PublicNavItem[] = [
  { label: 'Как это работает', href: '/#how' },
  { id: 'vacancies', label: 'Вакансии', href: '/#vacancies' },
  { id: 'tools', label: 'Инструменты', href: '/#tools', list: 'tools' },
  { id: 'tariffs', label: 'Тарифы', href: '/#tariffs' },
  { id: 'faq', label: 'Вопросы', href: '/#faq' },
  { label: 'Скачать', href: '/#download', list: 'download' },
];

export const MENU_LABEL = 'Меню разделов';
export const MENU_ID = 'ps-menu';
export const BRAND_LABEL = 'OpenQareer — на главную';

/**
 * B574, B888: the arrow beside «Инструменты» opens this list; without JS the
 * word stays a link to /#tools. The list is drawn on opening (React) or by `oq-chrome-3.js`, which
 * repeats it — `publicSiteChrome.test.ts` keeps the two equal.
 */
export const PUBLIC_TOOLS: readonly ChromeLink[] = [
  { label: 'Каталог вакансий', href: '/vacancies' },
  { label: 'Калькулятор зарплаты на руки', href: '/tools/salary-calculator' },
  { label: 'Зарплаты по профессиям', href: '/salaries' },
  { label: 'Конструктор резюме', href: '/tools/resume' },
  { label: 'Вопросы на собеседовании', href: '/tools/interview-questions' },
  { label: 'В какую страну переехать', href: '/tools/relocation' },
];
/** Desktop dropdown and the phone menu group each get their own list id. */
export const TOOLS_MENU_IDS = { nav: 'ps-tooldrop-menu', menu: 'ps-menu-tools' } as const;
export const DOWNLOAD_MENU_IDS = { nav: 'ps-download-menu', menu: 'ps-menu-download' } as const;
export const DISCLOSURE_IDS = { tools: TOOLS_MENU_IDS, download: DOWNLOAD_MENU_IDS } as const;

export const DISCLOSURE_LABELS: Readonly<Record<PublicDisclosure, string>> = {
  tools: 'Список инструментов',
  download: 'Ссылки для скачивания',
};

/** B888: «Скачать» opens only links to the installers, no pages. */
export const PUBLIC_DOWNLOADS: readonly (ChromeLink & { readonly icon: 'windows' | 'apple' })[] = [
  { label: 'Для Windows', href: '/downloads/openqareer-windows.exe', icon: 'windows' },
  { label: 'Для Mac', href: '/downloads/openqareer-macos.dmg', icon: 'apple' },
];

// Phosphor «WindowsLogo» and «AppleLogo» (fill), the same glyphs the React header draws.
export const DOWNLOAD_ICON_PATHS = {
  windows:
    'M104,144v51.64a8,8,0,0,1-8,8,8.54,8.54,0,0,1-1.43-.13l-64-11.64A8,8,0,0,1,24,184V144a8,8,0,0,1,8-8H96A8,8,0,0,1,104,144Zm-2.87-89.78a8,8,0,0,0-6.56-1.73l-64,11.64A8,8,0,0,0,24,72v40a8,8,0,0,0,8,8H96a8,8,0,0,0,8-8V60.36A8,8,0,0,0,101.13,54.22ZM208,136H128a8,8,0,0,0-8,8v57.45a8,8,0,0,0,6.57,7.88l80,14.54A7.61,7.61,0,0,0,208,224a8,8,0,0,0,8-8V144A8,8,0,0,0,208,136Zm5.13-102.14a8,8,0,0,0-6.56-1.73l-80,14.55A8,8,0,0,0,120,54.55V112a8,8,0,0,0,8,8h80a8,8,0,0,0,8-8V40A8,8,0,0,0,213.13,33.86Z',
  apple:
    'M128.23,30A40,40,0,0,1,167,0h1a8,8,0,0,1,0,16h-1a24,24,0,0,0-23.24,18,8,8,0,1,1-15.5-4ZM223.3,169.59a8.07,8.07,0,0,0-2.8-3.4C203.53,154.53,200,134.64,200,120c0-17.67,13.47-33.06,21.5-40.67a8,8,0,0,0,0-11.62C208.82,55.74,187.82,48,168,48a72.23,72.23,0,0,0-40,12.13,71.56,71.56,0,0,0-90.71,9.09A74.63,74.63,0,0,0,16,123.4a127,127,0,0,0,40.14,89.73A39.8,39.8,0,0,0,83.59,224h87.68a39.84,39.84,0,0,0,29.12-12.57,125,125,0,0,0,17.82-24.6C225.23,174,224.33,172,223.3,169.59Z',
} as const;

export const FOOTER_ABOUT =
  'Вакансии с прямых досок компаний без дублей, резюме под каждую вакансию по вашим фактам, отклики и подготовка к офферу.';

/** Footer columns of mockup `FOOTER`; balanced links without dead or duplicate items. */
export const PUBLIC_FOOTER_COLUMNS: readonly ChromeColumn[] = [
  {
    title: 'Вакансии',
    links: [
      { label: 'Все вакансии', href: '/vacancies' },
      { label: 'Удалённая работа', href: '/vacancies/remote' },
      { label: 'Вакансии с релокацией', href: '/vacancies/relocation' },
      { label: 'Отчёты о рынке', href: '/reports' },
    ],
  },
  {
    title: 'Инструменты',
    links: [
      { label: 'Конструктор резюме', href: '/tools/resume' },
      { label: 'Вопросы на собеседовании', href: '/tools/interview-questions' },
      { label: 'Калькулятор зарплаты на руки', href: '/tools/salary-calculator' },
      { label: 'Зарплаты по профессиям', href: '/salaries' },
      { label: 'В какую страну переехать', href: '/tools/relocation' },
    ],
  },
  {
    title: 'Помощь',
    links: [
      { label: 'Блог', href: '/blog' },
      { label: 'Материалы для кандидата', href: '/guides' },
      { label: 'Тарифы', href: '/tariffs' },
      { label: 'Вопросы и ответы', href: '/faq' },
      { label: 'Поддержка', href: '/support' },
      { label: 'О проекте', href: '/about' },
      { label: 'Telegram-бот', href: 'https://t.me/openqareer_bot', external: true },
      { label: 'Приложение для Mac', href: '/downloads/openqareer-macos.dmg' },
      { label: 'Приложение для Windows', href: '/downloads/openqareer-windows.exe' },
    ],
  },
  {
    title: 'Документы',
    links: LEGAL_DOCS.map((doc) => ({ label: doc.navLabel, href: legalPath(doc.slug) })),
  },
];

export const PLAN_BAR = {
  strong: 'Free навсегда',
  rest: ' · резюме, должности и вакансии со всего рынка',
  label: 'Тарифы и что в них входит →',
  href: '/tariffs',
} as const;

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

/**
 * The arrow and the list are built by oq-chrome-3.js (it also copies the nav into the
 * phone menu): the page prints only the word, a link to its block. Keeps the HTML light.
 */
function splitHtml(item: PublicNavItem, current: boolean): string {
  return `<div class="ps-sl"><a ${attrs(item, current)}>${item.label}</a></div>`;
}

function navLinksHtml(current?: PublicSection): string {
  return PUBLIC_NAV.map((item) => {
    const isCurrent = item.id !== undefined && item.id === current;
    return item.list
      ? splitHtml(item, isCurrent)
      : `<a ${attrs(item, isCurrent)}>${item.label}</a>`;
  }).join('');
}

/**
 * Both pairs of header actions are printed; `oq-auth-2.js` marks a signed-in
 * visitor on `<html>` before the first paint and CSS shows one pair (B574);
 * an administrator sees «Администрирование» in place of «Открыть кабинет» (B575, B576).
 */
const HEADER_ACTIONS_HTML =
  '<a class="ps-btn is-cta ps-guest" href="/login">Войти</a>' +
  '<a class="ps-btn is-cta ps-member" href="/app">Открыть кабинет</a>' +
  '<a class="ps-btn is-cta ps-admin" href="/admin">Администрирование</a>';

/**
 * B874: переключатель на серверных (русских) страницах. Пока открыт один язык, его нет.
 * Ссылки печатаются один раз: в меню телефона их копирует `oq-lang-2.js`, он же
 * запоминает выбор и закрывает список по Escape.
 */
export function renderLanguageSwitcherHtml(
  languages: readonly SiteLanguage[] = SITE_LANGUAGES,
  path = '/vacancies',
): string {
  const open = openSiteLanguages(languages);
  if (open.length < 2) return '';
  const current = siteLanguage(splitSitePath(path).code, languages);
  const links = open
    .map(
      (language) =>
        // Пустой адрес — «эта же страница»: серверный слой не знает, где напечатана его шапка.
        `<a href="${language === current ? '' : switchTarget(path, language.code, languages)}"` +
        ` lang="${language.htmlLang}"` +
        `${language === current ? ' aria-current="true"' : ''}>${language.name}</a>`,
    )
    .join('');
  return (
    `<details class="ps-lang is-bar" data-label="${current.switcherLabel}">` +
    `<summary aria-label="${current.switcherLabel}: ${current.name}">` +
    `${current.name}</summary><div class="ps-lang-list">${links}</div></details>` +
    '<script src="/assets/oq-lang-2.js" defer></script>'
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

/** Server-side header; `brand` is the page's own logo anchor. */
export function renderChromeHeaderHtml(brand: string, current?: PublicSection): string {
  return (
    '<header class="ps-top"><div class="ps-wrap ps-top-row">' +
    brand +
    `<nav class="ps-nav is-sections" aria-label="Разделы">${navLinksHtml(current)}</nav>` +
    `<div class="ps-top-actions">${renderLanguageSwitcherHtml()}${HEADER_ACTIONS_HTML}` +
    `<button class="ps-menu-btn" type="button" aria-label="${MENU_LABEL}" aria-expanded="false" aria-controls="${MENU_ID}" data-ps-menu>${MENU_ICON}</button></div></div>` +
    // The phone menu opens only with oq-chrome-3.js, which copies the nav into
    // it: the links are printed once (vacancy pages keep to a 20 KB budget).
    `<nav class="ps-menu" id="${MENU_ID}" aria-label="Разделы" hidden>` +
    '<a class="ps-menu-login ps-guest" href="/login">Войти</a></nav></header>'
  );
}

export function renderPlanBarHtml(): string {
  return (
    '<aside class="ps-plan" aria-label="Тарифы"><div class="ps-wrap">' +
    `<span><b>${PLAN_BAR.strong}</b>${PLAN_BAR.rest}</span>` +
    `<a class="ps-plan-link" href="${PLAN_BAR.href}">${PLAN_BAR.label}</a></div></aside>`
  );
}

export function renderChromeFooterHtml(brand: string, year: number): string {
  const columns = PUBLIC_FOOTER_COLUMNS.map(
    (column) =>
      `<div class="ps-footer-group"><b>${column.title}</b>` +
      column.links.map((link) => `<a ${attrs(link, false)}>${link.label}</a>`).join('') +
      '</div>',
  ).join('');
  return (
    '<footer class="ps-footer"><div class="ps-wrap ps-footer-grid">' +
    `<div>${brand}<p class="ps-footer-about">${FOOTER_ABOUT}</p></div>${columns}` +
    `<div class="ps-footer-legal"><span>© ${year} OpenQareer</span>` +
    `<span>${SUPPORT_CONTACT}</span>` +
    '<button type="button" class="ps-footer-cookie" data-oq-consent-open="">Настройки cookie</button></div>' +
    '</div></footer>'
  );
}
