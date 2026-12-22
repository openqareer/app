/**
 * B874: языки публичного сайта. Русские адреса стоят без префикса и не меняются,
 * остальные языки живут под `/<prefix>`.
 *
 * Открыть язык — одна настройка: `open`. Он открывается, когда переведены сайт и
 * вход; кабинет выпускается отдельно (решение владельца 22.12). Пока `open: false`,
 * переведённые страницы отдаются с `noindex` и не попадают в переключатель,
 * hreflang и карту сайта.
 */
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
  '/tools/salary-calculator',
  '/legal/terms',
  '/legal/privacy',
  '/legal/consent',
  '/legal/disclaimer',
];

/** Вход и регистрация переводятся, но в поиске не участвуют ни на одном языке. */
export const NOINDEX_PATHS: readonly string[] = ['/login', '/signup'];

export const SOURCE_SITE_LANGUAGE: SiteLanguageCode = 'ru';

export const SITE_LANGUAGES: readonly SiteLanguage[] = [
  {
    code: 'ru',
    htmlLang: 'ru',
    name: 'Русский',
    switcherLabel: 'Язык',
    open: true,
    translatedPaths: LOCALIZABLE_PATHS,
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
      '/tools/salary-calculator',
      '/legal/terms',
      '/legal/privacy',
      '/legal/consent',
      '/legal/disclaimer',
    ],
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
    translatedPaths: ['/', '/tariffs', '/faq', '/support', '/about', '/tools/salary-calculator'],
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
    translatedPaths: ['/', '/tariffs', '/faq', '/support', '/about'],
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
    translatedPaths: ['/', '/tariffs', '/faq', '/support', '/about'],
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
    translatedPaths: ['/', '/tariffs', '/faq', '/support', '/about'],
    suggestion: {
      text: 'Ce site est aussi disponible en français.',
      action: 'Voir en français',
      dismiss: 'Fermer',
    },
  },
];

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

/** Та же страница на другом языке, а если перевода нет — главная этого языка. */
export function switchTarget(
  pathname: string,
  code: SiteLanguageCode,
  languages: readonly SiteLanguage[] = SITE_LANGUAGES,
): string {
  const { path } = splitSitePath(pathname);
  const has = siteLanguage(code, languages).translatedPaths.includes(path);
  return localizedPath(has ? path : '/', code);
}

export interface AlternateLink {
  readonly hreflang: string;
  readonly path: string;
}

/** Взаимные hreflang открытых языков; пусто, пока у страницы нет пары. */
export function alternateLinks(
  path: string,
  languages: readonly SiteLanguage[] = SITE_LANGUAGES,
): readonly AlternateLink[] {
  if (NOINDEX_PATHS.includes(path)) return [];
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
        .filter((path) => !NOINDEX_PATHS.includes(path))
        .map((path) => localizedPath(path, language.code)),
    );
}
