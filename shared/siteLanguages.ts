/**
 * B874: языки публичного сайта. Русские адреса стоят без префикса и не меняются,
 * остальные языки живут под `/<prefix>`.
 *
 * Открыть язык — одна настройка: `open`. Он открывается, когда переведены сайт и
 * вход; кабинет выпускается отдельно (решение владельца 22.12). Пока `open: false`,
 * переведённые страницы отдаются с `noindex` и не попадают в переключатель,
 * hreflang и карту сайта.
 */
import { acceptedInterfaceLanguage, type InterfaceLanguage } from './i18n/language';

export type SiteLanguageCode = 'ru' | 'en' | 'de' | 'es' | 'pt-br' | 'fr';

export interface SiteLanguageSuggestion {
  readonly text: string;
  readonly action: string;
  readonly dismiss: string;
}

export interface SiteLanguage {
  /** Префикс адреса без косой черты; у русского он в адрес не входит. */
  readonly code: SiteLanguageCode;
  /** `html lang` и `hreflang`. */
  readonly htmlLang: string;
  /** Название языка на нём самом. */
  readonly name: string;
  /** Подпись переключателя на этом языке. */
  readonly switcherLabel: string;
  readonly open: boolean;
  /** Русские адреса страниц, у которых есть перевод; у русского — все локализуемые. */
  readonly translatedPaths: readonly string[];
  /** Блоки главной (якоря `/#how`), которые уже есть на этом языке: по ним строится меню. */
  readonly homeBlocks: readonly string[];
  /** Разделы статей на этом языке. */
  readonly articleSections: readonly string[];
  readonly suggestion?: SiteLanguageSuggestion;
}

/** Страницы, которые переводятся. Каталог, зарплаты и инструменты остаются русскими. */
export const LOCALIZABLE_PATHS: readonly string[] = [
  '/',
  '/tariffs',
  '/login',
  '/signup',
  '/faq',
  '/support',
  '/about',
  '/tools/interview-questions',
  '/tools/salary-calculator',
  '/tools/resume',
  '/tools/relocation',
  '/legal/terms',
  '/legal/privacy',
  '/legal/consent',
  '/legal/disclaimer',
];

/**
 * B918: корень каталога вакансий. Страница серверная (пререндера нет), русский адрес прежний,
 * поэтому в `LOCALIZABLE_PATHS` его нет: hreflang связывает только языковые корни.
 */
export const CATALOG_ROOT_PATH = '/vacancies';

/** Списки каталога из меню и подвала: на других языках открываются, но в поиск не идут. */
export const CATALOG_LIST_PATHS: readonly string[] = ['/vacancies/remote', '/vacancies/relocation'];

/** Вход и регистрация переводятся, но в поиске не участвуют ни на одном языке. */
export const NOINDEX_PATHS: readonly string[] = ['/login', '/signup'];

export const SOURCE_SITE_LANGUAGE: SiteLanguageCode = 'ru';

/**
 * B874: эти страницы на других языках рисует само приложение, как на русском; пререндер у них
 * готов, и без словаря приложение его не перерисовывает.
 */
export const APP_RENDERED_PATHS: readonly string[] = [
  '/',
  '/tariffs',
  '/faq',
  '/support',
  '/about',
];

/** B874: главная на всех языках — одна страница, блоки у неё одни. */
const HOME_BLOCKS: readonly string[] = ['how', 'vacancies', 'tools', 'tariffs', 'faq', 'download'];

