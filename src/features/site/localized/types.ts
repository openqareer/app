/**
 * B874: тексты шапки и подвала страниц без бандла приложения на одном языке (`shell.tsx`). Тип
 * требует все поля, поэтому язык не выходит наполовину переведённым.
 */
export interface PageMeta {
  readonly title: string;
  readonly description: string;
}

export interface ChromeText {
  readonly skip: string;
  readonly brandLabel: string;
  readonly sections: string;
  readonly menu: string;
  readonly pricing: string;
  readonly faq: string;
  readonly blog: string;
  readonly support: string;
  readonly about: string;
  readonly signIn: string;
  readonly openWorkspace: string;
  readonly admin: string;
  readonly footerAbout: string;
  readonly product: string;
  readonly legal: string;
  /** Подписи правовых документов; тексты лежат под префиксом языка. */
  readonly legalLinks: readonly [
    terms: string,
    privacy: string,
    consent: string,
    disclaimer: string,
  ];
  /** Кнопка в подвале, она открывает окно выбора cookie. */
  readonly cookieSettings: string;
  readonly home: string;
  readonly breadcrumbs: string;
}

export interface SiteContent {
  readonly chrome: ChromeText;
}