const LANGUAGE_PAGES: readonly SiteLanguage[] = [
  {
    code: 'ru',
    htmlLang: 'ru',
    name: 'Русский',
    switcherLabel: 'Язык',
    open: true,
    translatedPaths: LOCALIZABLE_PATHS,
    homeBlocks: HOME_BLOCKS,
    articleSections: ['/blog', '/guides'],
  },
  {
    code: 'en',
    htmlLang: 'en',
    name: 'English',
    switcherLabel: 'Language',
    open: true,
    translatedPaths: [
      '/',
      '/tariffs',
      '/faq',
      '/support',
      '/about',
      '/tools/interview-questions',
      '/tools/salary-calculator',
      '/tools/resume',
      '/tools/relocation',
      '/legal/terms',
      '/legal/privacy',
      '/legal/consent',
      '/legal/disclaimer',
    ],
    homeBlocks: HOME_BLOCKS,
    articleSections: ['/blog', '/guides'],
    suggestion: {
      text: 'This site is also available in English.',
      action: 'View in English',
      dismiss: 'Close',
    },
  },
  {
    code: 'de',
    htmlLang: 'de',
    name: 'Deutsch',
    switcherLabel: 'Sprache',
    open: true,
    translatedPaths: [
      '/',
      '/tariffs',
      '/faq',
      '/support',
      '/about',
      '/tools/interview-questions',
      '/tools/salary-calculator',
      '/tools/resume',
      '/tools/relocation',
    ],
    homeBlocks: HOME_BLOCKS,
    articleSections: ['/blog', '/guides'],
    suggestion: {
      text: 'Diese Website gibt es auch auf Deutsch.',
      action: 'Auf Deutsch ansehen',
      dismiss: 'Schließen',
    },
  },
  {
    code: 'es',
    htmlLang: 'es',
    name: 'Español',
    switcherLabel: 'Idioma',
    open: true,
    translatedPaths: [
      '/',
      '/tariffs',
      '/faq',
      '/support',
      '/about',
      '/tools/interview-questions',
      '/tools/salary-calculator',
      '/tools/resume',
      '/tools/relocation',
    ],
    homeBlocks: HOME_BLOCKS,
    articleSections: ['/blog', '/guides'],
    suggestion: {
      text: 'Este sitio también está disponible en español.',
      action: 'Ver en español',
      dismiss: 'Cerrar',
    },
  },
  {
    code: 'pt-br',
    htmlLang: 'pt-BR',
    name: 'Português (Brasil)',
    switcherLabel: 'Idioma',
    open: true,
    translatedPaths: [
      '/',
      '/tariffs',
      '/faq',
      '/support',
      '/about',
      '/tools/interview-questions',
      '/tools/salary-calculator',
      '/tools/resume',
      '/tools/relocation',
    ],
    homeBlocks: HOME_BLOCKS,
    articleSections: ['/blog', '/guides'],
    suggestion: {
      text: 'Este site também está disponível em português.',
      action: 'Ver em português',
      dismiss: 'Fechar',
    },
  },
  {
    code: 'fr',
    htmlLang: 'fr',
    name: 'Français',
    switcherLabel: 'Langue',
    open: true,
    translatedPaths: [
      '/',
      '/tariffs',
      '/faq',
      '/support',
      '/about',
      '/tools/interview-questions',
      '/tools/salary-calculator',
      '/tools/resume',
      '/tools/relocation',
    ],
    homeBlocks: HOME_BLOCKS,
    articleSections: ['/blog', '/guides'],
    suggestion: {
      text: 'Ce site est aussi disponible en français.',
      action: 'Voir en français',
      dismiss: 'Fermer',
    },
  },
];

/**
 * B918: каталог есть на каждом открытом языке, и его адреса стоят сразу после главной.
 * Добавляются здесь, а не в каждом списке: соседние задачи правят те же строки списков.
 */
function withCatalog(language: SiteLanguage): SiteLanguage {
  if (language.code === SOURCE_SITE_LANGUAGE || !language.open) return language;
  const [home = '/', ...rest] = language.translatedPaths;
  return {
    ...language,
    translatedPaths: [home, CATALOG_ROOT_PATH, ...CATALOG_LIST_PATHS, ...rest],
  };
}

/**
 * B921: раздел зарплат есть там, где есть цифры рынка (у pt-BR их нет). В `LOCALIZABLE_PATHS`
 * его нет: в поиск, карту сайта и hreflang он не идёт.
 */
export const SALARY_ROOT_PATH = '/salaries';
const REPORT_ROOT_PATH = '/reports';
const SALARY_PAGE_LANGUAGES: readonly SiteLanguageCode[] = ['en', 'de', 'es', 'fr'];

function withSalaries(language: SiteLanguage): SiteLanguage {
  if (!SALARY_PAGE_LANGUAGES.includes(language.code) || !language.open) return language;
  return { ...language, translatedPaths: [...language.translatedPaths, SALARY_ROOT_PATH] };
}

/** B921: отчёт о рынке есть на всех открытых языках; как и зарплаты, вне поиска. */
function withReports(language: SiteLanguage): SiteLanguage {
  if (language.code === SOURCE_SITE_LANGUAGE || !language.open) return language;
  return { ...language, translatedPaths: [...language.translatedPaths, REPORT_ROOT_PATH] };
}

export const SITE_LANGUAGES: readonly SiteLanguage[] = LANGUAGE_PAGES.map(withCatalog)
  .map(withSalaries)
  .map(withReports);

export function siteLanguage(
  code: SiteLanguageCode,
  languages: readonly SiteLanguage[] = SITE_LANGUAGES,
): SiteLanguage {
  return languages.find((language) => language.code === code)!;
}

export function openSiteLanguages(
  languages: readonly SiteLanguage[] = SITE_LANGUAGES,
): readonly SiteLanguage[] {
  return languages.filter((language) => language.open);
}

const trimSlash = (path: string): string => path.replace(/\/+$/u, '') || '/';

export function splitSitePath(pathname: string): { code: SiteLanguageCode; path: string } {
  const clean = trimSlash(pathname.split(/[?#]/u)[0] ?? '/');
  const [, head = '', ...rest] = clean.split('/');
  const language = SITE_LANGUAGES.find(
    (item) => item.code !== SOURCE_SITE_LANGUAGE && item.code === head,
  );
  if (!language) return { code: SOURCE_SITE_LANGUAGE, path: clean };
  return { code: language.code, path: `/${rest.join('/')}` };
}

/** Префикс адреса по `html lang` (`pt-BR` → `pt-br`); чужой язык считается русским. */
export function siteCodeForHtmlLang(htmlLang: string): SiteLanguageCode {
  return SITE_LANGUAGES.find((language) => language.htmlLang === htmlLang)?.code ?? 'ru';
}

/**
 * Страница приложения под префиксом языка: маршрутизатор работает с русским адресом, язык держит
 * префикс. Без префикса адрес остаётся таким, каким пришёл.
 */
export function splitAppPath(pathname: string): { code: SiteLanguageCode; path: string } {
  const split = splitSitePath(pathname);
  return split.code === SOURCE_SITE_LANGUAGE ? { code: split.code, path: pathname } : split;
}

/** `path` — русский адрес страницы. */
export function localizedPath(path: string, code: SiteLanguageCode): string {
  if (code === SOURCE_SITE_LANGUAGE) return path;
  return path === '/' ? `/${code}` : `/${code}${path}`;
}

/**
 * Та же страница на другом языке, а если перевода нет — главная этого языка. Пункт языка самой
 * страницы всегда оставляет на ней: пара ему не нужна.
 */
export function switchTarget(
  pathname: string,
  code: SiteLanguageCode,
  languages: readonly SiteLanguage[] = SITE_LANGUAGES,
): string {
  const current = splitSitePath(pathname);
  if (current.code === code) return localizedPath(current.path, code);
  const { path } = current;
  // B918: русский каталог есть, хотя в `translatedPaths` русского его нет.
  const has =
    (code === SOURCE_SITE_LANGUAGE &&
      (path === CATALOG_ROOT_PATH || CATALOG_LIST_PATHS.includes(path))) ||
    siteLanguage(code, languages).translatedPaths.includes(path);
  return localizedPath(has ? path : '/', code);
}

/**
 * Кука явного выбора переключателем: она на `/` сильнее языка браузера. Кука `oq_lang` для этого
 * не годится — её ставит и простое посещение страницы входа на другом языке.
 */
export const SITE_CHOICE_COOKIE = 'oq_site_lang';

/** Кому из чужих языков достаётся посетитель, чьих языков у сайта нет (решение владельца 22.12). */
const FALLBACK_HOME: SiteLanguageCode = 'en';

/**
 * Куда уйти с `/`: выбор человека; без него — никуда, если в `Accept-Language` есть русский, иначе
 * первый из наших языков там, затем английский. `null` — остаться на русской: так выходит по выбору
 * и по списку, а ещё когда заголовка нет (так ходят поисковые роботы). Страна и IP не участвуют.
 */
export function homeRedirectPath(
  chosen: string | undefined,
  acceptLanguage: string | undefined,
  languages: readonly SiteLanguage[] = SITE_LANGUAGES,
): string | null {
  const open = openSiteLanguages(languages);
  const byChoice = open.find((language) => language.htmlLang === chosen);
  // Русский в любом месте списка: система на английском, а читает человек по-русски (22.12).
  if (!byChoice && acceptedInterfaceLanguage(acceptLanguage, ['ru'])) return null;
  const picked = byChoice ?? preferredLanguage(acceptLanguage, open);
  if (!picked || picked.code === SOURCE_SITE_LANGUAGE) return null;
  return localizedPath('/', picked.code);
}

function preferredLanguage(
  acceptLanguage: string | undefined,
  open: readonly SiteLanguage[],
): SiteLanguage | undefined {
  // `*` — не язык: заголовок из одной звёздочки ничего о человеке не говорит.
  if (!acceptLanguage || !/[a-z]/iu.test(acceptLanguage)) return undefined;
  const match = acceptedInterfaceLanguage(
    acceptLanguage,
    open.map((language) => language.htmlLang as InterfaceLanguage),
  );
  return open.find((language) => language.htmlLang === (match ?? FALLBACK_HOME));
}

/** `/ru/...` → тот же адрес без префикса; `null`, когда префикса `/ru` нет. */
export function russianAliasTarget(url: string): string | null {
  const [path = '', ...query] = url.split('?');
  // Все повторы разом и с любыми косыми чертами: иначе проба снимала бы их по одному за заход.
  const rest = /^(?:[/\\]+ru)+(?=[/\\]|$)(.*)$/u.exec(path)?.[1];
  // Наши адреса — печатный ASCII. Таб и перевод строки браузер выбрасывает, и «/\t/x» стал бы чужим узлом.
  if (rest === undefined || !/^[\x21-\x7e]*$/u.test(rest)) return null;
  // Один ведущий слэш: `//host` браузер прочтёт как адрес чужого сайта.
  const target = `/${rest.replace(/^[/\\]+/u, '')}`;
  return query.length > 0 ? `${target}?${query.join('?')}` : target;
}

export interface AlternateLink {
  readonly hreflang: string;
  readonly path: string;
}

const outOfSearch = (path: string): boolean =>
  NOINDEX_PATHS.includes(path) ||
  CATALOG_LIST_PATHS.includes(path) ||
  path === SALARY_ROOT_PATH ||
  path === REPORT_ROOT_PATH;

/** Взаимные hreflang открытых языков; пусто, пока у страницы нет пары. */
export function alternateLinks(
  path: string,
  languages: readonly SiteLanguage[] = SITE_LANGUAGES,
): readonly AlternateLink[] {
  if (outOfSearch(path)) return [];
  const paired = openSiteLanguages(languages).filter((language) =>
    language.translatedPaths.includes(path),
  );
  if (paired.length < 2) return [];
  const fallback = paired.find((language) => language.code === 'en') ?? paired[0]!;
  return [
    ...paired.map((language) => ({
      hreflang: language.htmlLang,
      path: localizedPath(path, language.code),
    })),
    { hreflang: 'x-default', path: localizedPath(path, fallback.code) },
  ];
}

/**
 * Язык, который стоит предложить по настройкам браузера: первый открытый из списка.
 * Если раньше в списке стоит язык самой страницы, предлагать нечего.
 */
export function suggestedLanguage(
  browserLanguages: readonly string[],
  current: SiteLanguageCode,
  languages: readonly SiteLanguage[] = SITE_LANGUAGES,
): SiteLanguage | null {
  const open = openSiteLanguages(languages);
  for (const tag of browserLanguages) {
    const base = tag.toLowerCase().split('-')[0];
    const match = open.find((language) => language.htmlLang.toLowerCase().split('-')[0] === base);
    if (!match) continue;
    return match.code === current ? null : match;
  }
  return null;
}

/** Файл пререндера переведённой страницы внутри сборки: `de/index.html`, `de/legal-terms.html`. */
export function localizedDocumentFile(code: SiteLanguageCode, path: string): string {
  const name = path === '/' ? 'index' : path.slice(1).replaceAll('/', '-');
  return `${code}/${name}.html`;
}

/** Адреса других языков для карты сайта: только открытые и индексируемые. */
export function localizedSitemapPaths(
  languages: readonly SiteLanguage[] = SITE_LANGUAGES,
): readonly string[] {
  return openSiteLanguages(languages)
    .filter((language) => language.code !== SOURCE_SITE_LANGUAGE)
    .flatMap((language) =>
      language.translatedPaths
        .filter((path) => !outOfSearch(path))
        .map((path) => localizedPath(path, language.code)),
    );
}
